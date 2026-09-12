'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/auth-context';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import {
  StudentHeader,
  ReportMetricsCards,
  RecentReportsList,
  ReportMetrics,
} from '../../components/dashboard';
import { reportApi } from '../../lib/report-client';
import { ReportDetail } from '@oncampus/shared';
import { ClockIcon } from '../../components/ui/icons';

export default function DashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportDetail[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setIsLoadingReports(true);
    setReportError(null);
    try {
      const res = await reportApi.listOwnReports({ limit: 20 });
      setReports(res.data || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load reports';
      setReportError(msg);
    } finally {
      setIsLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const metrics: ReportMetrics = useMemo(() => {
    const activeStatuses = [
      'SUBMITTED',
      'ACKNOWLEDGED',
      'ASSIGNED',
      'IN_PROGRESS',
      'RESOLVED',
      'STUDENT_CONFIRMED',
    ];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let activeCount = 0;
    let resolvedThisMonthCount = 0;
    let awaitingConfirmationCount = 0;

    reports.forEach((report) => {
      if (activeStatuses.includes(report.currentStatus)) {
        activeCount++;
      }
      if (report.currentStatus === 'RESOLVED') {
        awaitingConfirmationCount++;
      }
      if (report.closedAt || report.resolvedAt) {
        const resolvedDate = new Date(report.closedAt || report.resolvedAt || '');
        if (!isNaN(resolvedDate.getTime())) {
          if (
            resolvedDate.getMonth() === currentMonth &&
            resolvedDate.getFullYear() === currentYear
          ) {
            resolvedThisMonthCount++;
          }
        }
      }
    });

    return {
      activeCount,
      resolvedThisMonthCount,
      awaitingConfirmationCount,
      totalCount: reports.length,
    };
  }, [reports]);

  return (
    <AuthGuard>
      <AppShell unreadAlertsCount={metrics.awaitingConfirmationCount}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.75rem',
            width: '100%',
          }}
        >
          {/* Personalized Student Header */}
          {user && <StudentHeader user={user} />}

          {/* Metrics Overview Cards */}
          <section aria-label="Report Metrics Overview">
            <ReportMetricsCards metrics={metrics} isLoading={isLoadingReports} />
          </section>

          {/* Student Confirmation Alert Banner if any reports are awaiting confirmation */}
          {metrics.awaitingConfirmationCount > 0 && !isLoadingReports && (
            <div
              style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: 'var(--radius-md)',
                padding: '1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ClockIcon size={22} color="#b45309" />
                <div>
                  <h4
                    style={{ margin: 0, color: '#92400e', fontSize: '0.9375rem', fontWeight: 700 }}
                  >
                    Action Required: {metrics.awaitingConfirmationCount} Resolved Report(s) Awaiting
                    Your Verification
                  </h4>
                  <p
                    style={{
                      margin: '0.125rem 0 0 0',
                      color: '#b45309',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Campus staff have resolved an issue you reported. Please review and confirm the
                    resolution or reject if unresolved.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Recent Reports List + Right Message Banner */}
          <RecentReportsList
            reports={reports.slice(0, 5)}
            isLoading={isLoadingReports}
            error={reportError}
            onRetry={fetchReports}
          />
        </div>
      </AppShell>
    </AuthGuard>
  );
}
