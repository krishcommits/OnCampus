'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface MobileBottomNavProps {
  unreadAlertsCount?: number;
  onReportClick?: () => void;
}

export function MobileBottomNav({ unreadAlertsCount = 0, onReportClick }: MobileBottomNavProps) {
  const pathname = usePathname();

  const isHome = pathname === '/';
  const isReports = pathname === '/reports';
  const isAlerts = pathname === '/alerts';
  const isProfile = pathname === '/profile';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="glass-nav oncampus-mobile-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0.5rem 0.5rem calc(0.5rem + env(safe-area-inset-bottom, 0px)) 0.5rem',
        borderTop: '1px solid var(--border-glass)',
        backgroundColor: 'var(--bg-surface-glass)',
        backdropFilter: 'var(--blur-nav)',
        WebkitBackdropFilter: 'var(--blur-nav)',
      }}
    >
      {/* 1. Home */}
      <Link
        href="/"
        aria-label="Home"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '44px',
          minHeight: '44px',
          padding: '4px 8px',
          color: isHome ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
          transition: 'color var(--transition-fast)',
        }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
          🏠
        </span>
        <span style={{ fontSize: '0.6875rem', fontWeight: isHome ? 600 : 400 }}>Home</span>
      </Link>

      {/* 2. My Reports */}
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
          padding: '4px 8px',
          color: isReports ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
          transition: 'color var(--transition-fast)',
        }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
          📋
        </span>
        <span style={{ fontSize: '0.6875rem', fontWeight: isReports ? 600 : 400 }}>Reports</span>
      </Link>

      {/* 3. Elevated Center Action: Report */}
      <div style={{ position: 'relative', marginTop: '-20px' }}>
        <Link
          href="/showcase"
          onClick={onReportClick}
          aria-label="Create Report"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            backgroundColor: 'var(--brand-primary)',
            color: '#FFFFFF',
            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
            textDecoration: 'none',
            fontSize: '1.75rem',
            fontWeight: 400,
            transition: 'transform var(--transition-fast)',
          }}
        >
          <span aria-hidden="true" style={{ lineHeight: 1 }}>
            +
          </span>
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
          padding: '4px 8px',
          color: isAlerts ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
          transition: 'color var(--transition-fast)',
        }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
          🔔
        </span>
        <span style={{ fontSize: '0.6875rem', fontWeight: isAlerts ? 600 : 400 }}>Alerts</span>
        {unreadAlertsCount > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '4px',
              right: '12px',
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
          padding: '4px 8px',
          color: isProfile ? 'var(--brand-primary)' : 'var(--text-secondary)',
          textDecoration: 'none',
          gap: '2px',
          transition: 'color var(--transition-fast)',
        }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>
          👤
        </span>
        <span style={{ fontSize: '0.6875rem', fontWeight: isProfile ? 600 : 400 }}>Profile</span>
      </Link>
    </nav>
  );
}
