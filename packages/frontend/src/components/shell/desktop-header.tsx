'use client';

import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '../brand/brand-logo';
import { ThemeToggle } from './theme-toggle';
import { IconButton } from '../ui/icon-button';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';

export interface DesktopHeaderProps {
  userName?: string;
  userEmail?: string;
  userRole?: string;
  onReportClick?: () => void;
  unreadAlertsCount?: number;
}

export function DesktopHeader({
  userName = 'Campus User',
  userEmail,
  userRole,
  onReportClick,
  unreadAlertsCount = 0,
}: DesktopHeaderProps) {
  const notifLabel =
    unreadAlertsCount > 0 ? `Notifications (${unreadAlertsCount} unread)` : 'Notifications';

  return (
    <header
      className="glass-nav"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        width: '100%',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1.5rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
          <BrandLogo size="md" showText={true} />
        </Link>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Quick Report CTA */}
        <Link href="/showcase" style={{ textDecoration: 'none' }}>
          <Button
            variant="primary"
            size="sm"
            onClick={onReportClick}
            leftIcon={<span style={{ fontWeight: 'bold' }}>+</span>}
          >
            Report Issue
          </Button>
        </Link>

        {/* Notifications Icon Button */}
        <div style={{ position: 'relative' }}>
          <IconButton variant="ghost" size="sm" aria-label={notifLabel} title="Notifications">
            <span aria-hidden="true" style={{ fontSize: '1.125rem' }}>
              🔔
            </span>
          </IconButton>
          {unreadAlertsCount > 0 && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '6px',
                right: '6px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-danger)',
              }}
            />
          )}
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Profile Pill */}
        <div
          title={userEmail ? `${userName} (${userEmail})` : userName}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            padding: '4px 8px 4px 4px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-card)',
          }}
        >
          <Avatar name={userName} size="sm" status="online" />
          <div style={{ display: 'flex', flexDirection: 'column', paddingRight: '4px' }}>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                lineHeight: 1.2,
              }}
            >
              {userName}
            </span>
            {userRole && (
              <span
                style={{
                  fontSize: '0.6875rem',
                  color: 'var(--text-secondary)',
                  textTransform: 'capitalize',
                }}
              >
                {userRole}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
