'use client';

import React from 'react';
import { DesktopSidebar } from './desktop-sidebar';
import { DesktopHeader } from './desktop-header';
import { MobileBottomNav } from './mobile-bottom-nav';
import { BellIcon } from '../ui/icons';
import { useAuth } from '../../context/auth-context';
import Link from 'next/link';

export interface AppShellProps {
  children: React.ReactNode;
  showSidebar?: boolean;
  showMobileNav?: boolean;
  showHeader?: boolean;
  unreadAlertsCount?: number;
  className?: string;
  cardCanvas?: boolean;
}

export function AppShell({
  children,
  showSidebar = true,
  showMobileNav = true,
  showHeader = false,
  unreadAlertsCount = 0,
  cardCanvas = true,
}: AppShellProps) {
  const { user } = useAuth();
  const studentInitial = user?.fullName
    ? (user.fullName.includes('Krishnajith')
        ? 'K'
        : (user.fullName.trim().split(' ').find((p) => p.length > 2)?.charAt(0).toUpperCase() || user.fullName.charAt(0).toUpperCase()))
    : 'K';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        padding: '1.25rem',
      }}
    >
      {/* Mobile Top Header */}
      <div
        className="md:hidden"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.5rem 0.25rem 1rem 0.25rem',
        }}
      >
        <Link href="/dashboard" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: '#0f172a',
            }}
          >
            OnCampus<span style={{ color: '#10b981' }}>.</span>
          </span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link
            href="/alerts"
            aria-label="Notifications"
            style={{ color: '#64748b' }}
          >
            <BellIcon size={20} />
          </Link>
          <Link
            href="/profile"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.8125rem',
              textDecoration: 'none',
            }}
          >
            {studentInitial}
          </Link>
        </div>
      </div>

      {/* Main Container */}
      <div
        style={{
          display: 'flex',
          gap: '1.5rem',
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          flex: 1,
          alignItems: 'flex-start',
        }}
      >
        {/* Desktop Sidebar (hidden on mobile) */}
        {showSidebar && (
          <div className="hidden md:block">
            <DesktopSidebar />
          </div>
        )}

        {/* Content Canvas */}
        <main
          id="main-content"
          tabIndex={-1}
          style={{
            flex: 1,
            width: '100%',
            minWidth: 0,
            minHeight: 'calc(100vh - 2.5rem)',
            padding: cardCanvas ? '1.75rem' : '0',
            backgroundColor: cardCanvas ? 'var(--bg-surface-card)' : 'transparent',
            borderRadius: cardCanvas ? 'var(--radius-xl)' : '0',
            border: cardCanvas ? '1px solid var(--border-subtle)' : 'none',
            boxShadow: cardCanvas ? 'var(--shadow-card)' : 'none',
            marginBottom: '4rem',
            outline: 'none',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {showHeader && (
            <div className="hidden md:block" style={{ width: '100%' }}>
              <DesktopHeader unreadAlertsCount={unreadAlertsCount} />
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Nav */}
      {showMobileNav && (
        <div className="md:hidden">
          <MobileBottomNav unreadAlertsCount={unreadAlertsCount} />
        </div>
      )}
    </div>
  );
}

