'use client';

import React from 'react';
import { useTheme } from '../../context/theme-context';
import { cn } from '../../lib/utils';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, resolvedTheme, toggleTheme, setTheme } = useTheme();

  return (
    <div
      className={cn('inline-flex items-center gap-1', className)}
      style={{ display: 'inline-flex', alignItems: 'center' }}
    >
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Current theme is ${theme} (${resolvedTheme} mode). Click to toggle theme.`}
        title={`Theme: ${theme.toUpperCase()} (Click to switch)`}
        style={{
          minWidth: '44px',
          minHeight: '44px',
          padding: '0.5rem 0.75rem',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'transparent',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          fontSize: '0.875rem',
          fontWeight: 500,
          transition: 'all var(--transition-fast)',
        }}
      >
        {resolvedTheme === 'dark' ? (
          <span aria-hidden="true" style={{ fontSize: '1.125rem' }}>
            🌙
          </span>
        ) : (
          <span aria-hidden="true" style={{ fontSize: '1.125rem' }}>
            ☀️
          </span>
        )}
        {showLabel && <span style={{ textTransform: 'capitalize' }}>{theme}</span>}
      </button>

      {/* Accessible direct theme pills */}
      <div
        role="group"
        aria-label="Select color theme"
        style={{
          display: 'none',
          gap: '2px',
          backgroundColor: 'var(--brand-subtle)',
          padding: '2px',
          borderRadius: 'var(--radius-md)',
        }}
      >
        {(['light', 'dark', 'system'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTheme(t)}
            aria-pressed={theme === t}
            style={{
              padding: '4px 8px',
              fontSize: '0.75rem',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: theme === t ? 'var(--bg-surface-card)' : 'transparent',
              color: theme === t ? 'var(--brand-primary)' : 'var(--text-secondary)',
              fontWeight: theme === t ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
