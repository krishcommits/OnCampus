'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    { label, helperText, error, leftIcon, rightIcon, className, id: customId, style, ...props },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = customId || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const hasError = Boolean(error);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{
              fontSize: '0.875rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
            }}
          >
            {label}
            {props.required && (
              <span style={{ color: 'var(--color-danger)', marginLeft: '4px' }}>*</span>
            )}
          </label>
        )}

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
          {leftIcon && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            >
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
            className={cn('oncampus-input', className)}
            style={{
              width: '100%',
              height: '44px',
              paddingLeft: leftIcon ? '2.5rem' : '0.875rem',
              paddingRight: rightIcon ? '2.5rem' : '0.875rem',
              fontSize: '0.9375rem',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${hasError ? 'var(--color-danger)' : 'var(--border-subtle)'}`,
              backgroundColor: 'var(--bg-surface-card)',
              color: 'var(--text-primary)',
              transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
              ...style,
            }}
            {...props}
          />

          {rightIcon && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                color: 'var(--text-muted)',
              }}
            >
              {rightIcon}
            </div>
          )}
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            style={{ fontSize: '0.8125rem', color: 'var(--color-danger)', marginTop: '2px' }}
          >
            {error}
          </p>
        )}

        {!error && helperText && (
          <p
            id={helperId}
            style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}
          >
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
