'use client';

import React, { useState, useEffect } from 'react';
import { adminApi, AdminAnalytics } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';

export function CategoriesView() {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await adminApi.getAnalytics();
        setData(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load category analytics');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <div style={{ padding: '3rem 0', display: 'flex', justifyContent: 'center' }}>
        <LoadingState message="Loading campus categories..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem 0' }}>
        <ErrorState
          title="Categories Unavailable"
          message={error || 'Unable to retrieve category data.'}
          retryLabel="Retry"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem 0' }}>
          Issue Categories Breakdown
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
          Overview of campus complaint volume and distribution across facility and operational categories.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1rem',
        }}
      >
        {data.byCategory.map((cat, idx) => (
          <div
            key={cat.name || idx}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1.25rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#1e293b' }}>
                {cat.name}
              </span>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                }}
              >
                {cat.percentage}%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>
                {cat.count}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>complaints reported</span>
            </div>

            {/* Progress bar */}
            <div
              style={{
                width: '100%',
                height: '6px',
                backgroundColor: '#f1f5f9',
                borderRadius: '9999px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(cat.percentage, 100)}%`,
                  backgroundColor: '#10b981',
                  borderRadius: '9999px',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
