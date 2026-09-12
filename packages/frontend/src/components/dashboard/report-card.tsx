'use client';

import React from 'react';
import Link from 'next/link';
import { ReportDetail } from '@oncampus/shared';
import { Badge, StatusVariant } from '../ui/badge';
import { MapPinIcon, ChevronRightIcon } from '../ui/icons';
import { formatRelativeTime } from '../../lib/utils';

export interface ReportCardProps {
  report: ReportDetail;
}

export function ReportCard({ report }: ReportCardProps) {
  const statusVariant = report.currentStatus as StatusVariant;

  const priorityLabel = report.prioritySnapshot || 'Medium';
  const isHighPriority =
    priorityLabel.toUpperCase().includes('HIGH') || priorityLabel.toUpperCase().includes('URGENT');
  const isCriticalPriority = priorityLabel.toUpperCase().includes('CRITICAL');
  const priorityVariant: StatusVariant = isCriticalPriority
    ? 'CRITICAL'
    : isHighPriority
      ? 'HIGH'
      : 'MEDIUM';

  return (
    <Link
      href={`/reports/${report.id}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        padding: '0.875rem 1rem',
        backgroundColor: 'var(--bg-surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        textDecoration: 'none',
        color: 'inherit',
        transition: 'background-color var(--transition-fast), border-color var(--transition-fast)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flex: 1, minWidth: 0 }}>
        {/* Placeholder Thumbnail / Visual Accent */}
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: '#1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              fontSize: '0.6875rem',
              fontWeight: 700,
            }}
          >
            ONC
          </div>
        </div>

        {/* Content Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem', minWidth: 0 }}>
          <span
            className="text-code"
            style={{
              fontSize: '0.6875rem',
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            {report.trackingNumber}
          </span>
          <h4
            style={{
              margin: 0,
              fontSize: '0.9375rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {report.title}
          </h4>
          {report.locationSnapshot && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)',
              }}
            >
              <MapPinIcon size={13} color="var(--text-muted)" />
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {report.locationSnapshot}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right Badges & Timestamp Meta */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          flexShrink: 0,
        }}
      >
        <Badge variant={statusVariant} showIcon />
        <Badge variant={priorityVariant} showIcon={false} />

        <time
          dateTime={report.createdAt}
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            minWidth: '60px',
            textAlign: 'right',
          }}
        >
          {formatRelativeTime(report.createdAt)}
        </time>

        <ChevronRightIcon size={16} color="var(--text-muted)" />
      </div>
    </Link>
  );
}
