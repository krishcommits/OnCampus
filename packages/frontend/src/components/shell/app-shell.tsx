'use client';

import React from 'react';
import { DesktopSidebar } from './desktop-sidebar';
import { MobileBottomNav } from './mobile-bottom-nav';
import { BrandLogo } from '../brand/brand-logo';
import { BellIcon } from '../ui/icons';
import { useAuth } from '../../context/auth-context';
import Link from 'next/link';

export interface AppShellProps {
  children: React.ReactNode;
  showSidebar?: boolean;
  showMobileNav?: boolean;
  unreadAlertsCount?: number;
  className?: string;
}

export function AppShell({
  children,
  showSidebar = true,
  showMobileNav = true,
  unreadAlertsCount = 0,
}: AppShellProps) {
  const { user } = useAuth();
  const studentInitial = user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'K';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-surface-canvas)',
        backgroundImage: 'var(--bg-atmospheric)',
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
        <Link href="/dashboard" style={{ textDecoration: 'none' }}>
          <BrandLogo size="sm" showText={true} showTagline={true} />
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link
            href="/alerts"
            aria-label="Notifications"
            style={{ color: 'var(--text-secondary)' }}
          >
            <BellIcon size={20} />
          </Link>
          <Link
            href="/profile"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: '#172554',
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
          gap: '1.25rem',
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

        {/* Content Card Canvas */}
        <main
          id="main-content"
          tabIndex={-1}
          className="surface-glass-card"
          style={{
            flex: 1,
            width: '100%',
            minHeight: 'calc(100vh - 2.5rem)',
            padding: '1.75rem',
            backgroundColor: 'var(--bg-surface-card)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            marginBottom: '4rem', // accounts for mobile bottom nav
            outline: 'none',
          }}
        >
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
