'use client';

import React from 'react';
import {
  HomeIcon,
  ClipboardListIcon,
  UserIcon,
  BuildingIcon,
  BellIcon,
  SettingsIcon,
} from '../ui/icons';

export type AdminTab =
  | 'overview'
  | 'complaints'
  | 'users'
  | 'categories'
  | 'locations'
  | 'analytics'
  | 'notices'
  | 'lost-found'
  | 'settings';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  complaintsCount?: number;
  isOpen?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({
  activeTab,
  onSelectTab,
  complaintsCount = 0,
  isOpen = false,
  onClose,
}: AdminSidebarProps) {
  const navItems = [
    {
      id: 'overview' as AdminTab,
      label: 'Dashboard',
      icon: (color: string) => <HomeIcon size={20} color={color} />,
    },
    {
      id: 'complaints' as AdminTab,
      label: 'Complaints',
      badge: complaintsCount > 0 ? String(complaintsCount) : undefined,
      icon: (color: string) => <ClipboardListIcon size={20} color={color} />,
    },
    {
      id: 'users' as AdminTab,
      label: 'Users',
      icon: (color: string) => <UserIcon size={20} color={color} />,
    },
    {
      id: 'categories' as AdminTab,
      label: 'Categories',
      icon: (color: string) => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      id: 'locations' as AdminTab,
      label: 'Locations',
      icon: (color: string) => <BuildingIcon size={20} color={color} />,
    },
    {
      id: 'analytics' as AdminTab,
      label: 'Analytics',
      icon: (color: string) => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
    },
    {
      id: 'notices' as AdminTab,
      label: 'Notices',
      icon: (color: string) => <BellIcon size={20} color={color} />,
    },
    {
      id: 'lost-found' as AdminTab,
      label: 'Lost & Found',
      icon: (color: string) => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <path d="M11 8v6M8 11h6" />
        </svg>
      ),
    },
    {
      id: 'settings' as AdminTab,
      label: 'Settings',
      icon: (color: string) => <SettingsIcon size={20} color={color} />,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            zIndex: 40,
            backdropFilter: 'blur(2px)',
          }}
          className="admin-mobile-backdrop"
        />
      )}

      <aside
        style={{
          width: '240px',
          minWidth: '240px',
          height: '100vh',
          backgroundColor: '#ffffff',
          borderRight: '1px solid #f0f2f5',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '1.5rem 1rem',
          position: 'sticky',
          top: 0,
          zIndex: 45,
          boxSizing: 'border-box',
          transition: 'transform 0.25s ease-in-out',
        }}
        className={`admin-sidebar ${isOpen ? 'open' : ''}`}
      >
        {/* Top Logo */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0 0.5rem 2rem 0.5rem',
              cursor: 'pointer',
            }}
            onClick={() => {
              onSelectTab('overview');
              if (onClose) onClose();
            }}
          >
            <span
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
              }}
            >
              OnCampus
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  display: 'inline-block',
                  marginLeft: '2px',
                }}
              />
            </span>
          </div>

          {/* Navigation Items */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const iconColor = isActive ? '#059669' : '#6b7280';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    if (onClose) onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '0.625rem 0.875rem',
                    borderRadius: '0.625rem',
                    backgroundColor: isActive ? '#ecfdf5' : 'transparent',
                    color: isActive ? '#059669' : '#4b5563',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 500,
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = '#f9fafb';
                      e.currentTarget.style.color = '#111827';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = '#4b5563';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {item.icon(iconColor)}
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.125rem 0.5rem',
                        borderRadius: '9999px',
                        backgroundColor: isActive ? '#d1fae5' : '#f3f4f6',
                        color: isActive ? '#059669' : '#6b7280',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Banner */}
        <div
          style={{
            padding: '1rem 0.5rem 0.25rem 0.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          {/* Leaf artwork */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '0.75rem',
              color: '#6b7280',
              fontWeight: 500,
              lineHeight: 1.35,
            }}
          >
            Cleaner campuses.
            <br />
            Brighter tomorrows.
          </p>
          <div
            style={{
              height: '1px',
              backgroundColor: '#e5e7eb',
              width: '40px',
              margin: '0.25rem 0',
            }}
          />
          <span
            style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: '#9ca3af',
              textTransform: 'uppercase',
            }}
          >
            ADMIN PORTAL
          </span>
        </div>
      </aside>
    </>
  );
}
