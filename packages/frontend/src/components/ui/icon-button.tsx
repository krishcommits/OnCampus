'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export type IconButtonVariant = 'ghost' | 'glass' | 'solid';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  variant?: IconButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      children,
      'aria-label': ariaLabel,
      variant = 'ghost',
      size = 'md',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const sizeDimensions = {
      sm: '36px',
      md: '44px',
      lg: '52px',
    }[size];

    const getVariantStyle = (): React.CSSProperties => {
      switch (variant) {
        case 'glass':
          return {
            backgroundColor: 'var(--bg-surface-glass)',
            border: '1px solid var(--border-glass)',
            backdropFilter: 'var(--blur-nav)',
            WebkitBackdropFilter: 'var(--blur-nav)',
          };
        case 'solid':
          return {
            backgroundColor: 'var(--brand-primary)',
            color: '#FFFFFF',
            border: '1px solid transparent',
          };
        case 'ghost':
        default:
          return {
            backgroundColor: 'transparent',
            border: '1px solid transparent',
          };
      }
    };

    return (
      <button
        ref={ref}
        aria-label={ariaLabel}
        className={cn('oncampus-icon-button', className)}
        style={{
          width: sizeDimensions,
          height: sizeDimensions,
          minWidth: '44px', // Touch accessibility guideline
          minHeight: '44px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-primary)',
          cursor: props.disabled ? 'not-allowed' : 'pointer',
          opacity: props.disabled ? 0.5 : 1,
          transition: 'all var(--transition-fast)',
          ...getVariantStyle(),
          ...style,
        }}
        {...props}
      >
        {children}
      </button>
    );
  },
);

IconButton.displayName = 'IconButton';
