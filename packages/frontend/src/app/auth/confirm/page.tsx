'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '../../../lib/supabase/client';
import { authApi } from '../../../lib/api-client';
import { type EmailOtpType } from '@supabase/supabase-js';

function ConfirmHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [statusMessage, setStatusMessage] = useState<string>('Verifying confirmation link...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<{ label: string; href: string }>({
    label: 'Go to Sign In',
    href: '/login',
  });
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    if (hasProcessedRef.current) return;
    hasProcessedRef.current = true;

    let isMounted = true;
    const supabase = createClient();

    const rawNext = searchParams.get('next') || '/dashboard';
    const safeNext =
      rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
        ? rawNext
        : '/dashboard';
    const linkingTicket = searchParams.get('linking_ticket');

    let queryError = searchParams.get('error') || searchParams.get('error_code');
    let queryDesc = searchParams.get('error_description');

    if (typeof window !== 'undefined' && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      if (!queryError) queryError = hashParams.get('error') || hashParams.get('error_code');
      if (!queryDesc) queryDesc = hashParams.get('error_description');
    }

    async function processConfirmation() {
      try {
        const code = searchParams.get('code');
        const token_hash = searchParams.get('token_hash');
        const type = searchParams.get('type') as EmailOtpType | null;
        const hasHashToken =
          typeof window !== 'undefined' && window.location.hash.includes('access_token');

        // 1. If linking ticket is present, check if already verified (e.g. earlier exchange / SafeLinks)
        if (linkingTicket) {
          try {
            const ticketCheck = await authApi.getLinkingTicketStatus(linkingTicket);
            if (ticketCheck?.data?.status === 'VERIFIED') {
              if (typeof document !== 'undefined') {
                document.cookie =
                  'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
              }
              if (isMounted) {
                setStatusMessage('Campus email verified! Entering dashboard...');
                if (typeof window !== 'undefined') {
                  window.location.replace(safeNext);
                } else {
                  router.replace(safeNext);
                }
              }
              return;
            }
          } catch {
            // Non-fatal, continue with standard verification
          }
        }

        // 2. If an explicit error was returned by Supabase (e.g. otp_expired / link already clicked)
        if (queryError) {
          if (linkingTicket) {
            // Secondary check in case ticket was marked verified just now
            try {
              const ticketCheck = await authApi.getLinkingTicketStatus(linkingTicket);
              if (ticketCheck?.data?.status === 'VERIFIED') {
                if (typeof document !== 'undefined') {
                  document.cookie =
                    'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
                }
                if (isMounted) {
                  setStatusMessage('Campus email verified! Entering dashboard...');
                  if (typeof window !== 'undefined') {
                    window.location.replace(safeNext);
                  } else {
                    router.replace(safeNext);
                  }
                }
                return;
              }
            } catch (secondaryErr) {
              console.warn('Secondary ticket check notice:', secondaryErr);
            }

            if (isMounted) {
              setErrorMessage(
                'This verification link has expired or has already been used. Please return to the verification page to send a new link.',
              );
              setErrorAction({
                label: 'Return to Verification Page',
                href: '/verify-student-email',
              });
            }
          } else {
            if (isMounted) {
              setErrorMessage(
                'This confirmation link has expired or has already been used. If your account was already confirmed, you can sign in directly.',
              );
              setErrorAction({
                label: 'Go to Sign In',
                href: '/login',
              });
            }
          }
          return;
        }

        // 3. Handle PKCE code exchange (?code=...)
        if (code) {
          setStatusMessage('Exchanging confirmation code...');
          try {
            const { error: codeError } = await supabase.auth.exchangeCodeForSession(code);
            if (codeError) {
              console.warn('exchangeCodeForSession notice:', codeError.message);
            }
          } catch (codeErr) {
            console.warn('exchangeCodeForSession catch:', codeErr);
          }
        }
        // 4. Handle token_hash + type (?token_hash=...&type=signup|email|magiclink)
        else if (token_hash && type) {
          setStatusMessage('Verifying security token...');
          try {
            const { error: otpError } = await supabase.auth.verifyOtp({ token_hash, type });
            if (otpError) {
              console.warn('verifyOtp notice:', otpError.message);
            }
          } catch (otpErr) {
            console.warn('verifyOtp catch:', otpErr);
          }
        }
        // 5. Handle hash fragment tokens (#access_token=...&refresh_token=...)
        else if (hasHashToken) {
          setStatusMessage('Extracting session tokens...');
          const hash = window.location.hash.substring(1);
          const params = new URLSearchParams(hash);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');

          if (accessToken && refreshToken) {
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (setSessionError) {
              console.warn('Manual setSession notice:', setSessionError.message);
            }
          }
        }

        // 6. Verify and wait for active session (allow brief delay for async cookie write)
        let verifiedSession = null;
        for (let attempt = 0; attempt < 5; attempt++) {
          const { data: sessData } = await supabase.auth.getSession();
          if (sessData?.session) {
            verifiedSession = sessData.session;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 250));
        }

        if (!verifiedSession) {
          // If no session established after attempts
          if (linkingTicket) {
            try {
              const ticketCheck = await authApi.getLinkingTicketStatus(linkingTicket);
              if (ticketCheck?.data?.status === 'VERIFIED') {
                if (typeof document !== 'undefined') {
                  document.cookie =
                    'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
                }
                if (isMounted) {
                  setStatusMessage('Campus email verified! Entering dashboard...');
                  router.replace(safeNext);
                }
                return;
              }
            } catch (ticketErr) {
              console.warn('Fallback ticket check notice:', ticketErr);
            }

            if (isMounted) {
              setErrorMessage(
                'This verification link has expired or has already been used. Please return to the verification page to send a new link.',
              );
              setErrorAction({
                label: 'Return to Verification Page',
                href: '/verify-student-email',
              });
            }
          } else {
            if (isMounted) {
              setErrorMessage(
                'Email confirmation link has been processed or already confirmed. Please sign in with your email and password.',
              );
              setErrorAction({
                label: 'Go to Sign In',
                href: '/login',
              });
            }
          }
          return;
        }

        // 7. Session is verified! Clear sensitive URL tokens from browser history
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', window.location.pathname);
        }

        // Set auth and verification cookies for server-side middleware and API requests
        if (typeof document !== 'undefined') {
          document.cookie =
            'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
        }

        // 8. Process linking or student profile sync
        if (linkingTicket) {
          setStatusMessage('Linking campus email to your account...');
          try {
            await authApi.verifyAndLinkTicket({
              ticketId: linkingTicket,
              accessToken: verifiedSession.access_token,
            });
          } catch (linkErr) {
            console.warn('verifyAndLinkTicket notice:', linkErr);
          }

          // Non-blocking metadata sync with timeout so Supabase locks never block redirect
          try {
            await Promise.race([
              supabase.auth.updateUser({
                data: {
                  campus_verified: true,
                  campus_email: verifiedSession.user.email,
                },
              }),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error('updateUser timeout')), 2000),
              ),
            ]);
          } catch (updateErr) {
            console.warn('Campus verified metadata update notice:', updateErr);
          }

          if (typeof document !== 'undefined') {
            document.cookie =
              'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
            document.cookie =
              'oncampus_user_role=STUDENT; path=/; max-age=31536000; SameSite=Lax';
          }

          if (isMounted) {
            setStatusMessage('Campus email verified! Entering dashboard...');
            const target = safeNext.startsWith('/admin') ? '/dashboard' : safeNext;
            if (typeof window !== 'undefined') {
              window.location.replace(target);
            } else {
              router.replace(target);
            }
          }
          return;
        }

        // Standard student sync & role resolution for email/password signup
        let resolvedRole: 'ADMIN' | 'STUDENT' | 'STAFF' = 'STUDENT';
        try {
          // 1. Authoritative check: verify if profile already exists in backend PostgreSQL
          const meRes = await authApi.getMe(verifiedSession.access_token);
          if (meRes?.data?.user?.role) {
            resolvedRole = meRes.data.user.role;
          }
        } catch {
          // 2. Profile not yet provisioned in backend: call canonical syncStudent
          try {
            const user = verifiedSession.user;
            const meta = (user.user_metadata || {}) as Record<string, string>;
            const syncRes = await authApi.syncStudent({
              accessToken: verifiedSession.access_token,
              providerSubjectId: user.id,
              email: user.email || '',
              fullName: meta.full_name || meta.name || '',
              institution: meta.institution,
            });
            if (syncRes?.data?.user?.role) {
              resolvedRole = syncRes.data.user.role;
            }
          } catch (syncErr) {
            console.warn('Student sync notice:', syncErr);
          }
        }

        if (typeof document !== 'undefined') {
          document.cookie = `oncampus_user_role=${resolvedRole}; path=/; max-age=31536000; SameSite=Lax`;
          document.cookie = 'oncampus_campus_verified=true; path=/; max-age=31536000; SameSite=Lax';
        }

        const targetDestination =
          resolvedRole === 'ADMIN'
            ? safeNext.startsWith('/admin') ? safeNext : '/admin'
            : safeNext.startsWith('/admin') ? '/dashboard' : safeNext;

        if (isMounted) {
          setStatusMessage('Confirmed! Entering dashboard...');
          if (typeof window !== 'undefined') {
            window.location.replace(targetDestination);
          } else {
            router.replace(targetDestination);
          }
        }
      } catch (err) {
        if (isMounted) {
          console.error('Confirmation error:', err);
          if (linkingTicket) {
            setErrorMessage(
              'This verification link has expired or has already been used. Please return to the verification page to send a new link.',
            );
            setErrorAction({
              label: 'Return to Verification Page',
              href: '/verify-student-email',
            });
          } else {
            setErrorMessage(
              'Confirmation link is invalid or has already been used. Please sign in with your email and password.',
            );
            setErrorAction({
              label: 'Go to Sign In',
              href: '/login',
            });
          }
        }
      }
    }

    processConfirmation();

    return () => {
      isMounted = false;
    };
  }, [router, searchParams]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ffffff',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        padding: '2rem',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.5rem',
          maxWidth: '440px',
          width: '100%',
        }}
      >
        {/* OnCampus Logo */}
        <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: '1px' }}>
          <span
            style={{
              fontSize: '2rem',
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
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              marginLeft: '2px',
            }}
          />
        </div>

        {errorMessage ? (
          <div
            style={{
              width: '100%',
              padding: '1.5rem',
              borderRadius: '1rem',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: '#fee2e2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#dc2626',
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <p style={{ fontSize: '0.9375rem', color: '#991b1b', margin: 0, lineHeight: 1.5 }}>
              {errorMessage}
            </p>
            <Link
              href={errorAction.href}
              style={{
                marginTop: '0.5rem',
                display: 'inline-block',
                width: '100%',
                padding: '0.75rem 1.5rem',
                backgroundColor: '#000000',
                color: '#ffffff',
                borderRadius: '9999px',
                fontWeight: 600,
                fontSize: '0.9375rem',
                textDecoration: 'none',
                textAlign: 'center',
              }}
            >
              {errorAction.label}
            </Link>
          </div>
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                border: '3px solid #e5e7eb',
                borderTopColor: '#10b981',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }}
            />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p style={{ fontSize: '1rem', color: '#4b5563', margin: 0, fontWeight: 500 }}>
              {statusMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff',
          }}
        >
          <p style={{ color: '#6b7280' }}>Loading confirmation...</p>
        </div>
      }
    >
      <ConfirmHandler />
    </Suspense>
  );
}
