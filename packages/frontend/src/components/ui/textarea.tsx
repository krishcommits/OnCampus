'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  maxLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, helperText, error, maxLength, value, className, id: customId, style, ...props },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = customId || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const hasError = Boolean(error);
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
          {maxLength && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {currentLength} / {maxLength}
            </span>
          )}
        </div>

        <textarea
          ref={ref}
          id={inputId}
          maxLength={maxLength}
          value={value}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
          className={cn('oncampus-textarea', className)}
          style={{
            width: '100%',
            minHeight: '88px',
            padding: '0.75rem 0.875rem',
            fontSize: '0.9375rem',
            fontFamily: 'inherit',
            lineHeight: 1.5,
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${hasError ? 'var(--color-danger)' : 'var(--border-subtle)'}`,
            backgroundColor: 'var(--bg-surface-card)',
            color: 'var(--text-primary)',
            resize: 'vertical',
            transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
            ...style,
          }}
          {...props}
        />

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

Textarea.displayName = 'Textarea';
