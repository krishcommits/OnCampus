'use client';

import React, { useEffect, useState, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { reportApi } from '../../lib/report-client';
import { ReportDetail, ReportStatus } from '@oncampus/shared';
import { formatRelativeTime } from '../../lib/utils';
import { AuthenticatedImage } from '../../components/ui/authenticated-image';
import {
  PlusIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  SearchIcon,
  BuildingIcon,
  WifiIcon,
  LightbulbIcon,
  TrashIcon,
} from '../../components/ui/icons';

function MyReportsContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [reports, setReports] = useState<ReportDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        limit: 50,
        ...(statusFilter !== 'ALL' ? { status: statusFilter as ReportStatus } : {}),
      };
      const res = await reportApi.listOwnReports(params);
      setReports(res.data || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load reports';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Client-side text filter for search query
  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return reports;
    const q = searchQuery.toLowerCase().trim();
    return reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.trackingNumber.toLowerCase().includes(q) ||
        (r.categorySnapshot && r.categorySnapshot.toLowerCase().includes(q)) ||
        (r.locationSnapshot && r.locationSnapshot.toLowerCase().includes(q)) ||
        r.description.toLowerCase().includes(q),
    );
  }, [reports, searchQuery]);

  const filterTabs = [
    { label: 'All', value: 'ALL' },
    { label: 'Submitted', value: 'SUBMITTED' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Resolved', value: 'RESOLVED' },
    { label: 'Closed', value: 'CLOSED' },
  ];

  const getStatusBadgeStyle = (status: string) => {
    const s = status.toUpperCase();
    if (s.includes('RESOLV') || s.includes('CONFIRM')) {
      return { bg: '#d1fae5', text: '#059669', label: 'Resolved' };
    }
    if (s.includes('CLOSE')) {
      return { bg: '#f1f5f9', text: '#475569', label: 'Closed' };
    }
    if (s.includes('PROGRESS') || s.includes('ASSIGN') || s.includes('ACK')) {
      return { bg: '#fef3c7', text: '#d97706', label: 'In Progress' };
    }
    return { bg: '#fee2e2', text: '#ef4444', label: 'Submitted' };
  };

  const getCategoryTheme = (title: string, categoryName?: string) => {
    const text = `${title} ${categoryName || ''}`.toLowerCase();
    if (text.includes('wi-fi') || text.includes('wifi') || text.includes('internet')) {
      return { bg: '#fef2f2', color: '#ef4444', Icon: WifiIcon };
    }
    if (text.includes('light') || text.includes('electric') || text.includes('power')) {
      return { bg: '#fefce8', color: '#ca8a04', Icon: LightbulbIcon };
    }
    if (text.includes('dustbin') || text.includes('trash') || text.includes('clean')) {
      return { bg: '#ecfdf5', color: '#10b981', Icon: TrashIcon };
    }
    return { bg: '#eff6ff', color: '#3b82f6', Icon: BuildingIcon };
  };

  const handleConfirmResolution = async (reportId: string) => {
    setIsActionLoading(true);
    setActionMessage(null);
    try {
      await reportApi.confirmResolution(reportId, {
        version: selectedReport?.version || 1,
      });
      setActionMessage('Resolution confirmed! Thank you.');
      await fetchReports();
      const updated = await reportApi.getReportById(reportId);
      setSelectedReport(updated.data);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to confirm resolution.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRejectResolution = async (reportId: string) => {
    const reason = window.prompt('Please provide reason why issue is not resolved:');
    if (!reason || !reason.trim()) return;

    setIsActionLoading(true);
    setActionMessage(null);
    try {
      await reportApi.rejectResolution(reportId, {
        version: selectedReport?.version || 1,
        rejectionReason: reason.trim(),
      });
      setActionMessage('Reopened report for further review.');
      await fetchReports();
      const updated = await reportApi.getReportById(reportId);
      setSelectedReport(updated.data);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to reject resolution.');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div style={{ maxWidth: '1080px', margin: '1.5rem auto 3rem auto', width: '100%', padding: '0 1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Header Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.02em' }}>
                My Complaints & Reports
              </h1>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
                Track real-time progress and resolution updates on all campus issues you submitted.
              </p>
            </div>

            <Link href="/reports/new" style={{ textDecoration: 'none' }}>
              <button
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  borderRadius: '9999px',
                  backgroundColor: '#111827',
                  color: '#ffffff',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <PlusIcon size={16} />
                <span>Report an Issue</span>
              </button>
            </Link>
          </div>

          {/* Filter Bar: Tabs & Search Query */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              backgroundColor: '#ffffff',
              padding: '0.75rem 1rem',
              borderRadius: '1rem',
              border: '1px solid #e5e7eb',
            }}
          >
            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
              {filterTabs.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    onClick={() => setStatusFilter(tab.value)}
                    style={{
                      padding: '0.375rem 0.875rem',
                      borderRadius: '9999px',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      border: 'none',
                      backgroundColor: active ? '#111827' : '#f3f4f6',
                      color: active ? '#ffffff' : '#4b5563',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* In-page search input */}
            <div style={{ position: 'relative', minWidth: '240px' }}>
              <input
                type="text"
                placeholder="Filter by keyword or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.375rem 0.75rem 0.375rem 2rem',
                  borderRadius: '9999px',
                  border: '1px solid #d1d5db',
                  fontSize: '0.8125rem',
                  backgroundColor: '#f9fafb',
                  outline: 'none',
                }}
              />
              <div style={{ position: 'absolute', left: '0.625rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}>
                <SearchIcon size={14} />
              </div>
            </div>
          </div>

          {/* List or Empty / Loading State */}
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: '84px',
                    borderRadius: '1rem',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    animation: 'pulse 1.5s infinite',
                  }}
                />
              ))}
            </div>
          ) : error ? (
            <div
              style={{
                padding: '2rem',
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                border: '1px solid #fecaca',
                textAlign: 'center',
                color: '#b91c1c',
              }}
            >
              <AlertCircleIcon size={24} color="#b91c1c" />
              <p style={{ margin: '0.5rem 0 1rem 0', fontWeight: 600 }}>{error}</p>
              <button
                onClick={fetchReports}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  backgroundColor: '#111827',
                  color: '#ffffff',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          ) : filteredReports.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '3rem 1.5rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircleIcon size={24} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700, color: '#111827' }}>
                {searchQuery ? 'No matching complaints found' : 'No complaints submitted yet'}
              </h3>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280', maxWidth: '380px' }}>
                {searchQuery
                  ? 'Try searching with a different keyword, category, or clear your search query.'
                  : 'Campus issues you report will appear here with live tracking, timeline history, and resolution details.'}
              </p>
              {!searchQuery && (
                <Link href="/reports/new" style={{ textDecoration: 'none', marginTop: '0.5rem' }}>
                  <button
                    style={{
                      padding: '0.625rem 1.5rem',
                      borderRadius: '9999px',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    + Report an Issue
                  </button>
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredReports.map((report) => {
                const theme = getCategoryTheme(report.title, report.categorySnapshot);
                const badge = getStatusBadgeStyle(report.currentStatus);
                const timeAgo = formatRelativeTime(report.createdAt);

                return (
                  <div
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '1rem',
                      border: '1px solid #e5e7eb',
                      padding: '1.25rem 1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      gap: '1rem',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#10b981';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.04)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#e5e7eb';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: 0 }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          backgroundColor: theme.bg,
                          color: theme.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <theme.Icon size={20} color={theme.color} />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                            {report.trackingNumber}
                          </span>
                          <span style={{ color: '#d1d5db' }}>•</span>
                          <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{timeAgo}</span>
                        </div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: '0.9375rem',
                            fontWeight: 700,
                            color: '#111827',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {report.title}
                        </h3>
                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: '#6b7280' }}>
                          {report.locationSnapshot || 'Campus Grounds'}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
                      <span
                        style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '9999px',
                          backgroundColor: badge.bg,
                          color: badge.text,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {badge.label}
                      </span>
                      <span style={{ color: '#9ca3af', fontSize: '1.125rem' }}>→</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Detailed Complaint Modal */}
          {selectedReport && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(2px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 999,
                padding: '1rem',
              }}
              onClick={() => setSelectedReport(null)}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '1.25rem',
                  maxWidth: '560px',
                  width: '100%',
                  maxHeight: '90vh',
                  overflowY: 'auto',
                  padding: '2rem',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                      {selectedReport.trackingNumber}
                    </span>
                    <h2 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>
                      {selectedReport.title}
                    </h2>
                  </div>
                  <button
                    onClick={() => setSelectedReport(null)}
                    style={{
                      border: 'none',
                      backgroundColor: '#f3f4f6',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      color: '#4b5563',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Status & Category row */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '9999px',
                      backgroundColor: getStatusBadgeStyle(selectedReport.currentStatus).bg,
                      color: getStatusBadgeStyle(selectedReport.currentStatus).text,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {getStatusBadgeStyle(selectedReport.currentStatus).label}
                  </span>
                  <span
                    style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '9999px',
                      backgroundColor: '#f3f4f6',
                      color: '#4b5563',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {selectedReport.categorySnapshot || 'Campus Issue'}
                  </span>
                </div>

                {/* Location & Time info */}
                <div
                  style={{
                    backgroundColor: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.75rem',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6b7280' }}>Location:</span>
                    <span style={{ fontWeight: 600, color: '#111827' }}>
                      {selectedReport.locationSnapshot || 'Campus Premises'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6b7280' }}>Submitted On:</span>
                    <span style={{ fontWeight: 600, color: '#111827' }}>
                      {new Date(selectedReport.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {selectedReport.resolvedAt && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6b7280' }}>Resolved On:</span>
                      <span style={{ fontWeight: 600, color: '#059669' }}>
                        {new Date(selectedReport.resolvedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>
                    Description
                  </h4>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.875rem',
                      color: '#4b5563',
                      lineHeight: 1.6,
                      backgroundColor: '#ffffff',
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #f3f4f6',
                    }}
                  >
                    {selectedReport.description}
                  </p>
                </div>

                {/* Attachments if any */}
                {selectedReport.media && selectedReport.media.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>
                      Attached Photos ({selectedReport.media.length})
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
                      {selectedReport.media.map((m) => {
                        const isImage = m.mimeType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(m.fileName);
                        const mediaUrl = m.url || `/api/v1/media/${m.id}/content`;

                        return (
                          <div
                            key={m.id}
                            style={{
                              borderRadius: '8px',
                              border: '1px solid #e5e7eb',
                              overflow: 'hidden',
                              backgroundColor: '#ffffff',
                              display: 'flex',
                              flexDirection: 'column',
                            }}
                          >
                            {isImage ? (
                              <div style={{ width: '100%', height: '110px', backgroundColor: '#f9fafb', overflow: 'hidden' }}>
                                <AuthenticatedImage
                                  src={mediaUrl}
                                  alt={m.fileName}
                                  className="w-full h-full"
                                  thumbnailClassName="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6', color: '#6b7280', fontSize: '1.25rem' }}>
                                📄
                              </div>
                            )}
                            <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: '#111827' }}>
                              <p style={{ margin: 0, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={m.fileName}>
                                {m.fileName}
                              </p>
                              <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>
                                {(m.fileSizeBytes / 1024).toFixed(1)} KB
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {actionMessage && (
                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#ecfdf5',
                      color: '#065f46',
                      fontSize: '0.8125rem',
                    }}
                  >
                    {actionMessage}
                  </div>
                )}

                {/* Reporter Actions for Resolved Reports */}
                {selectedReport.currentStatus === 'RESOLVED' && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      backgroundColor: '#f0fdf4',
                      padding: '1rem',
                      borderRadius: '0.75rem',
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#166534' }}>
                      Maintenance reported this issue as resolved. Does everything work properly?
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleConfirmResolution(selectedReport.id)}
                        disabled={isActionLoading}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '9999px',
                          backgroundColor: '#16a34a',
                          color: '#ffffff',
                          fontWeight: 600,
                          fontSize: '0.8125rem',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        Confirm Resolved
                      </button>
                      <button
                        onClick={() => handleRejectResolution(selectedReport.id)}
                        disabled={isActionLoading}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '9999px',
                          backgroundColor: '#ffffff',
                          color: '#dc2626',
                          border: '1px solid #fca5a5',
                          fontWeight: 600,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                        }}
                      >
                        Still Not Working
                      </button>
                    </div>
                  </div>
                )}

                {/* Close Button */}
                <button
                  onClick={() => setSelectedReport(null)}
                  style={{
                    width: '100%',
                    padding: '0.625rem',
                    borderRadius: '9999px',
                    border: '1px solid #d1d5db',
                    backgroundColor: '#ffffff',
                    color: '#374151',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close Details
                </button>
              </div>
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}

export default function MyReportsPage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center' }}>Loading reports...</div>}>
      <MyReportsContent />
    </Suspense>
  );
}
