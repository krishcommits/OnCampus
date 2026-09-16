'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { reportApi } from '../../lib/report-client';
import { ReportDetail } from '@oncampus/shared';
import { ClockIcon, PlusIcon } from '../../components/ui/icons';

export default function StudentAnalyticsPage() {
  const [reports, setReports] = useState<ReportDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      setIsLoading(true);
      try {
        const res = await reportApi.listOwnReports({ limit: 100 });
        setReports(res.data || []);
      } catch (err) {
        console.warn('Analytics reports load notice:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadReports();
  }, []);

  const stats = useMemo(() => {
    const total = reports.length;
    let active = 0;
    let resolved = 0;
    let closed = 0;
    const categoryCounts: Record<string, number> = {};
    const locationCounts: Record<string, number> = {};
    let totalResolutionHours = 0;
    let resolvedWithDurationCount = 0;

    reports.forEach((r) => {
      const s = r.currentStatus.toUpperCase();
      if (s.includes('RESOLV') || s.includes('CONFIRM')) {
        resolved++;
        if (r.resolvedAt) {
          const diffMs = new Date(r.resolvedAt).getTime() - new Date(r.createdAt).getTime();
          if (diffMs > 0) {
            totalResolutionHours += diffMs / (1000 * 60 * 60);
            resolvedWithDurationCount++;
          }
        }
      } else if (s.includes('CLOSE')) {
        closed++;
      } else {
        active++;
      }

      const cat = r.categorySnapshot || 'General';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

      const loc = r.locationSnapshot?.split(' - ')[0] || r.locationSnapshot || 'Campus';
      locationCounts[loc] = (locationCounts[loc] || 0) + 1;
    });

    const avgResolutionHours =
      resolvedWithDurationCount > 0
        ? Math.round((totalResolutionHours / resolvedWithDurationCount) * 10) / 10
        : null;

    return {
      total,
      active,
      resolved,
      closed,
      avgResolutionHours,
      categoryCounts,
      locationCounts,
    };
  }, [reports]);

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div
          style={{
            maxWidth: '1080px',
            margin: '1.5rem auto 3rem auto',
            width: '100%',
            padding: '0 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.02em' }}>
                Your Resolution Insights
              </h1>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
                Personal statistics, resolution velocity, and category breakdowns calculated from your submitted issues.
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

          {/* Top 4 Metrics Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            {/* Total Reports */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                border: '1px solid #e5e7eb',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#6b7280' }}>Total Submitted</span>
                <span style={{ padding: '0.2rem 0.5rem', borderRadius: '9999px', backgroundColor: '#f3f4f6', fontSize: '0.75rem', color: '#4b5563' }}>
                  All time
                </span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.03em' }}>
                {isLoading ? '-' : stats.total}
              </div>
              <span style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem', display: 'block' }}>
                Complaints submitted by your account
              </span>
            </div>

            {/* Currently Active */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                border: '1px solid #e5e7eb',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#6b7280' }}>Active Reports</span>
                <span style={{ padding: '0.2rem 0.5rem', borderRadius: '9999px', backgroundColor: '#fef3c7', fontSize: '0.75rem', color: '#b45309', fontWeight: 700 }}>
                  In Progress
                </span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#d97706', letterSpacing: '-0.03em' }}>
                {isLoading ? '-' : stats.active}
              </div>
              <span style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem', display: 'block' }}>
                Under review or maintenance work
              </span>
            </div>

            {/* Resolved */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                border: '1px solid #e5e7eb',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#6b7280' }}>Resolved</span>
                <span style={{ padding: '0.2rem 0.5rem', borderRadius: '9999px', backgroundColor: '#ecfdf5', fontSize: '0.75rem', color: '#059669', fontWeight: 700 }}>
                  Fixed
                </span>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981', letterSpacing: '-0.03em' }}>
                {isLoading ? '-' : stats.resolved}
              </div>
              <span style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem', display: 'block' }}>
                Work verified and completed
              </span>
            </div>

            {/* Average Resolution Time */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                border: '1px solid #e5e7eb',
                padding: '1.25rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#6b7280' }}>Avg Resolution</span>
                <ClockIcon size={16} color="#6b7280" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.03em' }}>
                {isLoading ? '-' : stats.avgResolutionHours !== null ? `${stats.avgResolutionHours}h` : 'N/A'}
              </div>
              <span style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem', display: 'block' }}>
                From submission to resolution
              </span>
            </div>
          </div>

          {/* Breakdown Section */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {/* Reports by Category */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
                Issues by Category
              </h3>

              {Object.keys(stats.categoryCounts).length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.875rem' }}>
                  No complaint category data recorded yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {Object.entries(stats.categoryCounts).map(([cat, count]) => {
                    const pct = Math.round((count / stats.total) * 100);
                    return (
                      <div key={cat}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 600, color: '#374151' }}>{cat}</span>
                          <span style={{ color: '#6b7280' }}>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '6px', borderRadius: '9999px', backgroundColor: '#f3f4f6', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, backgroundColor: '#10b981', borderRadius: '9999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Reports by Location */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
                Top Reported Locations
              </h3>

              {Object.keys(stats.locationCounts).length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.875rem' }}>
                  No campus location records yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {Object.entries(stats.locationCounts).map(([loc, count]) => {
                    const pct = Math.round((count / stats.total) * 100);
                    return (
                      <div key={loc}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 600, color: '#374151' }}>{loc}</span>
                          <span style={{ color: '#6b7280' }}>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '6px', borderRadius: '9999px', backgroundColor: '#f3f4f6', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, backgroundColor: '#3b82f6', borderRadius: '9999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
