'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { AuthGuard } from '../../components/auth-guard';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <AuthGuard>
      <main
        style={{
          maxWidth: '700px',
          margin: '3rem auto',
          padding: '2rem',
          fontFamily: 'sans-serif',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #e5e7eb',
            paddingBottom: '1rem',
            marginBottom: '2rem',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.75rem', margin: 0 }}>OnCampus Session</h1>
            <p style={{ color: '#666', margin: '0.25rem 0 0 0' }}>Authenticated Account Context</p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              backgroundColor: '#dc2626',
              color: '#fff',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Sign Out
          </button>
        </header>

        {user && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '1.5rem',
              }}
            >
              <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>Identity Details</h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 2fr',
                  gap: '0.75rem',
                  fontSize: '0.95rem',
                }}
              >
                <span style={{ fontWeight: 600, color: '#475569' }}>User ID:</span>
                <code>{user.id}</code>

                <span style={{ fontWeight: 600, color: '#475569' }}>Full Name:</span>
                <span>{user.fullName}</span>

                <span style={{ fontWeight: 600, color: '#475569' }}>Email:</span>
                <span>{user.email}</span>

                <span style={{ fontWeight: 600, color: '#475569' }}>Role:</span>
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor:
                      user.role === 'ADMIN'
                        ? '#fef08a'
                        : user.role === 'STAFF'
                          ? '#bfdbfe'
                          : '#bbf7d0',
                    color: '#1e293b',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '4px',
                    fontWeight: 600,
                    width: 'fit-content',
                  }}
                >
                  {user.role}
                </span>

                <span style={{ fontWeight: 600, color: '#475569' }}>Account Status:</span>
                <span>{user.isActive ? '🟢 Active' : '🔴 Inactive'}</span>
              </div>
            </div>

            {user.studentProfile && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1.5rem',
                }}
              >
                <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>Student Profile</h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 2fr',
                    gap: '0.75rem',
                    fontSize: '0.95rem',
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#475569' }}>Student ID:</span>
                  <span>{user.studentProfile.studentIdNumber}</span>

                  <span style={{ fontWeight: 600, color: '#475569' }}>Department:</span>
                  <span>{user.studentProfile.academicDepartment || 'Not specified'}</span>

                  <span style={{ fontWeight: 600, color: '#475569' }}>Enrollment Year:</span>
                  <span>{user.studentProfile.enrollmentYear || 'N/A'}</span>
                </div>
              </div>
            )}

            {user.staffProfile && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1.5rem',
                }}
              >
                <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>Staff Profile</h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 2fr',
                    gap: '0.75rem',
                    fontSize: '0.95rem',
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#475569' }}>Employee ID:</span>
                  <span>{user.staffProfile.employeeIdNumber}</span>

                  <span style={{ fontWeight: 600, color: '#475569' }}>Title:</span>
                  <span>{user.staffProfile.title || 'Staff Member'}</span>

                  <span style={{ fontWeight: 600, color: '#475569' }}>Office Location:</span>
                  <span>{user.staffProfile.officeLocation || 'N/A'}</span>
                </div>
              </div>
            )}

            {user.departmentScopes.length > 0 && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1.5rem',
                }}
              >
                <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>Department Scopes</h2>
                <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                  {user.departmentScopes.map((scope) => (
                    <li key={scope.departmentId} style={{ marginBottom: '0.5rem' }}>
                      <strong>{scope.departmentName}</strong> ({scope.departmentCode})
                      <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                        Can Assign: {scope.canAssignReports ? 'Yes' : 'No'} | View Analytics:{' '}
                        {scope.canViewDepartmentAnalytics ? 'Yes' : 'No'} | Manage Staff:{' '}
                        {scope.canManageDepartmentStaff ? 'Yes' : 'No'}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
