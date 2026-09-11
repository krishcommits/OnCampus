'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  label?: React.ReactNode;
}

export function Divider({
  orientation = 'horizontal',
  label,
  className,
  style,
  ...props
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn('oncampus-divider-vertical', className)}
        style={{
          width: '1px',
          height: '100%',
          backgroundColor: 'var(--border-subtle)',
          margin: '0 0.5rem',
          ...style,
        }}
        {...props}
      />
    );
  }

  if (label) {
    return (
      <div
        role="separator"
        aria-orientation="horizontal"
        className={cn('oncampus-divider-with-label', className)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          width: '100%',
          margin: '1rem 0',
          ...style,
        }}
        {...props}
      >
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 500,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {label}
        </span>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      className={cn('oncampus-divider', className)}
      style={{
        width: '100%',
        height: '1px',
        backgroundColor: 'var(--border-subtle)',
        margin: '0.75rem 0',
        ...style,
      }}
      {...props}
    />
  );
}
