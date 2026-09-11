'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'emergency' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className,
      disabled,
      style,
      ...props
    },
    ref,
  ) => {
    const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
      sm: {
        height: '36px',
        padding: '0 0.75rem',
        fontSize: '0.8125rem',
        gap: '0.375rem',
      },
      md: {
        height: '44px',
        padding: '0 1rem',
        fontSize: '0.9375rem',
        gap: '0.5rem',
      },
      lg: {
        height: '52px',
        padding: '0 1.5rem',
        fontSize: '1rem',
        gap: '0.625rem',
      },
    };

    const getVariantStyles = (): React.CSSProperties => {
      switch (variant) {
        case 'primary':
          return {
            backgroundColor: 'var(--brand-primary)',
            color: '#FFFFFF',
            border: '1px solid transparent',
            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
          };
        case 'secondary':
          return {
            backgroundColor: 'var(--bg-surface-glass)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-glass)',
            backdropFilter: 'var(--blur-nav)',
            WebkitBackdropFilter: 'var(--blur-nav)',
          };
        case 'ghost':
          return {
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            border: '1px solid transparent',
          };
        case 'emergency':
          return {
            backgroundColor: 'var(--color-emergency)',
            color: '#FFFFFF',
            border: '1px solid transparent',
            boxShadow: '0 4px 14px rgba(225, 29, 72, 0.35)',
            fontWeight: 700,
          };
        case 'outline':
          return {
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          };
      }
    };

    const baseStyle: React.CSSProperties = {
      display: fullWidth ? 'flex' : 'inline-flex',
      width: fullWidth ? '100%' : 'auto',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 'var(--radius-md)',
      fontWeight: 600,
      cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.5 : 1,
      transition: 'all var(--transition-fast)',
      userSelect: 'none',
      textDecoration: 'none',
      ...sizeStyles[size],
      ...getVariantStyles(),
      ...style,
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        style={baseStyle}
        className={cn('oncampus-button', className)}
        {...props}
      >
        {isLoading ? (
          <span
            aria-hidden="true"
            style={{
              width: '16px',
              height: '16px',
              border: '2px solid currentColor',
              borderRightColor: 'transparent',
              borderRadius: '50%',
              display: 'inline-block',
              animation: 'spin 0.75s linear infinite',
            }}
          />
        ) : (
          leftIcon && <span aria-hidden="true">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = 'Button';
