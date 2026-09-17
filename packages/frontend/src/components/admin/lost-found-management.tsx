'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, AdminLostFoundItem } from '../../lib/api-client';
import { LoadingState } from '../ui/loading-state';
import { ErrorState } from '../ui/error-state';

export function LostFoundManagement() {
  const [items, setItems] = useState<AdminLostFoundItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getLostFound({
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      setItems(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lost & found items');
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleToggleStatus = async (item: AdminLostFoundItem) => {
    setUpdatingId(item.id);
    try {
      await adminApi.resolveLostFound(item.id);
      await fetchItems();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update item');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Controls */}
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
            placeholder="Search lost or found items by title, notes, or location..."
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
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
            }}
          >
            <option value="ALL">All Types (Lost & Found)</option>
            <option value="LOST">Lost Only</option>
            <option value="FOUND">Found Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '0.825rem',
              backgroundColor: '#ffffff',
              color: '#334155',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open Only</option>
            <option value="CLAIMED">Claimed / Resolved</option>
          </select>
        </div>
      </div>

      {/* Items Table */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          overflow: 'hidden',
        }}
      >
        {isLoading ? (
          <div style={{ padding: '4rem 2rem' }}>
            <LoadingState message="Loading lost & found records..." />
          </div>
        ) : error ? (
          <div style={{ padding: '3rem 2rem' }}>
            <ErrorState title="Error Loading Items" message={error} retryLabel="Retry" onRetry={fetchItems} />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748b' }}>
            <p style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: '#1e293b' }}>
              No lost & found items found
            </p>
            <p style={{ fontSize: '0.85rem', margin: 0 }}>Try clearing filters or search criteria.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#fafbfc' }}>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Type</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Item</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Location</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Reporter</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Status</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b' }}>Date</th>
                  <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: '#64748b', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isLost = item.itemType === 'LOST';
                  const isClaimed = item.status === 'CLAIMED';
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid #f8fafc',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            backgroundColor: isLost ? '#fef2f2' : '#eff6ff',
                            color: isLost ? '#dc2626' : '#2563eb',
                            border: `1px solid ${isLost ? '#fecaca' : '#bfdbfe'}`,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {item.itemType}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#0f172a' }}>
                        <div>{item.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 400 }}>
                          {item.description}
                        </div>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#475569' }}>
                        {item.location}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                        <div>{item.reporterName}</div>
                        {item.reporterEmail && <div style={{ fontSize: '0.725rem', color: '#94a3b8' }}>{item.reporterEmail}</div>}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.65rem',
                            borderRadius: '9999px',
                            backgroundColor: isClaimed ? '#ecfdf5' : '#fffbeb',
                            color: isClaimed ? '#059669' : '#d97706',
                            border: `1px solid ${isClaimed ? '#a7f3d0' : '#fde68a'}`,
                            fontSize: '0.75rem',
                            fontWeight: 600,
                          }}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: '#64748b', fontSize: '0.8rem' }}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          disabled={updatingId === item.id}
                          onClick={() => handleToggleStatus(item)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            backgroundColor: '#ffffff',
                            color: isClaimed ? '#64748b' : '#059669',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: updatingId === item.id ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {updatingId === item.id
                            ? 'Saving...'
                            : isClaimed
                            ? 'Reopen'
                            : 'Mark Claimed'}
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
