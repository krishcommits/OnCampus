'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

export function Spinner({
  size = 'md',
  color = 'var(--brand-primary)',
  className,
  style,
  ...props
}: SpinnerProps) {
  const sizeMap = {
    sm: '16px',
    md: '24px',
    lg: '36px',
  };

  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn('oncampus-spinner', className)}
      style={{
        display: 'inline-block',
        width: sizeMap[size],
        height: sizeMap[size],
        border: '3px solid var(--border-subtle)',
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'oncampus-spin 0.8s linear infinite',
        ...style,
      }}
      {...props}
    />
  );
}

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
}

export function Skeleton({
  width = '100%',
  height = '20px',
  borderRadius = 'var(--radius-md)',
  className,
  style,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('oncampus-skeleton', className)}
      style={{
        width,
        height,
        borderRadius,
        backgroundColor: 'var(--border-subtle)',
        opacity: 0.6,
        ...style,
      }}
      {...props}
    />
  );
}

export interface LoadingStateProps extends React.HTMLAttributes<HTMLDivElement> {
  message?: string;
}

export function LoadingState({
  message = 'Loading...',
  className,
  style,
  ...props
}: LoadingStateProps) {
  return (
    <div
      role="status"
      className={cn('oncampus-loading-state', className)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1rem',
        gap: '1rem',
        color: 'var(--text-secondary)',
        ...style,
      }}
      {...props}
    >
      <Spinner size="lg" />
      <p style={{ fontSize: '0.9375rem', fontWeight: 500 }}>{message}</p>
    </div>
  );
}
