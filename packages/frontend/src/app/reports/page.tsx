'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { reportApi } from '../../lib/report-client';
import { ReportDetail, ReportStatus } from '@oncampus/shared';
import { ReportCard } from '../../components/dashboard/report-card';
import { EmptyState } from '../../components/ui/empty-state';
import { ErrorState } from '../../components/ui/error-state';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/loading-state';
import { PlusIcon } from '../../components/ui/icons';

export default function MyReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<ReportDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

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

  const filterTabs = [
    { label: 'All', value: 'ALL' },
    { label: 'Active', value: 'IN_PROGRESS' },
    { label: 'Awaiting Confirmation', value: 'RESOLVED' },
    { label: 'Closed', value: 'CLOSED' },
  ];

  return (
    <AuthGuard>
      <AppShell>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
          {/* Header */}
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <h1 className="text-page-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
                My Reports
              </h1>
              <p
                className="text-body-secondary"
                style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)' }}
              >
                All campus maintenance, safety, and facility issues submitted by you
              </p>
            </div>

            <Link href="/reports/new" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="md" leftIcon={<PlusIcon size={16} />}>
                Report Issue
              </Button>
            </Link>
          </header>

          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {filterTabs.map((tab) => {
              const isSelected = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  style={{
                    padding: '0.375rem 0.875rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--brand-primary)' : 'var(--border-subtle)',
                    backgroundColor: isSelected ? 'var(--brand-primary)' : 'var(--bg-surface-card)',
                    color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Reports List */}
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
                  }}
                >
                  <Skeleton width="120px" height="1.25rem" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="Unable to load reports"
              message={error}
              onRetry={fetchReports}
              retryLabel="Retry Loading"
            />
          ) : reports.length === 0 ? (
            <EmptyState
              title="No reports match your selection"
              description="There are no campus reports matching the selected filter."
              actionLabel="+ Report a New Campus Issue"
              onAction={() => router.push('/reports/new')}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {reports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
