'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from '../brand/brand-logo';
import { ThemeToggle } from './theme-toggle';
import {
  HomeIcon,
  ClipboardListIcon,
  PlusCircleIcon,
  BellIcon,
  UserIcon,
  LogOutIcon,
  ChevronRightIcon,
} from '../ui/icons';
import { useAuth } from '../../context/auth-context';

export interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  badgeCount?: number;
}

const NAV_ITEMS: NavItemConfig[] = [
  { label: 'Home', href: '/dashboard', icon: HomeIcon },
  { label: 'My Reports', href: '/reports', icon: ClipboardListIcon },
  { label: 'Report Issue', href: '/reports/new', icon: PlusCircleIcon },
  { label: 'Alerts', href: '/alerts', icon: BellIcon },
  { label: 'Profile', href: '/profile', icon: UserIcon },
];

export function DesktopSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const studentInitial = user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'K';
  const firstName = user?.fullName ? user.fullName.split(' ')[0] : 'Krishnajith';
  const departmentText = user?.studentProfile?.academicDepartment || 'CSE';
  const yearText = user?.studentProfile?.enrollmentYear
    ? `Year ${new Date().getFullYear() - user.studentProfile.enrollmentYear + 1}`
    : 'Year 3';
  const userSubtext = `${departmentText} • ${yearText}`;

  return (
    <aside
      className="surface-sidebar"
      style={{
        width: '260px',
        minWidth: '260px',
        height: 'calc(100vh - 2.5rem)',
        position: 'sticky',
        top: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '1.5rem 1rem',
        backgroundColor: 'var(--bg-surface-card)',
        borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-sidebar)',
        zIndex: 30,
      }}
    >
      {/* Top Brand Logo */}
      <div style={{ padding: '0.25rem 0.5rem 1.5rem 0.5rem' }}>
        <Link href="/dashboard" style={{ textDecoration: 'none' }}>
          <BrandLogo size="md" showText={true} showTagline={true} />
        </Link>
      </div>

      {/* Main Navigation Links */}
      <nav
        aria-label="Main Navigation"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.375rem',
          flex: 1,
          padding: '0.5rem 0',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href)) ||
            (item.href === '/dashboard' && (pathname === '/' || pathname === '/dashboard'));

          const IconComponent = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.6875rem 0.875rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: isActive ? 'var(--brand-primary)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 500,
                textDecoration: 'none',
                fontSize: '0.9375rem',
                transition: 'all var(--transition-fast)',
              }}
            >
              <IconComponent size={19} color={isActive ? '#ffffff' : 'var(--text-secondary)'} />
              <span>{item.label}</span>
              {item.badgeCount && item.badgeCount > 0 && (
                <span
                  style={{
                    marginLeft: 'auto',
                    padding: '2px 7px',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: isActive ? '#ffffff' : 'var(--brand-primary)',
                    color: isActive ? 'var(--brand-primary)' : '#ffffff',
                  }}
                >
                  {item.badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Utilities Section */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.375rem',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '1rem',
        }}
      >
        {/* Student Identity Pill */}
        <Link
          href="/profile"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            textDecoration: 'none',
            color: 'inherit',
            transition: 'background-color var(--transition-fast)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#172554',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.9375rem',
                flexShrink: 0,
              }}
            >
              {studentInitial}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {firstName}
              </span>
              <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                {userSubtext}
              </span>
            </div>
          </div>
          <ChevronRightIcon size={16} color="var(--text-muted)" />
        </Link>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Sign Out Button */}
        <button
          onClick={handleLogout}
          aria-label="Sign out"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            width: '100%',
            padding: '0.625rem 0.875rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '0.9375rem',
            fontWeight: 500,
            transition: 'all var(--transition-fast)',
            textAlign: 'left',
          }}
        >
          <LogOutIcon size={18} color="var(--text-secondary)" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
