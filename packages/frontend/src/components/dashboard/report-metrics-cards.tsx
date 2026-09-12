'use client';

import React from 'react';
import { FileTextIcon, CheckCircleIcon, ClockIcon, BarChartIcon } from '../ui/icons';
import { Skeleton } from '../ui/loading-state';

export interface ReportMetrics {
  activeCount: number;
  resolvedThisMonthCount: number;
  awaitingConfirmationCount: number;
  totalCount: number;
}

export interface ReportMetricsCardsProps {
  metrics?: ReportMetrics;
  isLoading?: boolean;
}

export function ReportMetricsCards({ metrics, isLoading = false }: ReportMetricsCardsProps) {
  if (isLoading) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
          width: '100%',
        }}
      >
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            style={{
              backgroundColor: 'var(--bg-surface-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <Skeleton width="36px" height="36px" borderRadius="8px" />
            <Skeleton width="40px" height="2rem" />
            <Skeleton width="60%" height="1rem" />
          </div>
        ))}
      </div>
    );
  }

  const items = [
    {
      id: 'active',
      icon: FileTextIcon,
      iconBg: '#edf4fe',
      iconColor: '#1d68e6',
      count: metrics?.activeCount ?? 0,
      label: 'Active Reports',
      subtitle: 'Under review or in progress',
    },
    {
      id: 'resolved',
      icon: CheckCircleIcon,
      iconBg: '#f0fdf4',
      iconColor: '#16a34a',
      count: metrics?.resolvedThisMonthCount ?? 0,
      label: 'Resolved This Month',
      subtitle: 'Thank you for your contribution',
    },
    {
      id: 'needs_confirmation',
      icon: ClockIcon,
      iconBg: '#fffbeb',
      iconColor: '#d97706',
      count: metrics?.awaitingConfirmationCount ?? 0,
      label: 'Needs Confirmation',
      subtitle: 'Awaiting your feedback',
    },
    {
      id: 'total',
      icon: BarChartIcon,
      iconBg: '#faf5ff',
      iconColor: '#9333ea',
      count: metrics?.totalCount ?? 0,
      label: 'Total Submitted',
      subtitle: 'Since you joined',
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem',
        width: '100%',
      }}
    >
      {items.map((item) => {
        const IconComponent = item.icon;
        return (
          <div
            key={item.id}
            style={{
              backgroundColor: 'var(--bg-surface-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
            }}
          >
            {/* Icon Container */}
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: item.iconBg,
                color: item.iconColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconComponent size={20} color={item.iconColor} />
            </div>

            {/* Number Display */}
            <div
              className="text-numeric"
              style={{
                fontSize: '1.875rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.1,
                marginTop: '0.25rem',
              }}
            >
              {item.count}
            </div>

            {/* Labels */}
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {item.label}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {item.subtitle}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
