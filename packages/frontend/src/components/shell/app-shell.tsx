'use client';

import React from 'react';
import { DesktopHeader } from './desktop-header';
import { DesktopSidebar } from './desktop-sidebar';
import { MobileBottomNav } from './mobile-bottom-nav';
import { cn } from '../../lib/utils';

export interface AppShellProps {
  children: React.ReactNode;
  showSidebar?: boolean;
  showHeader?: boolean;
  showMobileNav?: boolean;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  unreadAlertsCount?: number;
  className?: string;
}

export function AppShell({
  children,
  showSidebar = true,
  showHeader = true,
  showMobileNav = true,
  userName,
  userEmail,
  userRole,
  unreadAlertsCount = 0,
  className,
}: AppShellProps) {
  return (
    <div
      className={cn('oncampus-app-shell atmospheric-bg', className)}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Desktop & Tablet Top Navigation */}
      {showHeader && (
        <DesktopHeader
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
          unreadAlertsCount={unreadAlertsCount}
        />
      )}

      {/* Main Layout Area */}
      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        {/* Desktop Sidebar (Hidden on mobile via CSS) */}
        {showSidebar && (
          <div className="oncampus-sidebar-wrapper">
            <DesktopSidebar />
          </div>
        )}

        {/* Content Viewport */}
        <main
          id="main-content"
          tabIndex={-1}
          style={{
            flex: 1,
            width: '100%',
            maxWidth: '1440px',
            margin: '0 auto',
            padding: '2rem 1.5rem 6rem 1.5rem', // Bottom padding accounts for mobile nav
            outline: 'none',
          }}
        >
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation Bar (Hidden on desktop via CSS) */}
      {showMobileNav && (
        <div className="oncampus-mobile-nav-wrapper">
          <MobileBottomNav unreadAlertsCount={unreadAlertsCount} />
        </div>
      )}
    </div>
  );
}
