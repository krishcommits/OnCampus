'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabase/client';
import { authApi } from '../../lib/api-client';
import { safeAuthBack } from '../../lib/utils';

export default function VerifyStudentEmailPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [oauthUser, setOauthUser] = useState<{
    id: string;
    email: string;
    provider: string;
  } | null>(null);

  const [campusEmail, setCampusEmail] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  useEffect(() => {
    async function loadCurrentUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        // Not authenticated with any session, redirect to login
        router.replace('/login');
        return;
      }

      const email = session.user.email?.toLowerCase().trim() || '';
      const isAmritaDomain =
        email.endsWith('@am.students.amrita.edu') ||
        email.endsWith('.amrita.edu') ||
        email === 'amrita.edu';

      // If user already has an Amrita email or already verified, go to dashboard
      if (isAmritaDomain || session.user.user_metadata?.campus_verified) {
        router.replace('/dashboard');
        return;
      }

      // Check backend linking status
      try {
        const res = await authApi.checkOAuthStatus(session.access_token);
        if (res.data.linked) {
          if (res.data.user?.role === 'ADMIN') {
            if (typeof document !== 'undefined') {
              document.cookie = 'oncampus_user_role=ADMIN; path=/; max-age=31536000; SameSite=Lax';
              document.cookie = 'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
            }
            router.replace('/admin');
            return;
          }
          if (typeof document !== 'undefined') {
            document.cookie = 'oncampus_user_role=STUDENT; path=/; max-age=31536000; SameSite=Lax';
            document.cookie = 'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
          }
          router.replace('/dashboard');
          return;
        }
      } catch {
        // Proceed with verification prompt
      }

      const provider =
        (session.user.app_metadata?.provider as string) ||
        (session.user.identities?.[0]?.provider as string) ||
        'OAuth';

      setOauthUser({
        id: session.user.id,
        email: session.user.email || '',
        provider: provider.charAt(0).toUpperCase() + provider.slice(1),
      });
    }

    loadCurrentUser();
  }, [router, supabase]);

  // Handle countdown for resend cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Polling ticket status every 3 seconds while waiting for link confirmation in Outlook
  useEffect(() => {
    if (!ticketId || !emailSent) return;

    let isMounted = true;
    const pollInterval = setInterval(async () => {
      try {
        const res = await authApi.getLinkingTicketStatus(ticketId);
        if (!isMounted) return;

        if (res.data.status === 'VERIFIED') {
          clearInterval(pollInterval);
          if (typeof document !== 'undefined') {
            document.cookie = 'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
          }
          setSuccessMessage('Student email verified! Entering dashboard...');
          setTimeout(() => {
            router.replace('/dashboard');
          }, 800);
        } else if (res.data.status === 'EXPIRED') {
          clearInterval(pollInterval);
          setError('The verification link has expired. Please send a new verification link.');
          setEmailSent(false);
        }
      } catch {
        // Polling errors are non-fatal, will retry next interval
      }
    }, 3000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [ticketId, emailSent, router]);

  const handleSendVerification = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || !oauthUser) return;
    setError(null);
    setSuccessMessage(null);

    const trimmed = campusEmail.trim().toLowerCase();
    if (!trimmed) {
      setError('Please enter your Amrita student email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    const isAmrita =
      trimmed.endsWith('@am.students.amrita.edu') ||
      trimmed.endsWith('.amrita.edu') ||
      trimmed === 'amrita.edu';

    if (!isAmrita) {
      setError('Only @am.students.amrita.edu email addresses are permitted.');
      return;
    }

    setIsLoading(true);
    try {
      // 1. Create a secure linking ticket on the backend
      const ticketRes = await authApi.createLinkingTicket({
        campusEmail: trimmed,
        oauthProviderSubjectId: oauthUser.id,
        providerName: oauthUser.provider.toLowerCase(),
      });

      const newTicketId = ticketRes.data.ticketId;
      setTicketId(newTicketId);

      // 2. Dispatch Supabase Magic Link with linking ticket parameter
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const emailRedirectTo = `${origin}/auth/confirm?linking_ticket=${newTicketId}&next=/dashboard`;

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo,
          data: {
            campus_email: trimmed,
            linking_ticket: newTicketId,
            linked_oauth_id: oauthUser.id,
          },
        },
      });

      if (otpError) {
        throw otpError;
      }

      setEmailSent(true);
      setResendCooldown(60);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to send verification email. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Top Header */}
      <header
        style={{
          boxSizing: 'border-box',
          width: '100%',
          padding: '1.25rem clamp(1.5rem, 3vw, 2.5rem)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => safeAuthBack(router, '/')}
            aria-label="Go back"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#334155',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#e2e8f0';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#f1f5f9';
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: '1px' }}>
            <span
              style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#000000',
                letterSpacing: '-0.03em',
              }}
            >
              OnCampus
            </span>
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                marginLeft: '2px',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            fontSize: '0.875rem',
            fontWeight: 500,
            cursor: 'pointer',
            padding: '0.5rem',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#0f172a')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
        >
          Sign Out
        </button>
      </header>

      {/* Main Container */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.5rem',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
            padding: '2.5rem',
          }}
        >
          {/* Badge Icon */}
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#059669',
              marginBottom: '1.25rem',
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>

          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 800,
              color: '#0f172a',
              letterSpacing: '-0.025em',
              margin: '0 0 0.5rem 0',
            }}
          >
            Verify Campus Email
          </h1>

          <p
            style={{
              fontSize: '0.9375rem',
              color: '#64748b',
              margin: '0 0 1.5rem 0',
              lineHeight: 1.5,
            }}
          >
            OnCampus is restricted to verified Amrita students. Enter your official campus email to
            link your account.
          </p>

          {/* Current Connected Account Info */}
          {oauthUser && (
            <div
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#3b82f6',
                }}
              />
              <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
                Signed in via <strong>{oauthUser.provider}</strong> as{' '}
                <span style={{ color: '#0f172a', fontWeight: 600 }}>{oauthUser.email}</span>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              style={{
                padding: '0.875rem 1rem',
                borderRadius: '12px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                fontSize: '0.875rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem',
                lineHeight: 1.4,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0, marginTop: '2px' }}
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Success Banner */}
          {successMessage && (
            <div
              role="status"
              style={{
                padding: '0.875rem 1rem',
                borderRadius: '12px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#15803d',
                fontSize: '0.875rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem',
                lineHeight: 1.4,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0, marginTop: '2px' }}
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form Step: Input Campus Email */}
          {!emailSent ? (
            <form
              onSubmit={handleSendVerification}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label
                  htmlFor="campusEmail"
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#334155',
                    marginBottom: '0.5rem',
                  }}
                >
                  Amrita Student Email
                </label>
                <div
                  style={{
                    height: '50px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 1rem',
                    gap: '0.75rem',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <input
                    type="email"
                    id="campusEmail"
                    name="campusEmail"
                    placeholder="name@am.students.amrita.edu"
                    value={campusEmail}
                    onChange={(e) => setCampusEmail(e.target.value)}
                    disabled={isLoading}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      outline: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.9375rem',
                      color: '#0f172a',
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !campusEmail.trim()}
                style={{
                  height: '48px',
                  borderRadius: '9999px',
                  backgroundColor: isLoading || !campusEmail.trim() ? '#94a3b8' : '#000000',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  cursor: isLoading || !campusEmail.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isLoading && campusEmail.trim()) {
                    e.currentTarget.style.backgroundColor = '#1e293b';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isLoading && campusEmail.trim()) {
                    e.currentTarget.style.backgroundColor = '#000000';
                  }
                }}
              >
                {isLoading ? (
                  <>
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#ffffff',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }}
                    />
                    <span>Sending verification...</span>
                  </>
                ) : (
                  <span>Send Verification Link</span>
                )}
              </button>
            </form>
          ) : (
            /* Waiting State for Magic Link (No OTP inputs) */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
            >
              <div
                style={{
                  padding: '1.25rem',
                  borderRadius: '16px',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#dcfce7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#16a34a',
                      flexShrink: 0,
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.9375rem',
                        fontWeight: 700,
                        color: '#14532d',
                      }}
                    >
                      Verification Link Sent
                    </h3>
                    <p
                      style={{
                        margin: '2px 0 0 0',
                        fontSize: '0.8125rem',
                        color: '#166534',
                        wordBreak: 'break-all',
                      }}
                    >
                      to <strong>{campusEmail}</strong>
                    </p>
                  </div>
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: '0.875rem',
                    color: '#166534',
                    lineHeight: 1.5,
                  }}
                >
                  Please open your <strong>Outlook / Amrita student inbox</strong> and click the
                  sign-in link to complete verification.
                </p>
              </div>

              {/* Real-time waiting indicator */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: '#f8fafc',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: '#10b981',
                    animation: 'pulse 1.8s ease-in-out infinite',
                  }}
                />
                <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 500 }}>
                  Waiting for link confirmation in Outlook...
                </span>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <button
                  type="button"
                  onClick={() => handleSendVerification()}
                  disabled={isLoading || resendCooldown > 0}
                  style={{
                    height: '44px',
                    borderRadius: '9999px',
                    backgroundColor: resendCooldown > 0 || isLoading ? '#f1f5f9' : '#000000',
                    color: resendCooldown > 0 || isLoading ? '#94a3b8' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: resendCooldown > 0 || isLoading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {isLoading
                    ? 'Resending...'
                    : resendCooldown > 0
                      ? `Resend link in ${resendCooldown}s`
                      : 'Resend Verification Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmailSent(false);
                    setError(null);
                    setSuccessMessage(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: '0.25rem',
                  }}
                >
                  Entered the wrong email? Click here to change it
                </button>
              </div>
            </div>
          )}

          {/* Footer Note */}
          <div
            style={{
              marginTop: '1.75rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid #f1f5f9',
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '0.8125rem', color: '#94a3b8', margin: 0 }}>
              Need help? Contact{' '}
              <a
                href="mailto:support@amrita.edu"
                style={{ color: '#10b981', textDecoration: 'none', fontWeight: 500 }}
              >
                support@amrita.edu
              </a>
            </p>
          </div>
        </div>
      </main>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.85); }
        }
      `}</style>
    </div>
  );
}
