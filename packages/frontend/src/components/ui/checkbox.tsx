'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className, id: customId, style, ...props }, ref) => {
    const generatedId = useId();
    const inputId = customId || generatedId;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <label
          htmlFor={inputId}
          style={{
            display: 'inline-flex',
            alignItems: 'flex-start',
            gap: '0.625rem',
            cursor: props.disabled ? 'not-allowed' : 'pointer',
            minHeight: '44px',
            padding: '4px 0',
            userSelect: 'none',
          }}
        >
          <input
            ref={ref}
            type="checkbox"
            id={inputId}
            className={cn('oncampus-checkbox', className)}
            style={{
              width: '20px',
              height: '20px',
              marginTop: '2px',
              borderRadius: 'var(--radius-sm)',
              accentColor: 'var(--brand-primary)',
              cursor: props.disabled ? 'not-allowed' : 'pointer',
              ...style,
            }}
            {...props}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.9375rem', fontWeight: 500, color: 'var(--text-primary)' }}>
              {label}
            </span>
            {description && (
              <span
                style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '2px' }}
              >
                {description}
              </span>
            )}
          </div>
        </label>
        {error && (
          <p
            role="alert"
            style={{ fontSize: '0.8125rem', color: 'var(--color-danger)', marginLeft: '28px' }}
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

Checkbox.displayName = 'Checkbox';
