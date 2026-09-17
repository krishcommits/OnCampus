'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/auth-context';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import {
  DashboardHero,
  RecentComplaintsSection,
  QuickActionsSection,
  DashboardLostFoundSection,
  BottomCtaBanner,
  ReportMetrics,
} from '../../components/dashboard';
import { reportApi } from '../../lib/report-client';
import { lostFoundApi, LostFoundItem } from '../../lib/api-client';
import { ReportDetail } from '@oncampus/shared';
import { ClockIcon } from '../../components/ui/icons';

export default function DashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportDetail[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);

  // Lost & Found items state
  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>([]);
  const [isLoadingLostFound, setIsLoadingLostFound] = useState(true);

  const fetchReports = useCallback(async () => {
    setIsLoadingReports(true);
    setReportError(null);
    try {
      const res = await reportApi.listOwnReports({ limit: 10 });
      setReports(res.data || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load reports';
      setReportError(msg);
    } finally {
      setIsLoadingReports(false);
    }
  }, []);

  const fetchLostFound = useCallback(async () => {
    setIsLoadingLostFound(true);
    try {
      const res = await lostFoundApi.getItems();
      setLostFoundItems(res.data || []);
    } catch (err) {
      console.warn('Failed to load dashboard lost and found:', err);
    } finally {
      setIsLoadingLostFound(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
    fetchLostFound();
  }, [fetchReports, fetchLostFound]);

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
      <AppShell
        unreadAlertsCount={metrics.awaitingConfirmationCount}
        cardCanvas={false}
        showHeader={true}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.75rem',
            width: '100%',
          }}
        >
          {/* Action Required Alert Banner if any reports are awaiting confirmation */}
          {metrics.awaitingConfirmationCount > 0 && !isLoadingReports && (
            <div
              style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '16px',
                padding: '1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ClockIcon size={20} color="#b45309" />
                <div>
                  <h4
                    style={{ margin: 0, color: '#92400e', fontSize: '0.875rem', fontWeight: 700 }}
                  >
                    Action Required: {metrics.awaitingConfirmationCount} Resolved Report(s) Awaiting Your Verification
                  </h4>
                  <p
                    style={{
                      margin: '0.125rem 0 0 0',
                      color: '#b45309',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Campus staff have resolved an issue you reported. Please review and confirm the resolution.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Hero Section matching Dashboard.png */}
          <DashboardHero user={user} />

          {/* Recent Complaints (3 Cards) */}
          <RecentComplaintsSection
            reports={reports}
            isLoading={isLoadingReports}
            error={reportError}
            onRetry={fetchReports}
          />

          {/* Quick Actions (4 Cards) */}
          <QuickActionsSection />

          {/* Campus Lost & Found Section */}
          <DashboardLostFoundSection
            items={lostFoundItems}
            isLoading={isLoadingLostFound}
            onItemResolved={fetchLostFound}
          />

          {/* Bottom Community CTA Banner */}
          <BottomCtaBanner />
        </div>
      </AppShell>
    </AuthGuard>
  );
}

