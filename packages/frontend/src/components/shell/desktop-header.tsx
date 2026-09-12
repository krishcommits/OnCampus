'use client';

import React from 'react';
import { SearchIcon, BuildingIcon } from '../ui/icons';

export interface DesktopHeaderProps {
  institutionName?: string;
  institutionLocation?: string;
  currentDateText?: string;
}

export function DesktopHeader({
  institutionName = 'Rajarajeswari College of Engineering',
  institutionLocation = 'Bengaluru, Karnataka',
  currentDateText,
}: DesktopHeaderProps) {
  const dateFormatted =
    currentDateText ||
    new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.5rem',
        width: '100%',
        paddingBottom: '1.25rem',
        borderBottom: '1px solid var(--border-subtle)',
        flexWrap: 'wrap',
      }}
    >
      {/* Search Input Bar */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          maxWidth: '380px',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '14px',
            display: 'flex',
            alignItems: 'center',
            color: 'var(--text-muted)',
            pointerEvents: 'none',
          }}
        >
          <SearchIcon size={16} />
        </span>
        <input
          type="text"
          placeholder="Search campus services, guides, or help..."
          style={{
            width: '100%',
            height: '40px',
            padding: '0 1rem 0 2.5rem',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-canvas)',
            color: 'var(--text-primary)',
            fontSize: '0.8125rem',
            outline: 'none',
            transition:
              'border-color var(--transition-fast), background-color var(--transition-fast)',
          }}
        />
      </div>

      {/* Institution Info & Live Date */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-subtle)',
              color: 'var(--brand-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BuildingIcon size={18} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {institutionName}
            </span>
            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
              {institutionLocation}
            </span>
          </div>
        </div>

        <span
          className="text-numeric"
          style={{
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
            fontWeight: 500,
            borderLeft: '1px solid var(--border-subtle)',
            paddingLeft: '1.25rem',
          }}
        >
          {dateFormatted}
        </span>
      </div>
    </div>
  );
}
