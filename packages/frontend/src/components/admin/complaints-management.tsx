'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, AdminComplaintItem, AdminComplaintDetail, getClientAuthHeaders } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';
import { AuthenticatedImage } from '../ui/authenticated-image';

interface ComplaintsManagementProps {
  initialSearch?: string;
}

export function ComplaintsManagement({ initialSearch = '' }: ComplaintsManagementProps) {
  const [complaints, setComplaints] = useState<AdminComplaintItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Detail Modal State
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<AdminComplaintDetail | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState<string>('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isSubmittingStatus, setIsSubmittingStatus] = useState(false);

  const handleDownloadMedia = async (mediaId: string, fileName: string) => {
    try {
      const authHeaders = await getClientAuthHeaders();
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBase}/api/v1/media/${mediaId}/content`, {
        headers: authHeaders,
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`Download failed: ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'attachment';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('Download error:', err);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      window.open(`${apiBase}/api/v1/media/${mediaId}/content`, '_blank');
    }
  };

  const fetchComplaints = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getReports({
        search: search.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        priority: priorityFilter !== 'ALL' ? priorityFilter : undefined,
        page,
        pageSize: 15,
      });
      setComplaints(res.data);
      setTotalPages(res.pagination.totalPages || 1);
      setTotalCount(res.pagination.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load complaints');
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter, categoryFilter, priorityFilter, page]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Open detail modal
  const openDetail = async (id: string) => {
    setSelectedReportId(id);
    setIsDetailLoading(true);
    try {
      const res = await adminApi.getReportDetails(id);
      setDetailData(res.data);
      setNextStatus(res.data.status);
      setResolutionNotes('');
    } catch {
      // Fallback to complaint from list if detailed fetch fails
      const fallback = complaints.find((c) => c.id === id);
      if (fallback) {
        setDetailData({
          ...fallback,
          media: [],
          timeline: [],
          progressNotes: [],
        });
        setNextStatus(fallback.status);
      }
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReportId || !nextStatus) return;

    setIsSubmittingStatus(true);
    try {
      await adminApi.updateReportStatus(selectedReportId, {
        status: nextStatus,
        notes: resolutionNotes.trim() || undefined,
      });
      // Refresh complaints list and detail
      await fetchComplaints();
      const res = await adminApi.getReportDetails(selectedReportId);
      setDetailData(res.data);
      setResolutionNotes('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update complaint status');
    } finally {
      setIsSubmittingStatus(false);
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0' };
      case 'IN_PROGRESS':
      case 'ACKNOWLEDGED':
        return { bg: '#fffbeb', color: '#d97706', border: '#fde68a' };
      default:
        return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Filter Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            placeholder="Search by title, tracking #, description..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.85rem',
              width: '100%',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Pending (Submitted)</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Categories</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Electrical">Electrical</option>
            <option value="Plumbing / Water">Plumbing / Water</option>
            <option value="Internet / Wi-Fi">Internet / Wi-Fi</option>
            <option value="Cleaning / Hygiene">Cleaning / Hygiene</option>
            <option value="Hostel / Residence">Hostel / Residence</option>
          </select>

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Priorities</option>
            <option value="Low Priority">Low</option>
            <option value="Medium Priority">Medium</option>
            <option value="High Priority">High</option>
            <option value="Critical Priority">Critical</option>
          </select>
        </div>
      </div>

      {/* Complaints Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        }}
      >
        {isLoading ? (
          <div style={{ padding: '4rem 2rem' }}>
            <LoadingState message="Loading complaints..." />
          </div>
        ) : error ? (
          <div style={{ padding: '3rem 2rem' }}>
            <ErrorState title="Error Loading Complaints" message={error} retryLabel="Retry" onRetry={fetchComplaints} />
          </div>
        ) : complaints.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748b' }}>
            <p style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: '#1e293b' }}>No complaints found</p>
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Try adjusting your search criteria or filters.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#fafbfc' }}>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>#</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Title</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Location</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Category</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Status</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Reported On</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c) => {
                  const badge = getStatusBadgeStyle(c.status);
                  return (
                    <tr
                      key={c.id}
                      style={{
                        borderBottom: '1px solid #f8fafc',
                        transition: 'background-color 0.15s ease',
                        cursor: 'pointer',
                      }}
                      onClick={() => openDetail(c.id)}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontWeight: 500 }}>
                        {c.displayId}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#1e293b' }}>
                        <div>{c.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 400 }}>
                          {c.reporter?.fullName || 'Student'} • {c.trackingNumber}
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#3b82f6', fontWeight: 500 }}>
                        {c.location}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.65rem',
                            borderRadius: '9999px',
                            backgroundColor: '#f1f5f9',
                            color: '#475569',
                            fontSize: '0.75rem',
                            fontWeight: 500,
                          }}
                        >
                          {c.category}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            fontSize: '0.75rem',
                            fontWeight: 600,
                          }}
                        >
                          {c.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b' }}>
                        {c.reportedOn}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(c.id);
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            color: '#059669',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                          }}
                        >
                          Review &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {!isLoading && complaints.length > 0 && (
          <div
            style={{
              padding: '1rem 1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid #f1f5f9',
              fontSize: '0.8rem',
              color: '#64748b',
            }}
          >
            <div>
              Showing {complaints.length} of {totalCount} complaints
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: page <= 1 ? '#f8fafc' : '#ffffff',
                  color: page <= 1 ? '#cbd5e1' : '#334155',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Previous
              </button>
              <span style={{ padding: '0.35rem 0.75rem', fontWeight: 600, color: '#1e293b' }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: page >= totalPages ? '#f8fafc' : '#ffffff',
                  color: page >= totalPages ? '#cbd5e1' : '#334155',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Complaint Detail Modal / Drawer */}
      {selectedReportId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setSelectedReportId(null)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '2rem',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {isDetailLoading || !detailData ? (
              <LoadingState message="Loading complaint details..." />
            ) : (
              <>
                {/* Modal Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
                      {detailData.trackingNumber}
                    </span>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0.25rem 0' }}>
                      {detailData.title}
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                      Reported by {detailData.reporter?.fullName || 'Student'} ({detailData.reporter?.email || 'N/A'})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedReportId(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.5rem',
                      lineHeight: 1,
                      cursor: 'pointer',
                      color: '#94a3b8',
                    }}
                  >
                    &times;
                  </button>
                </div>

                {/* Status & Attributes Row */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    padding: '0.875rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <span style={{ color: '#64748b' }}>Status: </span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{detailData.status}</span>
                  </div>
                  <div>•</div>
                  <div>
                    <span style={{ color: '#64748b' }}>Category: </span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{detailData.category}</span>
                  </div>
                  <div>•</div>
                  <div>
                    <span style={{ color: '#64748b' }}>Priority: </span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{detailData.priority}</span>
                  </div>
                  <div>•</div>
                  <div>
                    <span style={{ color: '#64748b' }}>Location: </span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{detailData.location}</span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
                    Complaint Description
                  </h4>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.85rem',
                      color: '#475569',
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                      backgroundColor: '#f8fafc',
                      padding: '0.875rem',
                      borderRadius: '10px',
                    }}
                  >
                    {detailData.description}
                  </p>
                </div>

                {/* Attachments if any */}
                {detailData.media && detailData.media.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
                      Attachments ({detailData.media.length})
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.75rem' }}>
                      {detailData.media.map((m) => {
                        const isImage = m.mimeType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(m.originalFileName);
                        const mediaUrl = m.url || `/api/v1/media/${m.id}/content`;

                        return (
                          <div
                            key={m.id}
                            style={{
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              overflow: 'hidden',
                              backgroundColor: '#ffffff',
                              display: 'flex',
                              flexDirection: 'column',
                            }}
                          >
                            {isImage ? (
                              <div style={{ width: '100%', height: '120px', backgroundColor: '#f8fafc', overflow: 'hidden', position: 'relative' }}>
                                <AuthenticatedImage
                                  src={mediaUrl}
                                  alt={m.originalFileName}
                                />
                              </div>
                            ) : (
                              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', color: '#64748b', fontSize: '1.25rem' }}>
                                📄
                              </div>
                            )}
                            <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: '#0f172a' }}>
                              <p style={{ margin: 0, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={m.originalFileName}>
                                {m.originalFileName}
                              </p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                  {(m.fileSizeBytes / 1024).toFixed(1)} KB
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadMedia(m.id, m.originalFileName)}
                                  style={{
                                    border: 'none',
                                    background: 'none',
                                    padding: 0,
                                    fontSize: '0.7rem',
                                    color: '#2563eb',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    textDecoration: 'underline',
                                  }}
                                  title={`Download ${m.originalFileName}`}
                                >
                                  Download ↗
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Timeline / Progress Notes */}
                {detailData.timeline && detailData.timeline.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', fontWeight: 600, color: '#334155' }}>
                      Resolution History & Notes
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {detailData.timeline.slice(0, 5).map((e) => (
                        <div
                          key={e.id}
                          style={{
                            fontSize: '0.775rem',
                            padding: '0.5rem 0.75rem',
                            backgroundColor: '#f8fafc',
                            borderRadius: '8px',
                            color: '#475569',
                          }}
                        >
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {e.fromStatus ? `${e.fromStatus} → ` : ''}{e.toStatus}
                          </span>{' '}
                          by {e.actorRole || 'System'} • {new Date(e.createdAt).toLocaleString()}
                          {e.transitionReason && (
                            <div style={{ marginTop: '2px', color: '#64748b' }}>Note: {e.transitionReason}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Admin Status Update Form */}
                <form
                  onSubmit={handleStatusUpdate}
                  style={{
                    borderTop: '1px solid #e2e8f0',
                    paddingTop: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.875rem',
                  }}
                >
                  <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                    Change Status & Add Resolution Info
                  </h4>

                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>Update Status:</label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      style={{
                        padding: '0.45rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                      }}
                    >
                      <option value="SUBMITTED">SUBMITTED (Pending)</option>
                      <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>

                  <textarea
                    placeholder="Add resolution or progress note for the student to see..."
                    rows={3}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    style={{
                      padding: '0.625rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.825rem',
                      outline: 'none',
                      resize: 'vertical',
                    }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedReportId(null)}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#ffffff',
                        color: '#475569',
                        fontSize: '0.825rem',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingStatus}
                      style={{
                        padding: '0.5rem 1.25rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                        cursor: isSubmittingStatus ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isSubmittingStatus ? 'Saving...' : 'Update Complaint'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
