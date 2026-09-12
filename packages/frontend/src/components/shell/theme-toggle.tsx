'use client';

import React from 'react';
import { useTheme } from '../../context/theme-context';
import { SunIcon, MoonIcon, ChevronRightIcon } from '../ui/icons';

export interface ThemeToggleProps {
  variant?: 'pill' | 'sidebar-item';
  className?: string;
}

export function ThemeToggle({ variant = 'sidebar-item' }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const handleToggle = () => {
    if (theme === 'system') {
      setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
    } else if (theme === 'light') {
      setTheme('dark');
    } else {
      setTheme('light');
    }
  };

  const isDark = resolvedTheme === 'dark';

  if (variant === 'pill') {
    return (
      <button
        onClick={handleToggle}
        aria-label={`Current theme: ${theme}. Switch to ${isDark ? 'light' : 'dark'} mode`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.375rem 0.75rem',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface-card)',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
          fontSize: '0.8125rem',
          fontWeight: 500,
          transition: 'all var(--transition-fast)',
        }}
      >
        {isDark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
        <span>{isDark ? 'Light' : 'Dark'}</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleToggle}
      aria-label="Toggle visual theme"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        padding: '0.625rem 0.875rem',
        borderRadius: 'var(--radius-md)',
        border: 'none',
        backgroundColor: 'transparent',
        color: 'var(--text-secondary)',
        cursor: 'pointer',
        fontSize: '0.9375rem',
        fontWeight: 500,
        transition: 'all var(--transition-fast)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {isDark ? (
          <SunIcon size={18} color="var(--text-secondary)" />
        ) : (
          <MoonIcon size={18} color="var(--text-secondary)" />
        )}
        <span>Theme</span>
      </div>
      <ChevronRightIcon size={16} color="var(--text-muted)" />
    </button>
  );
}
