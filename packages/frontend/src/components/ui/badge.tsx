'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export type StatusVariant =
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'STUDENT_CONFIRMED'
  | 'CLOSED'
  | 'CLOSED_STUDENT'
  | 'CLOSED_AUTO'
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL'
  | 'DEFAULT';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusVariant;
  label?: string;
  showIcon?: boolean;
}

const BADGE_CONFIG: Record<
  StatusVariant,
  { label: string; bg: string; text: string; dotColor: string }
> = {
  SUBMITTED: {
    label: 'Open',
    bg: 'rgba(29, 104, 230, 0.08)',
    text: '#1d68e6',
    dotColor: '#1d68e6',
  },
  ACKNOWLEDGED: {
    label: 'Acknowledged',
    bg: 'rgba(29, 104, 230, 0.08)',
    text: '#1d68e6',
    dotColor: '#1d68e6',
  },
  ASSIGNED: {
    label: 'Assigned',
    bg: 'rgba(109, 40, 217, 0.08)',
    text: '#6d28d9',
    dotColor: '#6d28d9',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: '#fff7ed',
    text: '#c2410c',
    dotColor: '#f97316',
  },
  RESOLVED: {
    label: 'Resolved',
    bg: '#f0fdf4',
    text: '#15803d',
    dotColor: '#22c55e',
  },
  STUDENT_CONFIRMED: {
    label: 'Confirmed',
    bg: '#f0fdf4',
    text: '#15803d',
    dotColor: '#22c55e',
  },
  CLOSED: {
    label: 'Closed',
    bg: '#f3f4f6',
    text: '#4b5563',
    dotColor: '#9ca3af',
  },
  CLOSED_STUDENT: {
    label: 'Closed (Confirmed)',
    bg: '#f3f4f6',
    text: '#4b5563',
    dotColor: '#9ca3af',
  },
  CLOSED_AUTO: {
    label: 'Closed (Auto)',
    bg: '#f3f4f6',
    text: '#4b5563',
    dotColor: '#9ca3af',
  },
  LOW: {
    label: 'Low',
    bg: '#f3f4f6',
    text: '#4b5563',
    dotColor: '#9ca3af',
  },
  MEDIUM: {
    label: 'Medium',
    bg: '#fffbeb',
    text: '#b45309',
    dotColor: '#f59e0b',
  },
  HIGH: {
    label: 'High',
    bg: '#fef2f2',
    text: '#b91c1c',
    dotColor: '#ef4444',
  },
  CRITICAL: {
    label: 'Critical',
    bg: '#fef2f2',
    text: '#b91c1c',
    dotColor: '#ef4444',
  },
  DEFAULT: {
    label: 'Notice',
    bg: '#f3f4f6',
    text: '#4b5563',
    dotColor: '#9ca3af',
  },
};

export function Badge({
  variant = 'DEFAULT',
  label,
  showIcon = true,
  children,
  className,
  style,
  ...props
}: BadgeProps) {
  const config = BADGE_CONFIG[variant] || BADGE_CONFIG.DEFAULT;
  const displayText = label || children || config.label;

  return (
    <span
      className={cn('oncampus-badge', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '3px 10px',
        borderRadius: 'var(--radius-full)',
        backgroundColor: config.bg,
        color: config.text,
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: '0.01em',
        border: `1px solid ${config.bg}`,
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...props}
    >
      {showIcon && (
        <span
          aria-hidden="true"
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: config.dotColor,
            flexShrink: 0,
          }}
        />
      )}
      <span>{displayText}</span>
    </span>
  );
}
