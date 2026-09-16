'use client';

import React from 'react';
import Link from 'next/link';
import { ReportDetail } from '@oncampus/shared';
import { formatRelativeTime } from '../../lib/utils';
import {
  WifiIcon,
  LightbulbIcon,
  TrashIcon,
  AlertCircleIcon,
  BuildingIcon,
} from '../ui/icons';

interface RecentComplaintsSectionProps {
  reports: ReportDetail[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

// Fallback sample cards from the design reference when user has 0 reports
const SAMPLE_COMPLAINTS = [
  {
    id: 'sample-1',
    title: 'Broken Wi-Fi in Block A',
    location: 'Academic Block A',
    status: 'Pending',
    statusType: 'pending',
    time: '2h ago',
    category: 'wifi',
  },
  {
    id: 'sample-2',
    title: 'Street light not working',
    location: 'Main Road',
    status: 'In Progress',
    statusType: 'in_progress',
    time: '1d ago',
    category: 'light',
  },
  {
    id: 'sample-3',
    title: 'Overflowing dustbin',
    location: 'Hostel Block C',
    status: 'Resolved',
    statusType: 'resolved',
    time: '3d ago',
    category: 'waste',
  },
];

export function RecentComplaintsSection({
  reports,
  isLoading = false,
}: RecentComplaintsSectionProps) {
  // Determine if we show real reports or reference samples
  const hasReports = reports && reports.length > 0;
  const displayReports = hasReports ? reports.slice(0, 3) : null;

  const getStatusBadgeStyle = (status: string) => {
    const s = status.toUpperCase();
    if (s.includes('RESOLV') || s.includes('CLOSE') || s.includes('CONFIRM')) {
      return {
        bg: '#d1fae5',
        text: '#059669',
        label: 'Resolved',
      };
    }
    if (s.includes('PROGRESS') || s.includes('ASSIGN') || s.includes('ACK')) {
      return {
        bg: '#fef3c7',
        text: '#d97706',
        label: 'In Progress',
      };
    }
    return {
      bg: '#fee2e2',
      text: '#ef4444',
      label: 'Pending',
    };
  };

  const getCategoryTheme = (title: string, categoryName?: string) => {
    const text = `${title} ${categoryName || ''}`.toLowerCase();
    if (text.includes('wi-fi') || text.includes('wifi') || text.includes('internet') || text.includes('network')) {
      return {
        bg: '#fef2f2',
        iconColor: '#ef4444',
        Icon: WifiIcon,
      };
    }
    if (text.includes('light') || text.includes('electric') || text.includes('power')) {
      return {
        bg: '#fefce8',
        iconColor: '#ca8a04',
        Icon: LightbulbIcon,
      };
    }
    if (text.includes('dustbin') || text.includes('trash') || text.includes('clean') || text.includes('waste')) {
      return {
        bg: '#ecfdf5',
        iconColor: '#10b981',
        Icon: TrashIcon,
      };
    }
    return {
      bg: '#eff6ff',
      iconColor: '#3b82f6',
      Icon: BuildingIcon,
    };
  };

  return (
    <section aria-label="Recent Complaints" style={{ width: '100%' }}>
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
        }}
      >
        <h2
          style={{
            fontSize: '1.1875rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: '#0f172a',
            margin: 0,
          }}
        >
          Your Recent Complaints
        </h2>

        <Link
          href="/reports"
          style={{
            fontSize: '0.9375rem',
            fontWeight: 600,
            color: '#10b981',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            transition: 'gap 0.15s ease',
          }}
        >
          <span>View all</span>
          <span>→</span>
        </Link>
      </div>

      {/* Complaints Grid (3 Columns) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {isLoading ? (
          // Skeleton loading placeholders
          [1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                border: '1px solid #f1f5f9',
                padding: '1.5rem',
                minHeight: '130px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                animation: 'pulse 1.5s infinite',
              }}
            >
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: '#f1f5f9' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: '14px', width: '70%', backgroundColor: '#f1f5f9', borderRadius: '4px', marginBottom: '8px' }} />
                  <div style={{ height: '12px', width: '40%', backgroundColor: '#f1f5f9', borderRadius: '4px' }} />
                </div>
              </div>
            </div>
          ))
        ) : displayReports ? (
          // Real student reports
          displayReports.map((report) => {
            const theme = getCategoryTheme(report.title, report.categorySnapshot);
            const badge = getStatusBadgeStyle(report.currentStatus);
            const location = report.locationSnapshot || 'Campus Premises';
            const timeAgo = formatRelativeTime(report.createdAt);

            return (
              <Link
                key={report.id}
                href={`/reports`}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid #f1f5f9',
                  boxShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.02)',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '125px',
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px -2px rgba(0, 0, 0, 0.05)';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 10px -2px rgba(0, 0, 0, 0.02)';
                  e.currentTarget.style.borderColor = '#f1f5f9';
                }}
              >
                {/* Top Row: Category Icon + Title & Location */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: theme.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <theme.Icon size={20} color={theme.iconColor} />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.9375rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {report.title}
                    </h3>
                    <span
                      style={{
                        fontSize: '0.8125rem',
                        color: '#64748b',
                        marginTop: '2px',
                      }}
                    >
                      {location}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Status Badge + Relative Time */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '1rem',
                  }}
                >
                  <span
                    style={{
                      backgroundColor: badge.bg,
                      color: badge.text,
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {badge.label}
                  </span>

                  <span
                    style={{
                      fontSize: '0.8125rem',
                      color: '#94a3b8',
                      fontWeight: 500,
                    }}
                  >
                    {timeAgo}
                  </span>
                </div>
              </Link>
            );
          })
        ) : (
          // Reference sample cards when student has 0 reports
          SAMPLE_COMPLAINTS.map((item) => {
            const badge = getStatusBadgeStyle(item.status);
            const theme = getCategoryTheme(item.title);

            return (
              <Link
                key={item.id}
                href="/reports/new"
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid #f1f5f9',
                  boxShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.02)',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '125px',
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px -2px rgba(0, 0, 0, 0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 10px -2px rgba(0, 0, 0, 0.02)';
                }}
              >
                {/* Top Row: Category Icon + Title & Location */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: theme.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.category === 'wifi' && <AlertCircleIcon size={20} color="#ef4444" />}
                    {item.category === 'light' && <LightbulbIcon size={20} color="#ca8a04" />}
                    {item.category === 'waste' && <TrashIcon size={20} color="#10b981" />}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.9375rem',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      {item.title}
                    </h3>
                    <span
                      style={{
                        fontSize: '0.8125rem',
                        color: '#64748b',
                        marginTop: '2px',
                      }}
                    >
                      {item.location}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Status Badge + Relative Time */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '1rem',
                  }}
                >
                  <span
                    style={{
                      backgroundColor: badge.bg,
                      color: badge.text,
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {item.status}
                  </span>

                  <span
                    style={{
                      fontSize: '0.8125rem',
                      color: '#94a3b8',
                      fontWeight: 500,
                    }}
                  >
                    {item.time}
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
