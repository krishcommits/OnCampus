'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HomeIcon, ClipboardListIcon, PlusIcon, BellIcon, UserIcon } from '../ui/icons';

export interface MobileBottomNavProps {
  unreadAlertsCount?: number;
}

export function MobileBottomNav({ unreadAlertsCount = 0 }: MobileBottomNavProps) {
  const pathname = usePathname();

  const isHome = pathname === '/' || pathname === '/dashboard';
  const isReports = pathname.startsWith('/reports') && pathname !== '/reports/new';
  const isAlerts = pathname.startsWith('/alerts');
  const isProfile = pathname.startsWith('/profile');

  return (
    <nav
      aria-label="Mobile Navigation"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0.375rem 0.5rem calc(0.375rem + env(safe-area-inset-bottom, 0px)) 0.5rem',
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface-card)',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.05)',
      }}
    >
      {/* 1. Home */}
      <Link
        href="/dashboard"
        aria-label="Home"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '44px',
          minHeight: '44px',
          padding: '4px',
          color: isHome ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
        }}
      >
        <HomeIcon size={20} color={isHome ? 'var(--brand-primary)' : 'var(--text-secondary)'} />
        <span style={{ fontSize: '0.6875rem', fontWeight: isHome ? 700 : 500 }}>Home</span>
      </Link>

      {/* 2. Reports */}
      <Link
        href="/reports"
        aria-label="My Reports"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '44px',
          minHeight: '44px',
          padding: '4px',
          color: isReports ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
        }}
      >
        <ClipboardListIcon
          size={20}
          color={isReports ? 'var(--brand-primary)' : 'var(--text-secondary)'}
        />
        <span style={{ fontSize: '0.6875rem', fontWeight: isReports ? 700 : 500 }}>Reports</span>
      </Link>

      {/* 3. Elevated Center Action: Report Issue */}
      <div style={{ position: 'relative', marginTop: '-18px' }}>
        <Link
          href="/reports/new"
          aria-label="Report Issue"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            backgroundColor: 'var(--brand-primary)',
            color: '#ffffff',
            boxShadow: '0 4px 14px rgba(29, 104, 230, 0.4)',
            textDecoration: 'none',
            transition: 'transform var(--transition-fast)',
          }}
        >
          <PlusIcon size={24} color="#ffffff" />
        </Link>
      </div>

      {/* 4. Alerts */}
      <Link
        href="/alerts"
        aria-label="Alerts"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '44px',
          minHeight: '44px',
          padding: '4px',
          color: isAlerts ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
        }}
      >
        <BellIcon size={20} color={isAlerts ? 'var(--brand-primary)' : 'var(--text-secondary)'} />
        <span style={{ fontSize: '0.6875rem', fontWeight: isAlerts ? 700 : 500 }}>Alerts</span>
        {unreadAlertsCount > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '4px',
              right: '8px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-danger)',
            }}
          />
        )}
      </Link>

      {/* 5. Profile */}
      <Link
        href="/profile"
        aria-label="Profile"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '44px',
          minHeight: '44px',
          padding: '4px',
          color: isProfile ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
        }}
      >
        <UserIcon size={20} color={isProfile ? 'var(--brand-primary)' : 'var(--text-secondary)'} />
        <span style={{ fontSize: '0.6875rem', fontWeight: isProfile ? 700 : 500 }}>Profile</span>
      </Link>
    </nav>
  );
}
