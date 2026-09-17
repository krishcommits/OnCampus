'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LostFoundItem, lostFoundApi } from '../../lib/api-client';
import { formatRelativeTime } from '../../lib/utils';
import { PlusIcon, CheckCircleIcon } from '../ui/icons';

interface DashboardLostFoundSectionProps {
  items: LostFoundItem[];
  isLoading?: boolean;
  onItemResolved?: (id: string) => void;
}

function sanitizeHandoverInfo(info?: string | null): string | null {
  if (!info) return null;
  return info.replace(/[\w.+-]+@(?:am\.students\.)?amrita\.edu/gi, '[Verified Student Contact on File]');
}

export function DashboardLostFoundSection({
  items,
  isLoading = false,
  onItemResolved,
}: DashboardLostFoundSectionProps) {
  const [selectedItem, setSelectedItem] = useState<LostFoundItem | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveSuccess, setResolveSuccess] = useState(false);

  // Take up to 4 most recent active posts for the dashboard
  const displayItems = items.slice(0, 4);

  const handleResolve = async (id: string) => {
    setIsResolving(true);
    try {
      await lostFoundApi.resolveItem(id);
      setResolveSuccess(true);
      setTimeout(() => {
        setResolveSuccess(false);
        setSelectedItem(null);
        if (onItemResolved) onItemResolved(id);
      }, 800);
    } catch (err) {
      console.error('Failed to resolve lost/found item:', err);
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <section aria-label="Campus Lost & Found" style={{ width: '100%' }}>
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '1.1875rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#0f172a',
              margin: 0,
            }}
          >
            Campus Lost &amp; Found
          </h2>
          <p
            style={{
              fontSize: '0.8125rem',
              color: '#64748b',
              margin: '0.125rem 0 0 0',
            }}
          >
            Recent items reported across campus buildings and grounds
          </p>
        </div>

        <Link
          href="/explore?tab=lostfound"
          style={{
            fontSize: '0.9375rem',
            fontWeight: 600,
            color: '#10b981',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            transition: 'color 0.15s ease',
          }}
        >
          View all →
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            border: '1px solid #e2e8f0',
            padding: '2rem 1.5rem',
            textAlign: 'center',
            color: '#64748b',
            fontSize: '0.875rem',
          }}
        >
          Loading campus lost &amp; found items...
        </div>
      ) : displayItems.length === 0 ? (
        /* Empty State */
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            border: '1px solid #e2e8f0',
            padding: '2.25rem 1.5rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: '#f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              fontSize: '1.25rem',
            }}
          >
            🔍
          </div>
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '0.9375rem',
                fontWeight: 700,
                color: '#1e293b',
              }}
            >
              No lost or found items right now.
            </h3>
            <p
              style={{
                margin: '0.25rem 0 0 0',
                fontSize: '0.8125rem',
                color: '#64748b',
              }}
            >
              Have you misplaced something or found an unattended item on campus?
            </p>
          </div>
          <Link
            href="/explore?tab=lostfound&action=new"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.375rem',
              padding: '0.45rem 1rem',
              borderRadius: '9999px',
              backgroundColor: '#10b981',
              color: '#ffffff',
              fontSize: '0.8125rem',
              fontWeight: 600,
              textDecoration: 'none',
              marginTop: '0.25rem',
              transition: 'background-color 0.15s ease',
            }}
          >
            <PlusIcon size={14} />
            <span>Post an item</span>
          </Link>
        </div>
      ) : (
        /* Items Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1rem',
          }}
        >
          {displayItems.map((item) => {
            const isLost = item.itemType === 'LOST';
            return (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '1rem',
                  border: '1px solid #e2e8f0',
                  padding: '1.125rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  outline: 'none',
                }}
              >
                {/* Header: Badge & Date */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '9999px',
                      backgroundColor: isLost ? '#fef2f2' : '#ecfdf5',
                      border: `1px solid ${isLost ? '#fecaca' : '#a7f3d0'}`,
                      color: isLost ? '#dc2626' : '#059669',
                      fontSize: '0.6875rem',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {isLost ? 'LOST' : 'FOUND'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>

                {/* Title & Location */}
                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '0.9375rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      lineHeight: 1.3,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      margin: '0.2rem 0 0 0',
                      fontSize: '0.8125rem',
                      color: '#64748b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    📍 {item.location}
                  </p>
                </div>

                {/* Short Description */}
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.8125rem',
                    color: '#475569',
                    lineHeight: 1.45,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.description}
                </p>

                {/* Footer / Reporter */}
                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    {item.isOwn ? 'Reported by You' : `By ${item.reporterName}`}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#10b981',
                    }}
                  >
                    Details →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Item Detail Modal */}
      {selectedItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => setSelectedItem(null)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '1.25rem',
              padding: '1.75rem',
              maxWidth: '480px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.125rem',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '9999px',
                    backgroundColor:
                      selectedItem.itemType === 'LOST' ? '#fef2f2' : '#ecfdf5',
                    border: `1px solid ${
                      selectedItem.itemType === 'LOST' ? '#fecaca' : '#a7f3d0'
                    }`,
                    color:
                      selectedItem.itemType === 'LOST' ? '#dc2626' : '#059669',
                    fontSize: '0.6875rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    marginBottom: '0.5rem',
                  }}
                >
                  {selectedItem.itemType === 'LOST'
                    ? 'LOST ITEM'
                    : 'FOUND ITEM'}
                </span>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.125rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    lineHeight: 1.3,
                  }}
                >
                  {selectedItem.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  lineHeight: 1,
                }}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            {/* Location & Time */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
                fontSize: '0.8125rem',
                color: '#64748b',
                backgroundColor: '#f8fafc',
                padding: '0.75rem 1rem',
                borderRadius: '0.75rem',
              }}
            >
              <div>
                📍 <strong>Location:</strong> {selectedItem.location}
              </div>
              <div>
                🕒 <strong>Reported:</strong>{' '}
                {formatRelativeTime(selectedItem.createdAt)}
              </div>
              <div>
                👤 <strong>Reporter:</strong>{' '}
                {selectedItem.isOwn
                  ? 'You'
                  : selectedItem.reporterName}
              </div>
            </div>

            {/* Description */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '0.375rem',
                }}
              >
                Description
              </label>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: '#334155',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {selectedItem.description}
              </p>
            </div>

            {/* Safe Contact / Claim Instructions */}
            {selectedItem.contactInfo && (
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#475569',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '0.375rem',
                  }}
                >
                  Claim / Handover Information
                </label>
                <div
                  style={{
                    fontSize: '0.8125rem',
                    color: '#1e293b',
                    backgroundColor: '#f1f5f9',
                    padding: '0.625rem 0.875rem',
                    borderRadius: '0.5rem',
                  }}
                >
                  {sanitizeHandoverInfo(selectedItem.contactInfo)}
                </div>
              </div>
            )}

            {resolveSuccess && (
              <div
                style={{
                  padding: '0.625rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#ecfdf5',
                  color: '#065f46',
                  fontSize: '0.8125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                }}
              >
                <CheckCircleIcon size={16} />
                <span>Marked as claimed / resolved!</span>
              </div>
            )}

            {/* Modal Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '0.75rem',
                marginTop: '0.5rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid #f1f5f9',
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>

              {selectedItem.isOwn && (
                <button
                  type="button"
                  disabled={isResolving}
                  onClick={() => handleResolve(selectedItem.id)}
                  style={{
                    padding: '0.5rem 1.125rem',
                    borderRadius: '9999px',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: isResolving ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isResolving ? 'Resolving...' : 'Mark Claimed'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
