'use client';

import React from 'react';
import { SparklesIcon } from '../ui/icons';

export function CampusMessageCard() {
  return (
    <div
      style={{
        backgroundColor: '#edf5ff',
        backgroundImage: 'linear-gradient(180deg, #e3f0fc 0%, #d4e7fb 100%)',
        border: '1px solid rgba(191, 219, 254, 0.6)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.75rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: '280px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative campus graphic background effect */}
      <div
        style={{
          position: 'absolute',
          right: '-20px',
          bottom: '-20px',
          opacity: 0.12,
          color: 'var(--brand-primary)',
          pointerEvents: 'none',
        }}
      >
        <SparklesIcon size={180} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', zIndex: 1 }}>
        <h3
          style={{
            margin: 0,
            fontSize: '1.25rem',
            fontWeight: 800,
            color: '#0f3b82',
            lineHeight: 1.3,
          }}
        >
          A cleaner, safer, better campus starts with you.
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: '0.875rem',
            fontWeight: 600,
            color: '#2563eb',
          }}
        >
          Report. Improve. Belong.
        </p>
      </div>

      <div
        style={{
          borderTop: '1px solid rgba(147, 197, 253, 0.4)',
          paddingTop: '1rem',
          zIndex: 1,
        }}
      >
        <blockquote
          style={{
            margin: 0,
            fontSize: '0.8125rem',
            fontStyle: 'italic',
            color: '#3b82f6',
            lineHeight: 1.4,
          }}
        >
          &ldquo;Small actions make a big difference.&rdquo;
        </blockquote>
        <span
          style={{
            display: 'block',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#1d4ed8',
            marginTop: '4px',
          }}
        >
          — OnCampus
        </span>
      </div>
    </div>
  );
}
