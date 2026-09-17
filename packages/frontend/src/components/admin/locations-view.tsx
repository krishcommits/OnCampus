'use client';

import React, { useState, useEffect } from 'react';
import { adminApi, AdminAnalytics } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';
import { BuildingIcon } from '../ui/icons';

export function LocationsView() {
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
        setError(err instanceof Error ? err.message : 'Failed to load location analytics');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <div style={{ padding: '3rem 0', display: 'flex', justifyContent: 'center' }}>
        <LoadingState message="Loading campus locations..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem 0' }}>
        <ErrorState
          title="Locations Unavailable"
          message={error || 'Unable to retrieve location data.'}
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
          Campus Buildings & Locations
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
          Spatial distribution and density of reports across campus facilities and academic halls.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1rem',
        }}
      >
        {data.byLocation.map((loc, idx) => (
          <div
            key={loc.building || idx}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BuildingIcon size={18} color="#6366f1" />
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#1e293b' }}>
                  {loc.building}
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: '#eef2ff',
                  color: '#4f46e5',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                }}
              >
                {loc.percentage}%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>
                {loc.count}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>reports logged</span>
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
                  width: `${Math.min(loc.percentage, 100)}%`,
                  backgroundColor: '#6366f1',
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
