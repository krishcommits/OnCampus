'use client';

import React from 'react';
import { useAuth } from '../../context/auth-context';
import { UserIcon } from '../ui/icons';

export function SettingsView() {
  const { user } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '800px' }}>
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem 0' }}>
          Admin Portal Settings & Security
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
          Overview of campus security controls, application roles, and administrator configurations.
        </p>
      </div>

      {/* Security Model Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: '#ecfdf5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
              Two-Role Application Model
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              Strictly enforced across API, Edge Middleware, and Frontend Guards
            </span>
          </div>
        </div>

        <div style={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.6 }}>
          <p style={{ margin: '0 0 0.75rem 0' }}>
            OnCampus operates under a strict two-role security architecture:
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <li>
              <strong style={{ color: '#0f172a' }}>STUDENT</strong>: Submit reports, track status, view public campus notices, and browse Lost & Found. Restricted to <code>/dashboard</code> and student API endpoints.
            </li>
            <li>
              <strong style={{ color: '#059669' }}>ADMIN</strong>: Full operational management including campus complaints triage, resolution workflows, notices broadcast, user role management, and analytics.
            </li>
          </ul>
        </div>

        <div
          style={{
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            padding: '1rem',
            border: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <div style={{ fontSize: '0.8rem', color: '#475569' }}>
            <span style={{ fontWeight: 600, color: '#1e293b' }}>CLI Admin Provisioning: </span>
            To promote an existing student or pre-provision a new administrator, execute:
            <pre
              style={{
                margin: '0.5rem 0 0 0',
                padding: '0.5rem 0.75rem',
                backgroundColor: '#0f172a',
                color: '#38bdf8',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontFamily: 'monospace',
                overflowX: 'auto',
              }}
            >
              pnpm --filter @oncampus/backend db:set-admin &lt;email&gt;
            </pre>
          </div>
        </div>
      </div>

      {/* Current Admin Account Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: '#eff6ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserIcon size={20} color="#2563eb" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
              Active Administrator Session
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              Details of your currently logged-in account
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Full Name</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a' }}>{user?.fullName || 'Administrator'}</span>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Email Address</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a' }}>{user?.email || 'admin@campus.edu'}</span>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Assigned Role</span>
            <span
              style={{
                display: 'inline-block',
                marginTop: '2px',
                fontSize: '0.75rem',
                fontWeight: 700,
                backgroundColor: '#ecfdf5',
                color: '#059669',
                padding: '0.15rem 0.5rem',
                borderRadius: '9999px',
              }}
            >
              {user?.role || 'ADMIN'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
