'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  PlusIcon,
  ClipboardListIcon,
  BellIcon,
  CompassIcon,
  BarChartIcon,
  SettingsIcon,
  HelpCircleIcon,
} from '../ui/icons';

export interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const PRIMARY_NAV: NavItemConfig[] = [
  { label: 'Home', href: '/dashboard', icon: HomeIcon },
  { label: 'Report', href: '/reports/new', icon: PlusIcon },
  { label: 'My Complaints', href: '/reports', icon: ClipboardListIcon },
  { label: 'Notices', href: '/notices', icon: BellIcon },
  { label: 'Explore', href: '/explore', icon: CompassIcon },
  { label: 'Analytics', href: '/analytics', icon: BarChartIcon },
];

const SECONDARY_NAV: NavItemConfig[] = [
  { label: 'Settings', href: '/settings', icon: SettingsIcon },
  { label: 'Help', href: '/contact', icon: HelpCircleIcon },
];

export function DesktopSidebar() {
  const pathname = usePathname();

  const isNavActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/' || pathname === '/dashboard';
    }
    return pathname.startsWith(href);
  };

  return (
    <aside
      className="surface-sidebar"
      style={{
        width: '240px',
        minWidth: '240px',
        height: 'calc(100vh - 2.5rem)',
        position: 'sticky',
        top: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '1.5rem 1rem',
        backgroundColor: '#ffffff',
        borderRadius: '24px',
        border: '1px solid #f1f5f9',
        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.03)',
        zIndex: 30,
      }}
    >
      {/* Top Brand Logo */}
      <div>
        <div style={{ padding: '0.25rem 0.75rem 1.75rem 0.75rem' }}>
          <Link href="/dashboard" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '1.375rem',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#0f172a',
              }}
            >
              OnCampus<span style={{ color: '#10b981' }}>.</span>
            </span>
          </Link>
        </div>

        {/* Primary Navigation Links */}
        <nav
          aria-label="Main Navigation"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.375rem',
          }}
        >
          {PRIMARY_NAV.map((item) => {
            const isActive = isNavActive(item.href);
            const IconComponent = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.875rem',
                  padding: '0.6875rem 0.875rem',
                  borderRadius: '12px',
                  backgroundColor: isActive ? '#ecfdf5' : 'transparent',
                  color: isActive ? '#10b981' : '#64748b',
                  fontWeight: isActive ? 600 : 500,
                  textDecoration: 'none',
                  fontSize: '0.9375rem',
                  transition: 'all 0.15s ease',
                }}
              >
                <IconComponent
                  size={19}
                  color={isActive ? '#10b981' : '#64748b'}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings, Help & Brand Tagline */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        {/* Secondary Navigation */}
        <nav
          aria-label="Secondary Navigation"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.375rem',
          }}
        >
          {SECONDARY_NAV.map((item) => {
            const isActive = isNavActive(item.href);
            const IconComponent = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.875rem',
                  padding: '0.625rem 0.875rem',
                  borderRadius: '12px',
                  backgroundColor: isActive ? '#ecfdf5' : 'transparent',
                  color: isActive ? '#10b981' : '#64748b',
                  fontWeight: isActive ? 600 : 500,
                  textDecoration: 'none',
                  fontSize: '0.9375rem',
                  transition: 'all 0.15s ease',
                }}
              >
                <IconComponent
                  size={19}
                  color={isActive ? '#10b981' : '#64748b'}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Clean Campus Tagline with Leaf graphic */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.75rem 0.5rem 0.25rem 0.5rem',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <Image
              src="/dashboard/sidebar-leaf.png"
              alt="Leaf"
              fill
              sizes="32px"
              style={{ objectFit: 'contain' }}
            />
          </div>
          <span
            style={{
              fontSize: '0.8125rem',
              color: '#64748b',
              fontWeight: 500,
              lineHeight: 1.3,
            }}
          >
            A cleaner<br />campus, together.
          </span>
        </div>
      </div>
    </aside>
  );
}
