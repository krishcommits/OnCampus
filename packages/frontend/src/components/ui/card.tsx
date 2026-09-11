'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  interactive?: boolean;
}

export function Card({
  children,
  padding = 'md',
  interactive = false,
  className,
  style,
  ...props
}: CardProps) {
  const paddingMap: Record<CardPadding, string> = {
    none: '0',
    sm: '0.75rem',
    md: '1.25rem',
    lg: '1.75rem',
  };

  return (
    <div
      className={cn('surface-card', interactive && 'oncampus-card-interactive', className)}
      style={{
        backgroundColor: 'var(--bg-surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-card)',
        padding: paddingMap[padding],
        transition: interactive
          ? 'transform var(--transition-fast), box-shadow var(--transition-fast)'
          : undefined,
        cursor: interactive ? 'pointer' : 'default',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
