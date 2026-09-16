'use client';

import React, { useEffect, useState } from 'react';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { noticesApi, CampusNotice } from '../../lib/api-client';
import { formatRelativeTime } from '../../lib/utils';
import { BellIcon, AlertCircleIcon } from '../../components/ui/icons';

export default function NoticesPage() {
  const [notices, setNotices] = useState<CampusNotice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotices = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await noticesApi.getNotices();
      setNotices(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notices');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const getPriorityStyle = (priority: string) => {
    if (priority === 'EMERGENCY') {
      return { bg: '#fef2f2', text: '#dc2626', label: 'Emergency Notice' };
    }
    if (priority === 'URGENT') {
      return { bg: '#fef3c7', text: '#d97706', label: 'Urgent' };
    }
    return { bg: '#eff6ff', text: '#2563eb', label: 'Official Bulletin' };
  };

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div
          style={{
            maxWidth: '860px',
            margin: '1.5rem auto 3rem auto',
            width: '100%',
            padding: '0 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          {/* Header */}
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.02em' }}>
              Campus Notices & Announcements
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
              Official advisories, facility maintenance schedules, and student notices from Amrita administration.
            </p>
          </div>

          {/* Notices Feed */}
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    height: '140px',
                    borderRadius: '1.25rem',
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
                borderRadius: '1.25rem',
                border: '1px solid #fecaca',
                textAlign: 'center',
                color: '#b91c1c',
              }}
            >
              <AlertCircleIcon size={24} color="#b91c1c" />
              <p style={{ margin: '0.5rem 0 1rem 0', fontWeight: 600 }}>{error}</p>
              <button
                onClick={fetchNotices}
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
          ) : notices.length === 0 ? (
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
                <BellIcon size={24} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700, color: '#111827' }}>
                No active notices
              </h3>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>
                There are no published campus bulletins or maintenance alerts at this time.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {notices.map((notice) => {
                const priorityBadge = getPriorityStyle(notice.priority);
                const publishedDate = new Date(notice.publishedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <article
                    key={notice.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '1.25rem',
                      border: notice.isPinned ? '1.5px solid #10b981' : '1px solid #e5e7eb',
                      padding: '1.5rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      boxShadow: '0 2px 6px -1px rgba(0,0,0,0.03)',
                      position: 'relative',
                    }}
                  >
                    {/* Top Row: Badges & Date */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {notice.isPinned && (
                          <span
                            style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '9999px',
                              backgroundColor: '#ecfdf5',
                              color: '#059669',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            📌 Pinned
                          </span>
                        )}
                        <span
                          style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            backgroundColor: priorityBadge.bg,
                            color: priorityBadge.text,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {priorityBadge.label}
                        </span>
                        <span
                          style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            backgroundColor: '#f3f4f6',
                            color: '#4b5563',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                          }}
                        >
                          {notice.targetAudience === 'STUDENTS_ONLY' ? 'Students Only' : 'All Campus'}
                        </span>
                      </div>

                      <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
                        {publishedDate} ({formatRelativeTime(notice.publishedAt)})
                      </span>
                    </div>

                    {/* Title */}
                    <h2
                      style={{
                        margin: 0,
                        fontSize: '1.1875rem',
                        fontWeight: 800,
                        color: '#111827',
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {notice.title}
                    </h2>

                    {/* Content */}
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.9375rem',
                        color: '#374151',
                        lineHeight: 1.6,
                      }}
                    >
                      {notice.content}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
