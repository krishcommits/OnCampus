'use client';

import React from 'react';
import Link from 'next/link';
import { PlusIcon, ListIcon, CompassIcon, BarChartIcon } from '../ui/icons';

const ACTIONS = [
  {
    id: 'report',
    title: 'Report an Issue',
    description: "Let us know what's wrong.",
    href: '/reports/new',
    iconBg: '#dcfce7',
    iconColor: '#10b981',
    Icon: PlusIcon,
  },
  {
    id: 'track',
    title: 'Track Status',
    description: 'Check your complaints.',
    href: '/reports',
    iconBg: '#dbeafe',
    iconColor: '#3b82f6',
    Icon: ListIcon,
  },
  {
    id: 'explore',
    title: 'Explore',
    description: 'Browse issues by location.',
    href: '/explore',
    iconBg: '#f3e8ff',
    iconColor: '#a855f7',
    Icon: CompassIcon,
  },
  {
    id: 'insights',
    title: 'View Insights',
    description: "See what's changing.",
    href: '/analytics',
    iconBg: '#d1fae5',
    iconColor: '#059669',
    Icon: BarChartIcon,
  },
];

export function QuickActionsSection() {
  return (
    <section aria-label="Quick Actions" style={{ width: '100%' }}>
      {/* Section Title */}
      <h2
        style={{
          fontSize: '1.1875rem',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: '#0f172a',
          margin: '0 0 1rem 0',
        }}
      >
        Quick Actions
      </h2>

      {/* 4 Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {ACTIONS.map((action) => (
          <Link
            key={action.id}
            href={action.href}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #f1f5f9',
              boxShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.02)',
              padding: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1.125rem',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px -2px rgba(0, 0, 0, 0.05)';
              e.currentTarget.style.borderColor = '#e2e8f0';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 10px -2px rgba(0, 0, 0, 0.02)';
              e.currentTarget.style.borderColor = '#f1f5f9';
            }}
          >
            {/* Color Circle Icon */}
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                backgroundColor: action.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <action.Icon size={22} color={action.iconColor} />
            </div>

            {/* Texts */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                {action.title}
              </h3>
              <p
                style={{
                  margin: '3px 0 0 0',
                  fontSize: '0.8125rem',
                  color: '#64748b',
                  lineHeight: 1.3,
                }}
              >
                {action.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
