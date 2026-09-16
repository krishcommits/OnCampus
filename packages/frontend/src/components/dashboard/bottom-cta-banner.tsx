'use client';

import React from 'react';
import Link from 'next/link';
import { LeafIcon } from '../ui/icons';

export function BottomCtaBanner() {
  return (
    <div
      style={{
        width: '100%',
        backgroundColor: '#f2f8f5',
        borderRadius: '20px',
        border: '1px solid #e2f0e8',
        padding: '1.25rem 1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.25rem',
      }}
    >
      {/* Left Info: Leaf Icon + Copy */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            backgroundColor: '#e3f5eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <LeafIcon size={22} color="#10b981" />
        </div>

        <div>
          <h4
            style={{
              margin: 0,
              fontSize: '0.9375rem',
              fontWeight: 700,
              color: '#0f172a',
            }}
          >
            Together for a better campus.
          </h4>
          <p
            style={{
              margin: '3px 0 0 0',
              fontSize: '0.8125rem',
              color: '#64748b',
              lineHeight: 1.4,
            }}
          >
            Your voice helps create a cleaner, safer and more vibrant campus for everyone.
          </p>
        </div>
      </div>

      {/* Right Link */}
      <Link
        href="/reports/new"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.375rem',
          fontSize: '0.9375rem',
          fontWeight: 600,
          color: '#10b981',
          textDecoration: 'none',
          whiteSpace: 'nowrap',
          transition: 'gap 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = '#059669';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = '#10b981';
        }}
      >
        <span>Get involved</span>
        <span>→</span>
      </Link>
    </div>
  );
}
