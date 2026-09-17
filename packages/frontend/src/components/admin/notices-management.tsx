'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, AdminNoticeItem } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';

export function NoticesManagement() {
  const [notices, setNotices] = useState<AdminNoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<AdminNoticeItem | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'NORMAL' | 'URGENT' | 'EMERGENCY'>('NORMAL');
  const [targetAudience, setTargetAudience] = useState<'ALL' | 'STUDENTS_ONLY' | 'STAFF_ONLY'>('ALL');
  const [isPinned, setIsPinned] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchNotices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getNotices();
      setNotices(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notices');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const openCreateModal = () => {
    setEditingNotice(null);
    setTitle('');
    setContent('');
    setPriority('NORMAL');
    setTargetAudience('ALL');
    setIsPinned(false);
    setIsModalOpen(true);
  };

  const openEditModal = (n: AdminNoticeItem) => {
    setEditingNotice(n);
    setTitle(n.title);
    setContent(n.content);
    setPriority(n.priority);
    setTargetAudience(n.targetAudience as any);
    setIsPinned(n.isPinned);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setIsSaving(true);
    try {
      if (editingNotice) {
        await adminApi.updateNotice(editingNotice.id, {
          title: title.trim(),
          content: content.trim(),
          priority,
          targetAudience,
          isPinned,
        });
      } else {
        await adminApi.createNotice({
          title: title.trim(),
          content: content.trim(),
          priority,
          targetAudience,
          isPinned,
        });
      }
      setIsModalOpen(false);
      await fetchNotices();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save notice');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, noticeTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete "${noticeTitle}"?`)) return;
    try {
      await adminApi.deleteNotice(id);
      await fetchNotices();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete notice');
    }
  };

  const handleToggleActive = async (n: AdminNoticeItem) => {
    try {
      await adminApi.updateNotice(n.id, { isActive: !n.isActive });
      await fetchNotices();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update notice');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Action Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
            Campus Notices & Announcements
          </h3>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
            Broadcast official communications to students across all campus departments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          style={{
            padding: '0.55rem 1.25rem',
            backgroundColor: '#059669',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>+ Create Notice</span>
        </button>
      </div>

      {/* Notices List */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          overflow: 'hidden',
        }}
      >
        {isLoading ? (
          <div style={{ padding: '4rem 2rem' }}>
            <LoadingState message="Loading notices..." />
          </div>
        ) : error ? (
          <div style={{ padding: '3rem 2rem' }}>
            <ErrorState title="Error Loading Notices" message={error} retryLabel="Retry" onRetry={fetchNotices} />
          </div>
        ) : notices.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748b' }}>
            <p style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: '#1e293b' }}>
              No notices published yet
            </p>
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Create your first campus notice above.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {notices.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1.5rem',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {n.isPinned && (
                      <span
                        style={{
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: '#fef3c7',
                          color: '#b45309',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                        }}
                      >
                        📌 PINNED
                      </span>
                    )}
                    <span
                      style={{
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        backgroundColor:
                          n.priority === 'EMERGENCY'
                            ? '#fee2e2'
                            : n.priority === 'URGENT'
                            ? '#ffedd5'
                            : '#f1f5f9',
                        color:
                          n.priority === 'EMERGENCY'
                            ? '#b91c1c'
                            : n.priority === 'URGENT'
                            ? '#c2410c'
                            : '#475569',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                      }}
                    >
                      {n.priority}
                    </span>
                    <span
                      style={{
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        backgroundColor: '#f8fafc',
                        color: '#64748b',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                      }}
                    >
                      {n.targetAudience}
                    </span>
                    {!n.isActive && (
                      <span
                        style={{
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: '#f1f5f9',
                          color: '#94a3b8',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                        }}
                      >
                        INACTIVE
                      </span>
                    )}
                  </div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', margin: '0.5rem 0 0.25rem 0' }}>
                    {n.title}
                  </h4>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.85rem',
                      color: '#475569',
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {n.content}
                  </p>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                    Published by {n.authorName} • {new Date(n.publishedAt).toLocaleDateString()}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(n)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#ffffff',
                      color: '#475569',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    {n.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(n)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#ffffff',
                      color: '#059669',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id, n.title)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid #fee2e2',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notice Modal (Create / Edit) */}
      {isModalOpen && (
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
          onClick={() => setIsModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '560px',
              width: '100%',
              padding: '2rem',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
              {editingNotice ? 'Edit Notice' : 'Create Campus Notice'}
            </h3>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                Notice Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Campus Maintenance Schedule"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                Content
              </label>
              <textarea
                required
                rows={5}
                placeholder="Write the full announcement details..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.825rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="NORMAL">NORMAL</option>
                  <option value="URGENT">URGENT</option>
                  <option value="EMERGENCY">EMERGENCY</option>
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                  Audience
                </label>
                <select
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value as any)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.825rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="ALL">All Campus (Everyone)</option>
                  <option value="STUDENTS_ONLY">Students Only</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                id="pinNotice"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
              />
              <label htmlFor="pinNotice" style={{ fontSize: '0.825rem', color: '#334155', cursor: 'pointer' }}>
                Pin this notice to top of student boards
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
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
                disabled={isSaving}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  fontSize: '0.825rem',
                  fontWeight: 600,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                }}
              >
                {isSaving ? 'Saving...' : editingNotice ? 'Update Notice' : 'Publish Notice'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
