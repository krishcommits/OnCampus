'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '../../lib/utils';

export interface RadioOption {
  value: string;
  label: React.ReactNode;
  description?: string;
  disabled?: boolean;
}

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ label, description, className, id: customId, style, ...props }, ref) => {
    const generatedId = useId();
    const inputId = customId || generatedId;

    return (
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
          type="radio"
          id={inputId}
          className={cn('oncampus-radio', className)}
          style={{
            width: '20px',
            height: '20px',
            marginTop: '2px',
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
    );
  },
);

Radio.displayName = 'Radio';

export interface RadioGroupProps {
  name: string;
  label?: string;
  options: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  className?: string;
}

export function RadioGroup({
  name,
  label,
  options,
  value,
  onChange,
  error,
  className,
}: RadioGroupProps) {
  return (
    <fieldset
      style={{
        border: 'none',
        padding: 0,
        margin: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}
      className={className}
    >
      {label && (
        <legend
          style={{
            fontSize: '0.875rem',
            fontWeight: 500,
            color: 'var(--text-primary)',
            marginBottom: '0.25rem',
          }}
        >
          {label}
        </legend>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {options.map((opt) => (
          <Radio
            key={opt.value}
            name={name}
            value={opt.value}
            checked={value === opt.value}
            disabled={opt.disabled}
            onChange={(e) => onChange?.(e.target.value)}
            label={opt.label}
            description={opt.description}
          />
        ))}
      </div>
      {error && (
        <p
          role="alert"
          style={{ fontSize: '0.8125rem', color: 'var(--color-danger)', marginTop: '2px' }}
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
