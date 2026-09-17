'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { locationsApi, lostFoundApi, LostFoundItem } from '../../lib/api-client';
import { formatRelativeTime } from '../../lib/utils';
import { BuildingIcon, PlusIcon } from '../../components/ui/icons';

const CAMPUS_SERVICES = [
  {
    name: 'ICT Network Operations & Wi-Fi Helpdesk',
    category: 'IT Support',
    location: 'Academic Block A, Ground Floor (Room 002)',
    contact: 'wifi-support@amrita.edu · Ext: 4101',
    hours: '08:30 AM – 06:00 PM (Mon – Sat)',
  },
  {
    name: 'Campus Facilities & Electrical Maintenance',
    category: 'Facilities',
    location: 'Main Building, Maintenance Wing',
    contact: 'facilities@amrita.edu · Ext: 4200',
    hours: '24/7 On-Call Support',
  },
  {
    name: 'Student Health & Wellness Centre',
    category: 'Health',
    location: 'Near Central Library & Sports Complex',
    contact: 'healthcenter@amrita.edu · Ext: 108 / 4150',
    hours: '24/7 Emergency & Medical Care',
  },
  {
    name: 'Campus Safety & Main Security Desk',
    category: 'Security',
    location: 'Main Campus Entrance Gate 1',
    contact: 'security@amrita.edu · Ext: 4999 / 4911',
    hours: '24/7 Campus Security Control Room',
  },
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'lostfound' ? 'lostfound' : searchParams.get('tab') === 'services' ? 'services' : 'locations';
  const initialActionNew = searchParams.get('action') === 'new';

  const [activeTab, setActiveTab] = useState<'locations' | 'services' | 'lostfound'>(initialTab);
  const [buildings, setBuildings] = useState<Array<{ id: string; name: string; code: string | null }>>([]);
  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>([]);
  const [lostFoundFilter, setLostFoundFilter] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');
  const [isLoadingLostFound, setIsLoadingLostFound] = useState(false);

  // Lost & Found Modal state
  const [showPostModal, setShowPostModal] = useState(initialActionNew);
  const [postType, setPostType] = useState<'LOST' | 'FOUND'>('LOST');
  const [postTitle, setPostTitle] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [postContact, setPostContact] = useState('');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  // Load campus locations
  useEffect(() => {
    async function loadCampusData() {
      try {
        const campRes = await locationsApi.getCampuses();
        if (campRes.data?.length > 0) {
          const bldRes = await locationsApi.getBuildings(campRes.data[0].id);
          setBuildings(bldRes.data || []);
        }
      } catch (err) {
        console.warn('Campus data fetch notice:', err);
      }
    }
    loadCampusData();
  }, []);

  // Load Lost & Found items
  const fetchLostFound = async () => {
    setIsLoadingLostFound(true);
    try {
      const typeParam = lostFoundFilter === 'ALL' ? undefined : lostFoundFilter;
      const res = await lostFoundApi.getItems(typeParam);
      setLostFoundItems(res.data || []);
    } catch (err) {
      console.warn('Lost & found fetch notice:', err);
    } finally {
      setIsLoadingLostFound(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'lostfound') {
      fetchLostFound();
    }
  }, [activeTab, lostFoundFilter]);

  const handleCreateLostFound = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError(null);

    if (!postTitle.trim() || !postDesc.trim() || !postLocation.trim()) {
      setPostError('Please fill in title, description, and location.');
      return;
    }

    setIsSubmittingPost(true);
    try {
      await lostFoundApi.createItem({
        itemType: postType,
        title: postTitle.trim(),
        description: postDesc.trim(),
        location: postLocation.trim(),
        contactInfo: postContact.trim() || undefined,
      });

      setShowPostModal(false);
      setPostTitle('');
      setPostDesc('');
      setPostLocation('');
      setPostContact('');
      await fetchLostFound();
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Failed to post item.');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const handleResolveLostFound = async (id: string) => {
    try {
      await lostFoundApi.resolveItem(id);
      await fetchLostFound();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to mark as claimed.');
    }
  };

  return (
    <AuthGuard>
      <AppShell cardCanvas={false}>
        <div
          style={{
            maxWidth: '1080px',
            margin: '1.5rem auto 3rem auto',
            width: '100%',
            padding: '0 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          {/* Header */}
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.02em' }}>
              Explore Campus
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
              Discover campus buildings, find key facility services, and browse the student Lost & Found registry.
            </p>
          </div>

          {/* Navigation Pill Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem' }}>
            <button
              onClick={() => setActiveTab('locations')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 600,
                border: 'none',
                backgroundColor: activeTab === 'locations' ? '#111827' : '#f3f4f6',
                color: activeTab === 'locations' ? '#ffffff' : '#4b5563',
                cursor: 'pointer',
              }}
            >
              Campus Buildings & Locations
            </button>
            <button
              onClick={() => setActiveTab('services')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 600,
                border: 'none',
                backgroundColor: activeTab === 'services' ? '#111827' : '#f3f4f6',
                color: activeTab === 'services' ? '#ffffff' : '#4b5563',
                cursor: 'pointer',
              }}
            >
              Support Services & Helplines
            </button>
            <button
              onClick={() => setActiveTab('lostfound')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 600,
                border: 'none',
                backgroundColor: activeTab === 'lostfound' ? '#111827' : '#f3f4f6',
                color: activeTab === 'lostfound' ? '#ffffff' : '#4b5563',
                cursor: 'pointer',
              }}
            >
              Lost & Found Items
            </button>
          </div>

          {/* TAB 1: LOCATIONS */}
          {activeTab === 'locations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                {buildings.map((bld) => (
                  <div
                    key={bld.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '1rem',
                      border: '1px solid #e5e7eb',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          backgroundColor: '#ecfdf5',
                          color: '#10b981',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <BuildingIcon size={20} />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                          {bld.name}
                        </h3>
                        <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          Code: {bld.code || 'BLD'} • Main Campus
                        </span>
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.5 }}>
                      Equipped with lecture halls, laboratory spaces, and high-speed Wi-Fi access points.
                    </p>

                    <div style={{ marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end' }}>
                      <Link href="/reports/new" style={{ textDecoration: 'none' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#10b981' }}>
                          Report issue here →
                        </span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: CAMPUS SERVICES */}
          {activeTab === 'services' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
              {CAMPUS_SERVICES.map((srv, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '1rem',
                    border: '1px solid #e5e7eb',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <span
                    style={{
                      alignSelf: 'flex-start',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px',
                      backgroundColor: '#eff6ff',
                      color: '#2563eb',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {srv.category}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
                    {srv.name}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8125rem', color: '#4b5563' }}>
                    <div>📍 <strong>Location:</strong> {srv.location}</div>
                    <div>📞 <strong>Contact:</strong> {srv.contact}</div>
                    <div>⏰ <strong>Hours:</strong> {srv.hours}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: LOST & FOUND */}
          {activeTab === 'lostfound' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Lost and Found Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.375rem' }}>
                  {(['ALL', 'LOST', 'FOUND'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setLostFoundFilter(filter)}
                      style={{
                        padding: '0.375rem 0.875rem',
                        borderRadius: '9999px',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        border: 'none',
                        backgroundColor: lostFoundFilter === filter ? '#111827' : '#f3f4f6',
                        color: lostFoundFilter === filter ? '#ffffff' : '#4b5563',
                        cursor: 'pointer',
                      }}
                    >
                      {filter === 'ALL' ? 'All Items' : filter === 'LOST' ? 'Lost Items' : 'Found Items'}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setShowPostModal(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '9999px',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <PlusIcon size={16} />
                  <span>Report Lost / Found</span>
                </button>
              </div>

              {/* Items List */}
              {isLoadingLostFound ? (
                <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Loading registry...</p>
              ) : lostFoundItems.length === 0 ? (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '1rem',
                    border: '1px solid #e5e7eb',
                    padding: '3rem 1rem',
                    textAlign: 'center',
                  }}
                >
                  <p style={{ margin: 0, fontWeight: 600, color: '#111827' }}>No items reported currently</p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                    Lost or found an item on campus? Click above to register it with our campus network.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
                  {lostFoundItems.map((item) => {
                    const isLost = item.itemType === 'LOST';
                    return (
                      <div
                        key={item.id}
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '1rem',
                          border: '1px solid #e5e7eb',
                          padding: '1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.75rem',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span
                            style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '9999px',
                              backgroundColor: isLost ? '#fef2f2' : '#ecfdf5',
                              color: isLost ? '#ef4444' : '#10b981',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                            }}
                          >
                            {isLost ? 'LOST ITEM' : 'FOUND ITEM'}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>

                        <div>
                          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
                            {item.title}
                          </h3>
                          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: '#6b7280' }}>
                            📍 {item.location}
                          </p>
                        </div>

                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563', lineHeight: 1.5 }}>
                          {item.description}
                        </p>

                        <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                            Posted by {item.reporterName}
                          </span>

                          {item.isOwn && (
                            <button
                              onClick={() => handleResolveLostFound(item.id)}
                              style={{
                                padding: '0.25rem 0.625rem',
                                borderRadius: '9999px',
                                backgroundColor: '#f3f4f6',
                                color: '#111827',
                                border: '1px solid #d1d5db',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Mark Claimed
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Modal to Post Lost / Found Item */}
          {showPostModal && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(2px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 999,
                padding: '1rem',
              }}
              onClick={() => setShowPostModal(false)}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '1.25rem',
                  maxWidth: '500px',
                  width: '100%',
                  padding: '2rem',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>
                    Post to Lost & Found
                  </h2>
                  <button
                    onClick={() => setShowPostModal(false)}
                    style={{ border: 'none', backgroundColor: '#f3f4f6', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>

                {postError && (
                  <div style={{ padding: '0.75rem', borderRadius: '0.5rem', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.8125rem' }}>
                    {postError}
                  </div>
                )}

                <form onSubmit={handleCreateLostFound} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                      Report Type
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setPostType('LOST')}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '0.5rem',
                          border: '1px solid',
                          borderColor: postType === 'LOST' ? '#ef4444' : '#d1d5db',
                          backgroundColor: postType === 'LOST' ? '#fef2f2' : '#ffffff',
                          color: postType === 'LOST' ? '#ef4444' : '#4b5563',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                        }}
                      >
                        I Lost an Item
                      </button>
                      <button
                        type="button"
                        onClick={() => setPostType('FOUND')}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '0.5rem',
                          border: '1px solid',
                          borderColor: postType === 'FOUND' ? '#10b981' : '#d1d5db',
                          backgroundColor: postType === 'FOUND' ? '#ecfdf5' : '#ffffff',
                          color: postType === 'FOUND' ? '#10b981' : '#4b5563',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                        }}
                      >
                        I Found an Item
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                      Item Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Blue water bottle, Casio calculator, Notebook"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.875rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                      Location Seen / Found *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Block A 2nd Floor, Central Library Reading Room"
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.875rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                      Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Provide color, brand, distinct marks or details..."
                      value={postDesc}
                      onChange={(e) => setPostDesc(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.875rem',
                        outline: 'none',
                        resize: 'vertical',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                      Contact / Handover Info (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Handed over to Security Gate 1, or email/phone"
                      value={postContact}
                      onChange={(e) => setPostContact(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.875rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setShowPostModal(false)}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '9999px',
                        border: '1px solid #d1d5db',
                        backgroundColor: '#ffffff',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingPost}
                      style={{
                        padding: '0.5rem 1.25rem',
                        borderRadius: '9999px',
                        backgroundColor: '#111827',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: isSubmittingPost ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isSubmittingPost ? 'Publishing...' : 'Publish Post'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>Loading campus exploration...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
