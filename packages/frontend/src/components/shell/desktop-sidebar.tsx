'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconButton } from '../ui/icon-button';

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  badgeCount?: number;
}

export interface DesktopSidebarProps {
  items?: NavItem[];
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/', icon: '🏠' },
  { label: 'My Reports', href: '/reports', icon: '📋' },
  { label: 'Report Issue', href: '/reports/new', icon: '➕' },
  { label: 'Alerts', href: '/alerts', icon: '🔔', badgeCount: 2 },
  { label: 'Design Showcase', href: '/showcase', icon: '✨' },
  { label: 'Profile', href: '/profile', icon: '👤' },
];

export function DesktopSidebar({
  items = DEFAULT_NAV_ITEMS,
  collapsed: initialCollapsed = false,
  onToggleCollapse,
}: DesktopSidebarProps) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const pathname = usePathname();

  const handleToggle = () => {
    setCollapsed(!collapsed);
    onToggleCollapse?.();
  };

  const width = collapsed ? '72px' : '240px';

  return (
    <aside
      className="oncampus-sidebar"
      style={{
        width,
        minWidth: width,
        height: 'calc(100vh - 64px)',
        position: 'sticky',
        top: '64px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: collapsed ? '1.5rem 0.5rem' : '1.5rem 1rem',
        borderRight: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface-card)',
        transition: 'width var(--transition-normal), padding var(--transition-normal)',
        zIndex: 30,
      }}
    >
      {/* Navigation Links */}
      <nav
        aria-label="Main Navigation"
        style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}
      >
        {items.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: collapsed ? '0.75rem 0' : '0.625rem 0.875rem',
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderRadius: 'var(--radius-md)',
                backgroundColor: isActive ? 'var(--brand-subtle)' : 'transparent',
                color: isActive ? 'var(--brand-primary)' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 500,
                textDecoration: 'none',
                fontSize: '0.9375rem',
                transition: 'all var(--transition-fast)',
                position: 'relative',
              }}
            >
              <span
                aria-hidden="true"
                style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center' }}
              >
                {item.icon}
              </span>
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && item.badgeCount && item.badgeCount > 0 && (
                <span
                  style={{
                    marginLeft: 'auto',
                    padding: '2px 6px',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--brand-primary)',
                    color: '#FFFFFF',
                  }}
                >
                  {item.badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse/Expand Toggle Footer */}
      <div
        style={{
          display: 'flex',
          justifyContent: collapsed ? 'center' : 'flex-end',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '0.75rem',
        }}
      >
        <IconButton
          variant="ghost"
          size="sm"
          onClick={handleToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span aria-hidden="true">{collapsed ? '▶' : '◀'}</span>
        </IconButton>
      </div>
    </aside>
  );
}
