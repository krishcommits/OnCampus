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
  icon?: React.ReactNode;
  showIcon?: boolean;
}

const BADGE_CONFIG: Record<
  StatusVariant,
  { label: string; bg: string; text: string; defaultIcon: string }
> = {
  SUBMITTED: {
    label: 'Submitted',
    bg: '#F1F5F9',
    text: '#334155',
    defaultIcon: '🕒',
  },
  ACKNOWLEDGED: {
    label: 'Acknowledged',
    bg: '#E0F2FE',
    text: '#0369A1',
    defaultIcon: '👁️',
  },
  ASSIGNED: {
    label: 'Assigned',
    bg: '#E0E7FF',
    text: '#3730A3',
    defaultIcon: '👤',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: '#FEF3C7',
    text: '#92400E',
    defaultIcon: '⚡',
  },
  RESOLVED: {
    label: 'Resolved',
    bg: '#DCFCE7',
    text: '#166534',
    defaultIcon: '✓',
  },
  STUDENT_CONFIRMED: {
    label: 'Student Confirmed',
    bg: '#CCFBF1',
    text: '#115E59',
    defaultIcon: '★',
  },
  CLOSED: {
    label: 'Closed',
    bg: '#F3F4F6',
    text: '#374151',
    defaultIcon: '🔒',
  },
  CLOSED_STUDENT: {
    label: 'Closed (Confirmed)',
    bg: '#F3F4F6',
    text: '#374151',
    defaultIcon: '🔒',
  },
  CLOSED_AUTO: {
    label: 'Closed (Auto-Timeout)',
    bg: '#F3E8FF',
    text: '#6B21A8',
    defaultIcon: '⏱️',
  },
  LOW: {
    label: 'Low Priority',
    bg: '#F1F5F9',
    text: '#475569',
    defaultIcon: '↓',
  },
  MEDIUM: {
    label: 'Medium Priority',
    bg: '#EFF6FF',
    text: '#1E40AF',
    defaultIcon: '•',
  },
  HIGH: {
    label: 'High Priority',
    bg: '#FEF3C7',
    text: '#92400E',
    defaultIcon: '▲',
  },
  CRITICAL: {
    label: 'Critical Priority',
    bg: '#FEE2E2',
    text: '#991B1B',
    defaultIcon: '🔥',
  },
  DEFAULT: {
    label: 'General',
    bg: '#F1F5F9',
    text: '#334155',
    defaultIcon: '•',
  },
};

export function Badge({
  variant = 'DEFAULT',
  label,
  icon,
  showIcon = false,
  children,
  className,
  style,
  ...props
}: BadgeProps) {
  const config = BADGE_CONFIG[variant] || BADGE_CONFIG.DEFAULT;
  const displayLabel = label || children || config.label;
  const displayIcon = icon !== undefined ? icon : showIcon ? config.defaultIcon : null;

  return (
    <span
      className={cn('oncampus-badge', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.375rem',
        padding: '0.25rem 0.625rem',
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: 1,
        borderRadius: 'var(--radius-full)',
        backgroundColor: config.bg,
        color: config.text,
        userSelect: 'none',
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...props}
    >
      {displayIcon && (
        <span aria-hidden="true" style={{ fontSize: '0.8125rem' }}>
          {displayIcon}
        </span>
      )}
      <span>{displayLabel}</span>
    </span>
  );
}
