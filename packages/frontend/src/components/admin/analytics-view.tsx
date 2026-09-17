'use client';

import React, { useState, useEffect } from 'react';
import { adminApi, AdminAnalytics } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';

export function AnalyticsView() {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const res = await adminApi.getAnalytics();
        setData(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load analytics');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <div style={{ padding: '4rem 2rem' }}>
        <LoadingState message="Loading analytics insights..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '3rem 2rem' }}>
        <ErrorState
          title="Error Loading Analytics"
          message={error || 'Failed to fetch analytics'}
          retryLabel="Retry"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* KPI Highlights */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>Total Complaints Processed</span>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
            {data.totalComplaints}
          </div>
          <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>100% Real Database Metric</span>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>Avg Resolution Time</span>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
            {data.avgResolutionHours} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#64748b' }}>hours</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 600 }}>From submission to resolved</span>
        </div>
      </div>

      {/* Grid of Breakdowns */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {/* By Category */}
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Complaints by Category
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {data.byCategory.map((c) => (
              <div key={c.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#334155' }}>{c.name}</span>
                  <span style={{ color: '#64748b' }}>
                    {c.count} ({c.percentage}%)
                  </span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${c.percentage}%`,
                      backgroundColor: '#10b981',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By Status */}
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Complaints by Status
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {data.byStatus.map((s) => (
              <div key={s.status}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#334155' }}>{s.status.replace('_', ' ')}</span>
                  <span style={{ color: '#64748b' }}>
                    {s.count} ({s.percentage}%)
                  </span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${s.percentage}%`,
                      backgroundColor: s.status === 'RESOLVED' ? '#10b981' : s.status === 'IN_PROGRESS' ? '#f59e0b' : '#ef4444',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By Priority */}
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Complaints by Priority
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {data.byPriority.map((p) => (
              <div key={p.priority}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#334155' }}>{p.priority}</span>
                  <span style={{ color: '#64748b' }}>
                    {p.count} ({p.percentage}%)
                  </span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${p.percentage}%`,
                      backgroundColor: '#3b82f6',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By Location */}
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '1.5rem',
            borderRadius: '16px',
            border: '1px solid #f1f5f9',
          }}
        >
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Complaints by Campus Building
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {data.byLocation.map((loc) => (
              <div key={loc.building}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#334155' }}>{loc.building}</span>
                  <span style={{ color: '#64748b' }}>
                    {loc.count} ({loc.percentage}%)
                  </span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${loc.percentage}%`,
                      backgroundColor: '#8b5cf6',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
