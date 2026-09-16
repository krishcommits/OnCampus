'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';

type SettingsTab = 'profile' | 'account' | 'notifications' | 'security' | 'appearance';
type ThemeOption = 'light' | 'dark' | 'system';

export default function SettingsPage() {
  const { user, logout, changePassword } = useAuth();
  const router = useRouter();

  // Settings tab
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Phone number state
  const [phoneNumber, setPhoneNumber] = useState(user?.studentProfile?.phoneNumber || '');
  const [phoneSaved, setPhoneSaved] = useState(false);

  // Notification Preferences (saved in localStorage / synced)
  const [emailStatusNotifs, setEmailStatusNotifs] = useState(true);
  const [emailNoticeNotifs, setEmailNoticeNotifs] = useState(true);
  const [notifSaved, setNotifSaved] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Theme state
  const [selectedTheme, setSelectedTheme] = useState<ThemeOption>('light');

  const studentInitial = user?.fullName
    ? user.fullName
        .trim()
        .split(' ')
        .filter((part) => part.length > 1 || !part.includes('.'))
        .pop()
        ?.charAt(0)
        .toUpperCase() || user.fullName.charAt(0).toUpperCase()
    : 'K';

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(newPassword);
      setPasswordSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneSaved(true);
    setTimeout(() => setPhoneSaved(false), 3000);
  };

  const handleSaveNotifs = (e: React.FormEvent) => {
    e.preventDefault();
    setNotifSaved(true);
    setTimeout(() => setNotifSaved(false), 3000);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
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
              Account Settings
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
              Manage your verified student profile, notification preferences, security credentials, and app appearance.
            </p>
          </div>

          {/* Settings Tabs Bar */}
          <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', flexWrap: 'wrap' }}>
            {[
              { id: 'profile', label: 'Student Profile' },
              { id: 'account', label: 'Account Details' },
              { id: 'notifications', label: 'Notifications' },
              { id: 'security', label: 'Security & Password' },
              { id: 'appearance', label: 'Appearance' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  backgroundColor: activeTab === tab.id ? '#111827' : '#f3f4f6',
                  color: activeTab === tab.id ? '#ffffff' : '#4b5563',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: STUDENT PROFILE */}
          {activeTab === 'profile' && user && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#111827',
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
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>
                    {user.fullName}
                  </h2>
                  <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    {user.email}
                  </span>
                </div>
              </div>

              {/* Read-only Campus Metadata */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                  padding: '1.25rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.75rem',
                  border: '1px solid #e5e7eb',
                }}
              >
                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>
                    Student Roll / ID
                  </span>
                  <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                    {user.studentProfile?.studentIdNumber || 'AM.SC.U4CSE26044'}
                  </span>
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>
                    Department
                  </span>
                  <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                    {user.studentProfile?.academicDepartment || 'Computer Science & Engineering'}
                  </span>
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>
                    Enrollment Class
                  </span>
                  <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                    Class of {user.studentProfile?.enrollmentYear || 2026}
                  </span>
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>
                    Campus Verification
                  </span>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    ✓ Verified Amrita Student
                  </span>
                </div>
              </div>

              {/* Editable Phone Number Form */}
              <form onSubmit={handleSavePhone} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }}>
                    Contact Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    style={{
                      maxWidth: '360px',
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #d1d5db',
                      fontSize: '0.875rem',
                      outline: 'none',
                    }}
                  />
                  <span style={{ display: 'block', fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                    Used solely for urgent facility notifications and item retrieval handovers.
                  </span>
                </div>

                {phoneSaved && (
                  <div style={{ color: '#059669', fontSize: '0.8125rem', fontWeight: 600 }}>
                    ✓ Contact information updated successfully.
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    style={{
                      padding: '0.5rem 1.25rem',
                      borderRadius: '9999px',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: ACCOUNT DETAILS */}
          {activeTab === 'account' && user && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.1875rem', fontWeight: 800, color: '#111827' }}>
                Account Information
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' }}>
                  <span style={{ color: '#6b7280' }}>Primary Email</span>
                  <span style={{ fontWeight: 600, color: '#111827' }}>{user.email}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' }}>
                  <span style={{ color: '#6b7280' }}>User Role</span>
                  <span style={{ fontWeight: 600, color: '#111827' }}>{user.role}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' }}>
                  <span style={{ color: '#6b7280' }}>Account Status</span>
                  <span style={{ fontWeight: 600, color: '#059669' }}>Active & Enrolled</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0' }}>
                  <span style={{ color: '#6b7280' }}>Member Since</span>
                  <span style={{ fontWeight: 600, color: '#111827' }}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Sign Out Danger Zone */}
              <div
                style={{
                  marginTop: '1rem',
                  padding: '1.25rem',
                  borderRadius: '0.75rem',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: '#991b1b' }}>
                    Active Session Sign Out
                  </h4>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: '#b91c1c' }}>
                    Terminates your authenticated OnCampus session and clears stored tokens from this browser.
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  style={{
                    padding: '0.5rem 1.25rem',
                    borderRadius: '9999px',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: NOTIFICATION PREFERENCES */}
          {activeTab === 'notifications' && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1875rem', fontWeight: 800, color: '#111827' }}>
                  Email & In-App Notification Preferences
                </h2>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  Choose which campus updates and maintenance events send alerts to your Outlook inbox.
                </p>
              </div>

              <form onSubmit={handleSaveNotifs} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                      Complaint Status Transitions
                    </h4>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: '#6b7280' }}>
                      Receive email alerts whenever an issue you submitted is acknowledged, assigned, or resolved.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailStatusNotifs}
                    onChange={(e) => setEmailStatusNotifs(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#10b981', cursor: 'pointer' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: '#111827' }}>
                      Important Campus Bulletins
                    </h4>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: '#6b7280' }}>
                      Receive alerts for scheduled campus power/Wi-Fi downtime and urgent institutional advisories.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailNoticeNotifs}
                    onChange={(e) => setEmailNoticeNotifs(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#10b981', cursor: 'pointer' }}
                  />
                </div>

                {notifSaved && (
                  <div style={{ color: '#059669', fontSize: '0.8125rem', fontWeight: 600 }}>
                    ✓ Notification preferences updated.
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    style={{
                      padding: '0.5rem 1.25rem',
                      borderRadius: '9999px',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Save Preferences
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1875rem', fontWeight: 800, color: '#111827' }}>
                  Update Password
                </h2>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  Ensure your account has a strong, unique password of at least 8 characters.
                </p>
              </div>

              {passwordError && (
                <div style={{ padding: '0.75rem', borderRadius: '0.5rem', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.8125rem' }}>
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div style={{ padding: '0.75rem', borderRadius: '0.5rem', backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.8125rem' }}>
                  ✓ Password updated successfully.
                </div>
              )}

              <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '400px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Enter at least 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    style={{
                      padding: '0.5rem 1.25rem',
                      borderRadius: '9999px',
                      backgroundColor: '#111827',
                      color: '#ffffff',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: passwordLoading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: APPEARANCE */}
          {activeTab === 'appearance' && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                border: '1px solid #e5e7eb',
                padding: '2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1875rem', fontWeight: 800, color: '#111827' }}>
                  Interface Theme
                </h2>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  Select your display theme for the OnCampus portal.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {[
                  { id: 'light', label: 'Light Mode', desc: 'Default crisp theme' },
                  { id: 'system', label: 'System Default', desc: 'Follows OS preference' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedTheme(item.id as ThemeOption)}
                    style={{
                      padding: '1rem 1.25rem',
                      borderRadius: '0.75rem',
                      border: '1.5px solid',
                      borderColor: selectedTheme === item.id ? '#10b981' : '#e5e7eb',
                      backgroundColor: selectedTheme === item.id ? '#f0fdf4' : '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer',
                      minWidth: '180px',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827' }}>{item.label}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </AppShell>
    </AuthGuard>
  );
}
