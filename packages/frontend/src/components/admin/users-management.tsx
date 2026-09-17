'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, AdminUserItem } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';

export function UsersManagement() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getUsers({
        search: search.trim() || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
      });
      setUsers(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleToggle = async (user: AdminUserItem) => {
    const nextRole = user.role === 'ADMIN' ? 'STUDENT' : 'ADMIN';
    const confirmMsg =
      nextRole === 'ADMIN'
        ? `Grant ADMIN privileges to ${user.fullName} (${user.email})?`
        : `Demote ${user.fullName} (${user.email}) from ADMIN to STUDENT?`;

    if (!window.confirm(confirmMsg)) return;

    setUpdatingUserId(user.id);
    try {
      await adminApi.updateUserRole(user.id, nextRole);
      await fetchUsers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update user role');
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Search & Filter Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          padding: '1.25rem 1.5rem',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '260px' }}>
          <input
            type="text"
            placeholder="Search by student name, email, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.85rem',
              width: '100%',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="ALL">All Application Roles</option>
            <option value="STUDENT">Student Only</option>
            <option value="ADMIN">Admin Only</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        }}
      >
        {isLoading ? (
          <div style={{ padding: '4rem 2rem' }}>
            <LoadingState message="Loading users..." />
          </div>
        ) : error ? (
          <div style={{ padding: '3rem 2rem' }}>
            <ErrorState title="Error Loading Users" message={error} retryLabel="Retry" onRetry={fetchUsers} />
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748b' }}>
            <p style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: '#1e293b' }}>No users found</p>
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Try adjusting your search criteria.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#fafbfc' }}>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>User</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Email</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Student ID / Dept</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Role</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Status</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Registered</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isAdmin = u.role === 'ADMIN';
                  return (
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: '1px solid #f8fafc',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#1e293b' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: isAdmin ? '#059669' : '#3b82f6',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                            }}
                          >
                            {u.fullName ? u.fullName.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <span>{u.fullName || 'User'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>
                        {u.email}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b' }}>
                        {u.studentIdNumber || '—'} {u.academicDepartment ? `(${u.academicDepartment})` : ''}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.65rem',
                            borderRadius: '9999px',
                            backgroundColor: isAdmin ? '#ecfdf5' : '#eff6ff',
                            color: isAdmin ? '#059669' : '#2563eb',
                            border: `1px solid ${isAdmin ? '#a7f3d0' : '#bfdbfe'}`,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.75rem',
                            color: u.isActive ? '#059669' : '#94a3b8',
                            fontWeight: 500,
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor: u.isActive ? '#10b981' : '#cbd5e1',
                            }}
                          />
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                        {new Date(u.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          disabled={updatingUserId === u.id}
                          onClick={() => handleRoleToggle(u)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            backgroundColor: '#ffffff',
                            color: isAdmin ? '#dc2626' : '#059669',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: updatingUserId === u.id ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = isAdmin ? '#fef2f2' : '#ecfdf5';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#ffffff';
                          }}
                        >
                          {updatingUserId === u.id
                            ? 'Updating...'
                            : isAdmin
                            ? 'Demote to Student'
                            : 'Promote to Admin'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
