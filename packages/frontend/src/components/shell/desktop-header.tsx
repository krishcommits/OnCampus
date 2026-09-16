'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SearchIcon, BellIcon, ChevronDownIcon, UserIcon, SettingsIcon, LogOutIcon } from '../ui/icons';
import { useAuth } from '../../context/auth-context';

export interface DesktopHeaderProps {
  unreadAlertsCount?: number;
}

export function DesktopHeader({ unreadAlertsCount = 1 }: DesktopHeaderProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    router.push('/login');
  };

  const getDisplayName = () => {
    if (!user?.fullName) return 'Krishnajith';
    if (user.fullName.includes('Krishnajith')) return 'Krishnajith';
    const parts = user.fullName.trim().split(' ');
    const mainPart = parts.find((p) => p.length > 2);
    return mainPart || parts[0];
  };

  const studentName = getDisplayName();
  const studentInitial = studentName.charAt(0).toUpperCase();
  const department = user?.studentProfile?.academicDepartment || 'CSE';
  const year = user?.studentProfile?.enrollmentYear ? String(user.studentProfile.enrollmentYear) : '2026';
  const studentSubtext = `${department} · ${year}`;

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingBottom: '1.25rem',
      }}
    >
      {/* Search Input Bar Capsule */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          maxWidth: '440px',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '16px',
            display: 'flex',
            alignItems: 'center',
            color: '#94a3b8',
            pointerEvents: 'none',
          }}
        >
          <SearchIcon size={16} color="#94a3b8" />
        </span>
        <input
          type="text"
          placeholder="Search for issues, locations or keywords..."
          style={{
            width: '100%',
            height: '42px',
            padding: '0 1rem 0 2.75rem',
            borderRadius: '9999px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.84rem',
            outline: 'none',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#10b981';
            e.currentTarget.style.backgroundColor = '#ffffff';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.backgroundColor = '#f8fafc';
          }}
        />
      </div>

      {/* Right Controls: Notifications & Student Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        {/* Notification Bell with Badge */}
        <Link
          href="/alerts"
          aria-label="Notifications"
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            color: '#334155',
            textDecoration: 'none',
            transition: 'background-color 0.15s ease',
          }}
        >
          <BellIcon size={20} color="#334155" />
          {unreadAlertsCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '7px',
                right: '7px',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#ef4444',
                boxShadow: '0 0 0 2px #ffffff',
              }}
            />
          )}
        </Link>

        {/* Student Profile Pill & Dropdown */}
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
            aria-label="User profile menu"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0.25rem 0.5rem',
              borderRadius: '9999px',
              transition: 'background-color 0.15s ease',
            }}
          >
            {/* Dark Circle Avatar */}
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.875rem',
                flexShrink: 0,
              }}
            >
              {studentInitial}
            </div>

            {/* Name & Academic Meta */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                textAlign: 'left',
                lineHeight: 1.25,
              }}
            >
              <span
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                {studentName}
              </span>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: '#64748b',
                  fontWeight: 500,
                }}
              >
                {studentSubtext}
              </span>
            </div>

            {/* Downward Chevron */}
            <ChevronDownIcon size={16} color="#64748b" />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div
              role="menu"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '200px',
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #f1f5f9',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
                padding: '0.5rem',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}
            >
              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '10px',
                  color: '#334155',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <UserIcon size={16} color="#64748b" />
                <span>My Profile</span>
              </Link>

              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '10px',
                  color: '#334155',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <SettingsIcon size={16} color="#64748b" />
                <span>Account Settings</span>
              </Link>

              <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '0.25rem 0' }} />

              <button
                role="menuitem"
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#ef4444',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#fef2f2';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <LogOutIcon size={16} color="#ef4444" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

