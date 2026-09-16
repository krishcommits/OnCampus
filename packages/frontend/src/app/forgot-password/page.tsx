'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '../../lib/api-client';
import { createClient } from '../../lib/supabase/client';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('preview') === 'confirmation') {
        setSubmittedEmail(params.get('email') || 'student@college.edu');
        setIsSubmitted(true);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const redirectTo = `${origin}/reset-password`;

      await supabase.auth.resetPasswordForEmail(trimmedEmail, { redirectTo });

      // Trigger backend reset service best-effort
      try {
        await authApi.forgotPassword({ email: trimmedEmail });
      } catch {
        // Suppress
      }

      setSubmittedEmail(trimmedEmail);
      setIsSubmitted(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset instructions. Please try again.';
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
        setError('Network error: Unable to reach server. Please check your connection.');
      } else {
        setSubmittedEmail(trimmedEmail);
        setIsSubmitted(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!submittedEmail || isResending) return;
    setIsResending(true);
    setResendSuccess(false);
    try {
      const supabase = createClient();
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const redirectTo = `${origin}/reset-password`;

      await supabase.auth.resetPasswordForEmail(submittedEmail, { redirectTo });

      try {
        await authApi.forgotPassword({ email: submittedEmail });
      } catch {
        // Suppress
      }

      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 4000);
    } catch {
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 4000);
    } finally {
      setIsResending(false);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/login');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Top Navigation Bar */}
      <header
        style={{
          boxSizing: 'border-box',
          width: '100%',
          padding: '1.25rem clamp(1.5rem, 3vw, 2.5rem)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 40,
        }}
        className="forgot-top-header"
      >
        {/* Top-left: Circular Back Button & OnCampus Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              backgroundColor: '#f3f4f6',
              border: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#1f2937',
              transition: 'background-color 0.15s ease, transform 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#e5e7eb';
              e.currentTarget.style.transform = 'translateX(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#f3f4f6';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <Link
            href="/"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: '1px',
            }}
          >
            <span
              style={{
                fontSize: '1.4rem',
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
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                marginLeft: '2px',
              }}
            />
          </Link>
        </div>

        {/* Top-right: Remember your password? Sign in */}
        <div style={{ fontSize: '0.9375rem', color: '#64748b' }}>
          <span className="forgot-header-hint">Remember your password? </span>
          <Link
            href="/login"
            style={{
              color: '#10b981',
              fontWeight: 600,
              textDecoration: 'none',
              marginLeft: '4px',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Main Two-Column Container */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          minHeight: '100vh',
          width: '100%',
        }}
        className="forgot-layout-grid"
      >
        {/* LEFT COLUMN: Calm Brand / Mission Visual Area */}
        <section
          style={{
            backgroundColor: '#f6fbf8',
            background:
              'radial-gradient(ellipse at 30% 65%, rgba(187, 247, 208, 0.45) 0%, rgba(220, 252, 231, 0.25) 40%, rgba(246, 251, 248, 0.9) 70%), linear-gradient(180deg, #fafdfb 0%, #f0fdf4 100%)',
            padding: 'clamp(4rem, 7vh, 5.5rem) clamp(1.5rem, 3vw, 3rem) clamp(1.5rem, 3vh, 2.5rem) clamp(2rem, 3.5vw, 3.5rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
          className="forgot-left-panel"
        >
          {/* Subtle Ambient Background Blob */}
          <div
            style={{
              position: 'absolute',
              bottom: '10%',
              left: '10%',
              width: '420px',
              height: '420px',
              borderRadius: '50%',
              background:
                'radial-gradient(circle, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0) 70%)',
              filter: 'blur(40px)',
              pointerEvents: 'none',
            }}
          />

          {/* Left Side Header Text */}
          <div style={{ maxWidth: '460px', zIndex: 10 }}>
            {/* Small Horizontal Accent Line */}
            <div
              style={{
                width: '32px',
                height: '2px',
                backgroundColor: '#cbd5e1',
                borderRadius: '2px',
                marginBottom: '1.5rem',
              }}
            />

            <h1
              style={{
                fontSize: 'clamp(2.25rem, 3.6vw, 3rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-0.035em',
                color: '#000000',
                margin: '0 0 1.25rem 0',
              }}
            >
              Forgot your password?
            </h1>

            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#64748b',
                margin: 0,
                fontWeight: 400,
              }}
            >
              No worries. Enter your email and we&apos;ll help you get back into your account.
            </p>
          </div>

          {/* Central Visual Composition */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '420px',
              margin: 'clamp(1rem, 2vh, 2rem) auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 'clamp(210px, 28vh, 270px)',
            }}
          >
            {/* Badge 1: Top-Left "Stronger Community" */}
            <div
              style={{
                position: 'absolute',
                top: '10px',
                left: '20px',
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                padding: '0.625rem 1rem',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
                border: '1px solid rgba(241, 245, 249, 0.8)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                zIndex: 20,
              }}
            >
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#111827' }}>Stronger</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#4b5563' }}>Community</span>
              </div>
            </div>

            {/* Central Floating Action Card */}
            <div
              style={{
                width: '240px',
                backgroundColor: '#ffffff',
                borderRadius: '1.5rem',
                padding: '1.625rem 1.5rem',
                boxShadow:
                  '0 25px 45px -10px rgba(16, 185, 129, 0.16), 0 12px 24px -5px rgba(0, 0, 0, 0.06)',
                border: '1px solid #f1f5f9',
                transform: 'rotate(-5deg)',
                position: 'relative',
                zIndex: 15,
              }}
            >
              {/* Green Spark Accent Lines directly above upper-right of Central Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '-24px',
                  right: '-16px',
                  zIndex: 25,
                  pointerEvents: 'none',
                }}
              >
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                >
                  <line x1="8" y1="20" x2="3" y2="22" />
                  <line x1="14" y1="12" x2="11" y2="5" />
                  <line x1="22" y1="10" x2="27" y2="5" />
                </svg>
              </div>

              <div
                style={{
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  color: '#000000',
                  marginBottom: '1rem',
                  letterSpacing: '-0.02em',
                }}
              >
                Active Status
              </div>

              {/* Status Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <div
                  style={{
                    width: '65%',
                    height: '8px',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '9999px',
                  }}
                />
                <div
                  style={{
                    width: '45%',
                    height: '8px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '9999px',
                  }}
                />
              </div>

              {/* Action Circle Button (Green Checkmark) */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '1.25rem',
                  right: '1.25rem',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 16px rgba(16, 185, 129, 0.35)',
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            </div>

            {/* Badge 3: Bottom-Left "Greener Campus" */}
            <div
              style={{
                position: 'absolute',
                bottom: '18px',
                left: '25px',
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                padding: '0.625rem 1rem',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
                border: '1px solid rgba(241, 245, 249, 0.8)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                zIndex: 20,
              }}
            >
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#111827' }}>Greener</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#4b5563' }}>Campus</span>
              </div>
            </div>

            {/* Badge 4: Bottom-Right "Real Impact" */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                right: '25px',
                backgroundColor: '#ffffff',
                borderRadius: '1rem',
                padding: '0.625rem 1rem',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
                border: '1px solid rgba(241, 245, 249, 0.8)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                zIndex: 20,
              }}
            >
              <div
                style={{
                  width: '24px',
                  height: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#111827' }}>Real</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#4b5563' }}>Impact</span>
              </div>
            </div>
          </div>

          {/* Left Side Bottom Label: YOUR VOICE MATTERS */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              zIndex: 10,
            }}
          >
            <div
              style={{
                width: '24px',
                height: '1.5px',
                backgroundColor: '#cbd5e1',
              }}
            />
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: '#94a3b8',
                textTransform: 'uppercase',
              }}
            >
              YOUR VOICE MATTERS
            </span>
          </div>
        </section>

        {/* RIGHT COLUMN: Reset Request Form / Confirmation Screen */}
        <section
          style={{
            backgroundColor: '#ffffff',
            padding: 'clamp(4.5rem, 8vh, 6.5rem) clamp(1.5rem, 3vw, 3.5rem) clamp(1.5rem, 3vh, 2.5rem) clamp(1.5rem, 3vw, 3.5rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          className="forgot-right-panel"
        >
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
            }}
          >
            {!isSubmitted ? (
              /* State 1: Reset Password Request Form */
              <>
                <h2
                  style={{
                    fontSize: 'clamp(2rem, 3.2vw, 2.5rem)',
                    fontWeight: 800,
                    color: '#000000',
                    letterSpacing: '-0.035em',
                    margin: '0 0 0.5rem 0',
                    lineHeight: 1.2,
                  }}
                >
                  Reset your password
                </h2>

                <p
                  style={{
                    fontSize: '1rem',
                    color: '#64748b',
                    margin: '0 0 2rem 0',
                    fontWeight: 400,
                    lineHeight: 1.5,
                  }}
                >
                  Enter the email associated with your account and we&apos;ll send you reset instructions.
                </p>

                {error && (
                  <div
                    role="alert"
                    style={{
                      padding: '0.875rem 1rem',
                      borderRadius: '0.75rem',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#dc2626',
                      fontSize: '0.875rem',
                      marginBottom: '1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.625rem',
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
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
                    <span>{error}</span>
                  </div>
                )}

                <form
                  action="#"
                  method="POST"
                  onSubmit={handleSubmit}
                  style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
                >
                  {/* Email Field */}
                  <div
                    style={{
                      height: '52px',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#f8fafc',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '0 1.125rem',
                      gap: '0.75rem',
                      transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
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
                      style={{ flexShrink: 0 }}
                    >
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    <input
                      type="email"
                      id="reset-email"
                      name="email"
                      placeholder="you@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.9375rem',
                        color: '#0f172a',
                        fontFamily: 'inherit',
                      }}
                      onFocus={(e) => {
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.style.borderColor = '#10b981';
                          parent.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
                          parent.style.backgroundColor = '#ffffff';
                        }
                      }}
                      onBlur={(e) => {
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.style.borderColor = '#e2e8f0';
                          parent.style.boxShadow = 'none';
                          parent.style.backgroundColor = '#f8fafc';
                        }
                      }}
                    />
                  </div>

                  {/* Primary CTA Button: Send reset link */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '9999px',
                      backgroundColor: '#000000',
                      color: '#ffffff',
                      fontSize: '1rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: isLoading ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.14)',
                      transition: 'background-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease',
                      opacity: isLoading ? 0.7 : 1,
                      marginTop: '0.5rem',
                    }}
                    onMouseEnter={(e) => {
                      if (!isLoading) {
                        e.currentTarget.style.backgroundColor = '#1f2937';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.2)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isLoading) {
                        e.currentTarget.style.backgroundColor = '#000000';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.14)';
                      }
                    }}
                  >
                    <span>{isLoading ? 'Sending reset link...' : 'Send reset link'}</span>
                    <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>&rarr;</span>
                  </button>
                </form>

                {/* Back to sign in link */}
                <div style={{ textAlign: 'center', marginTop: '1.75rem' }}>
                  <Link
                    href="/login"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      color: '#64748b',
                      textDecoration: 'none',
                      transition: 'color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#000000';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#64748b';
                    }}
                  >
                    <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>&larr;</span>
                    <span>Back to sign in</span>
                  </Link>
                </div>
              </>
            ) : (
              /* State 2: Clean Confirmation Screen */
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                {/* Mail Confirmation Icon */}
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #d1fae5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#10b981',
                    marginBottom: '1.5rem',
                  }}
                >
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </div>

                <h2
                  style={{
                    fontSize: 'clamp(1.875rem, 3vw, 2.25rem)',
                    fontWeight: 800,
                    color: '#000000',
                    letterSpacing: '-0.035em',
                    margin: '0 0 0.75rem 0',
                    lineHeight: 1.2,
                  }}
                >
                  Check your email
                </h2>

                <p
                  style={{
                    fontSize: '1rem',
                    color: '#64748b',
                    margin: '0 0 2rem 0',
                    lineHeight: 1.6,
                  }}
                >
                  We&apos;ve sent password reset instructions to{' '}
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{submittedEmail}</span>.
                </p>

                {resendSuccess && (
                  <div
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.75rem',
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      color: '#16a34a',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      marginBottom: '1.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Reset instructions resent successfully!</span>
                  </div>
                )}

                {/* Primary Action Button: Back to sign in */}
                <Link
                  href="/login"
                  style={{
                    width: '100%',
                    height: '52px',
                    borderRadius: '9999px',
                    backgroundColor: '#000000',
                    color: '#ffffff',
                    fontSize: '1rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.14)',
                    transition: 'background-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#1f2937';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#000000';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.14)';
                  }}
                >
                  <span>Back to sign in</span>
                </Link>

                {/* Resend Option */}
                <div style={{ marginTop: '1.75rem', fontSize: '0.9375rem', color: '#64748b' }}>
                  <span>Didn&apos;t receive the email? </span>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isResending}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#10b981',
                      fontWeight: 600,
                      cursor: isResending ? 'not-allowed' : 'pointer',
                      textDecoration: 'underline',
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                    }}
                  >
                    {isResending ? 'Resending...' : 'Click to resend'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Responsive Breakpoint CSS */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media (max-width: 960px) {
          .forgot-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .forgot-left-panel {
            display: none !important;
          }
          .forgot-right-panel {
            padding: 6rem 1.5rem 3rem 1.5rem !important;
          }
          .forgot-top-header {
            padding: 1.25rem 1.5rem !important;
          }
        }
        @media (max-width: 520px) {
          .forgot-header-hint {
            display: none !important;
          }
        }
        @media (max-width: 480px) {
          .forgot-right-panel {
            padding: 5.5rem 1.25rem 2.5rem 1.25rem !important;
          }
        }
      `,
        }}
      />
    </div>
  );
}
