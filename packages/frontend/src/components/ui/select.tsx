'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      error,
      options = [],
      placeholder,
      children,
      className,
      id: customId,
      style,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = customId || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    const hasError = Boolean(error);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', width: '100%' }}>
        {label && (
          <label
            htmlFor={selectId}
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

        <div style={{ position: 'relative', width: '100%', display: 'flex', alignItems: 'center' }}>
          <select
            ref={ref}
            id={selectId}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : helperText ? helperId : undefined}
            className={cn('oncampus-select', className)}
            style={{
              width: '100%',
              height: '44px',
              paddingLeft: '0.875rem',
              paddingRight: '2.5rem',
              fontSize: '0.9375rem',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${hasError ? 'var(--color-danger)' : 'var(--border-subtle)'}`,
              backgroundColor: 'var(--bg-surface-card)',
              color: 'var(--text-primary)',
              appearance: 'none',
              WebkitAppearance: 'none',
              cursor: props.disabled ? 'not-allowed' : 'pointer',
              ...style,
            }}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.length > 0
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          {/* Custom Chevron Indicator */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: '0.875rem',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.875rem',
            }}
          >
            ▼
          </div>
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

Select.displayName = 'Select';
