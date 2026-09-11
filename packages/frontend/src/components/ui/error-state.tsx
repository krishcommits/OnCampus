'use client';

import React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './button';

export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try Again',
  onRetry,
  className,
  style,
  ...props
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn('oncampus-error-state', className)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '2.5rem 1.5rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-danger-bg)',
        backgroundColor: 'var(--bg-surface-card)',
        gap: '0.75rem',
        ...style,
      }}
      {...props}
    >
      <div
        aria-hidden="true"
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-danger-bg)',
          color: 'var(--color-danger)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.25rem',
          fontWeight: 700,
        }}
      >
        !
      </div>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
        {title}
      </h3>
      <p
        style={{
          fontSize: '0.875rem',
          color: 'var(--text-secondary)',
          maxWidth: '400px',
          lineHeight: 1.5,
        }}
      >
        {message}
      </p>
      {onRetry && (
        <div style={{ marginTop: '0.5rem' }}>
          <Button variant="outline" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
