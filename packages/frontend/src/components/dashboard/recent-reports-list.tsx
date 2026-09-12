'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReportDetail } from '@oncampus/shared';
import { ReportCard } from './report-card';
import { CampusMessageCard } from './campus-message-card';
import { EmptyState } from '../ui/empty-state';
import { ErrorState } from '../ui/error-state';
import { Skeleton } from '../ui/loading-state';

export interface RecentReportsListProps {
  reports: ReportDetail[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  onReportClick?: () => void;
}

export function RecentReportsList({
  reports,
  isLoading,
  error,
  onRetry,
  onReportClick,
}: RecentReportsListProps) {
  const router = useRouter();

  const handleAction = () => {
    if (onReportClick) {
      onReportClick();
    } else {
      router.push('/reports/new');
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '1.5rem',
        width: '100%',
      }}
      className="lg:grid-cols-[2fr_1fr]"
    >
      {/* Left Column: Recent Reports */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <h2
            className="text-section-heading"
            style={{ margin: 0, fontSize: '1.0625rem', color: 'var(--text-primary)' }}
          >
            Recent Reports
          </h2>
          <Link
            href="/reports"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              color: 'var(--brand-primary)',
              textDecoration: 'none',
            }}
          >
            View All
          </Link>
        </div>

        {/* Content Rendering based on state */}
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                style={{
                  padding: '1rem',
                  backgroundColor: 'var(--bg-surface-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <Skeleton width="44px" height="44px" borderRadius="8px" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                  <Skeleton width="100px" height="12px" />
                  <Skeleton width="60%" height="16px" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load reports"
            message={error}
            onRetry={onRetry}
            retryLabel="Retry Loading"
          />
        ) : reports.length === 0 ? (
          <EmptyState
            title="No campus issues reported yet"
            description="When you notice maintenance, electrical, safety, or facility problems on campus, submit a report to track its resolution in real-time."
            actionLabel="+ Report a New Campus Issue"
            onAction={handleAction}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        )}
      </section>

      {/* Right Column: Campus Message Banner */}
      <aside className="hidden lg:block">
        <CampusMessageCard />
      </aside>
    </div>
  );
}
