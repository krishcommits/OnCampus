'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const studentInitial = user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'K';

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div
          style={{
            maxWidth: '720px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            width: '100%',
          }}
        >
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <h1 className="text-page-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
                Student Profile
              </h1>
              <p
                className="text-body-secondary"
                style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)' }}
              >
                Account identity, enrollment data, and credentials
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/settings')}
              >
                Account Settings
              </Button>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Sign Out
              </Button>
            </div>
          </header>

          {user && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: '#172554',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '1.5rem',
                  }}
                >
                  {studentInitial}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {user.fullName}
                  </h2>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {user.email}
                  </span>
                  <div style={{ marginTop: '0.25rem' }}>
                    <Badge variant="SUBMITTED">{user.role}</Badge>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '1rem',
                }}
              >
                <div>
                  <span className="text-overline" style={{ color: 'var(--text-muted)' }}>
                    User ID
                  </span>
                  <p
                    className="text-code"
                    style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem' }}
                  >
                    {user.id}
                  </p>
                </div>

                {user.studentProfile?.studentIdNumber && (
                  <div>
                    <span className="text-overline" style={{ color: 'var(--text-muted)' }}>
                      Student ID Number
                    </span>
                    <p
                      style={{
                        margin: '0.25rem 0 0 0',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {user.studentProfile.studentIdNumber}
                    </p>
                  </div>
                )}

                {user.studentProfile?.academicDepartment && (
                  <div>
                    <span className="text-overline" style={{ color: 'var(--text-muted)' }}>
                      Department
                    </span>
                    <p
                      style={{
                        margin: '0.25rem 0 0 0',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {user.studentProfile.academicDepartment}
                    </p>
                  </div>
                )}

                {user.studentProfile?.enrollmentYear && (
                  <div>
                    <span className="text-overline" style={{ color: 'var(--text-muted)' }}>
                      Enrollment Year
                    </span>
                    <p
                      style={{
                        margin: '0.25rem 0 0 0',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {user.studentProfile.enrollmentYear}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
