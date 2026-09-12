'use client';

import React from 'react';
import Link from 'next/link';
import { AuthUser } from '@oncampus/shared';
import { DesktopHeader } from '../shell/desktop-header';
import { PlusIcon, ArrowRightIcon } from '../ui/icons';

export interface StudentHeaderProps {
  user: AuthUser;
  onReportClick?: () => void;
}

export function StudentHeader({ user, onReportClick }: StudentHeaderProps) {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = user?.fullName ? user.fullName.split(' ')[0] : 'Krishnajith';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', width: '100%' }}>
      {/* Top Search & Institution Header */}
      <DesktopHeader />

      {/* Hero Welcome & Primary Action Section */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Left Welcome Message */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span
            className="text-overline"
            style={{
              color: 'var(--brand-primary)',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            WELCOME TO ONCAMPUS
          </span>
          <h1
            className="text-page-title"
            style={{
              margin: '0.125rem 0',
              color: 'var(--text-primary)',
              fontSize: '1.875rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
            }}
          >
            {getGreeting()}, {firstName}
          </h1>
          <p
            className="text-body-primary"
            style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9375rem' }}
          >
            Here&apos;s what needs your attention today.
          </p>
        </div>

        {/* Right Prominent Action CTA */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '0.375rem',
          }}
        >
          <Link href="/reports/new" style={{ textDecoration: 'none' }}>
            <button
              onClick={onReportClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.625rem',
                backgroundColor: 'var(--brand-primary)',
                color: '#ffffff',
                border: 'none',
                padding: '0.75rem 1.375rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.9375rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: 'var(--shadow-button)',
                transition: 'all var(--transition-fast)',
              }}
            >
              <PlusIcon size={18} color="#ffffff" />
              <span>Report a New Campus Issue</span>
              <ArrowRightIcon size={16} color="#ffffff" />
            </button>
          </Link>
          <span
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              textAlign: 'right',
            }}
          >
            Help us keep our campus safe, clean and better for everyone.
          </span>
        </div>
      </div>
    </div>
  );
}
