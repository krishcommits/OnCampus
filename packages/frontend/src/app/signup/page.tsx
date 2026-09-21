'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { safeAuthBack } from '../../lib/utils';

export default function SignupPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, register, signInWithOAuth } = useAuth();

  const [fullName, setFullName] = useState('');
  const [institution, setInstitution] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const target = user.role === 'ADMIN' ? '/admin' : '/dashboard';
      router.replace(target);
    }
  }, [user, router]);

  const handleOAuth = async (provider: 'google' = 'google') => {
    if (isLoading) return;
    setError(null);
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initiate Google sign up.';
      setError(msg);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setSuccessMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedInstitution = institution.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const emailParts = trimmedEmail.toLowerCase().split('@');
    const domain = emailParts.length > 1 ? emailParts[1] : '';
    const isAmritaDomain =
      domain === 'am.students.amrita.edu' ||
      domain.endsWith('.amrita.edu') ||
      domain === 'amrita.edu';

    if (!isAmritaDomain) {
      setError('Please use your official campus email address (@am.students.amrita.edu).');
      return;
    }

    if (!password) {
      setError('Please create a password.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        institution: trimmedInstitution || undefined,
      });

      if (result?.requiresEmailConfirmation) {
        setError(null);
        setSuccessMessage(
          'Registration successful! Please check your campus email inbox to confirm your account before logging in.',
        );
        setIsLoading(false);
      } else {
        setError(null);
        router.push('/dashboard');
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Registration failed';
      const lower = rawMsg.toLowerCase();
      if (
        lower.includes('already registered') ||
        lower.includes('user already exists') ||
        lower.includes('already exists')
      ) {
        setError('An account with this email already exists. Please sign in.');
      } else if (
        lower.includes('database_url') ||
        lower.includes('database connection') ||
        lower.includes('postgres')
      ) {
        setError('Service temporarily unavailable. Please try again.');
      } else {
        setError(rawMsg);
      }
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    safeAuthBack(router, '/');
  };

  const hasAuthCookie =
    typeof document !== 'undefined' &&
    document.cookie.includes('oncampus_user_role=');

  if (user || (authLoading && hasAuthCookie)) {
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
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginBottom: '1.25rem' }}>
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>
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
        <div
          style={{
            width: '24px',
            height: '24px',
            border: '2.5px solid #e2e8f0',
            borderTopColor: '#0f172a',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
          }}
        />
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { to { transform: rotate(360deg); } }` }} />
      </div>
    );
  }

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
        className="auth-top-header"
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

        {/* Top-right: Already have an account? Sign in */}
        <div style={{ fontSize: '0.9375rem', color: '#64748b' }}>
          <span>Already have an account? </span>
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
        className="auth-layout-grid"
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
          className="auth-left-panel"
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
              Be the change
              <br />
              on your campus.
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
              Report. Track. Improve.
              <br />
              A cleaner, safer and better campus starts with you.
            </p>
          </div>

          {/* Left Side Mission Illustration (Matching Reference Screenshot) */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '440px',
              height: 'clamp(210px, 28vh, 270px)',
              margin: 'clamp(0.75rem, 1.8vh, 1.5rem) auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
            }}
          >
            {/* Badge 1: Top-Left "Better Facilities" */}
            <div
              style={{
                position: 'absolute',
                top: '15px',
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
                  <path d="M9 18h6" />
                  <path d="M10 22h4" />
                  <path d="M12 2a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#111827' }}>Better</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#4b5563' }}>Facilities</span>
              </div>
            </div>

            {/* Badge 2: Top-Right "Stronger Community" */}
            <div
              style={{
                position: 'absolute',
                top: '10px',
                right: '20px',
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

            {/* Central Floating Action Card (New Complaint) */}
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
              {/* Green Spark Accent Lines */}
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
                New Complaint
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

              {/* Action Circle Button (Green Plus) */}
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
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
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
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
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

        {/* RIGHT COLUMN: Signup Form */}
        <section
          style={{
            backgroundColor: '#ffffff',
            padding: 'clamp(4.5rem, 7vh, 6rem) clamp(1.5rem, 3vw, 3.5rem) clamp(1.5rem, 3vh, 2.5rem) clamp(1.5rem, 3vw, 3.5rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
          }}
          className="auth-right-panel"
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
            }}
          >
            <h2
              style={{
                fontSize: 'clamp(1.85rem, 3vw, 2.35rem)',
                fontWeight: 800,
                color: '#000000',
                letterSpacing: '-0.035em',
                margin: '0 0 0.35rem 0',
                lineHeight: 1.2,
              }}
            >
              Create your account
            </h2>

            <p
              style={{
                fontSize: '0.9375rem',
                color: '#64748b',
                margin: '0 0 1.5rem 0',
                fontWeight: 400,
              }}
            >
              Join OnCampus and help make a better campus.
            </p>

            {/* Error Message Box */}
            {error && (
              <div
                role="alert"
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#dc2626',
                  fontSize: '0.875rem',
                  marginBottom: '1.25rem',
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

            {/* Success Message Box */}
            {successMessage && (
              <div
                role="status"
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#16a34a',
                  fontSize: '0.875rem',
                  marginBottom: '1.25rem',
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
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>{successMessage}</span>
              </div>
            )}

            <form
              action="#"
              method="POST"
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
            >
              {/* Row 1: Full name and College / Institution */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                }}
                className="signup-dual-row"
              >
                {/* Full name */}
                <div
                  style={{
                    height: '50px',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 1rem',
                    gap: '0.625rem',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                  }}
                  className="auth-input-wrapper"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0 }}
                  >
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    placeholder="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      outline: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.875rem',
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

                {/* College / Institution */}
                <div
                  style={{
                    height: '50px',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 1rem',
                    gap: '0.625rem',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                  }}
                  className="auth-input-wrapper"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0 }}
                  >
                    <path d="M3 21h18M3 7v1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7H3l2-4h14l2 4M5 21V10.85M19 21V10.85M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4" />
                  </svg>
                  <input
                    type="text"
                    id="institution"
                    name="institution"
                    placeholder="College / Institution"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      outline: 'none',
                      backgroundColor: 'transparent',
                      fontSize: '0.875rem',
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
              </div>

              {/* Email Address */}
              <div
                style={{
                  height: '50px',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 1rem',
                  gap: '0.75rem',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                }}
                className="auth-input-wrapper"
              >
                <svg
                  width="17"
                  height="17"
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
                  id="email"
                  name="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '0.875rem',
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

              {/* Password */}
              <div
                style={{
                  height: '50px',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 1rem',
                  gap: '0.75rem',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                }}
                className="auth-input-wrapper"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ flexShrink: 0 }}
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '0.875rem',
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
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {showPassword ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" y1="2" x2="22" y2="22" />
                    </svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Confirm Password */}
              <div
                style={{
                  height: '50px',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 1rem',
                  gap: '0.75rem',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                }}
                className="auth-input-wrapper"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ flexShrink: 0 }}
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '0.875rem',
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
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {showConfirmPassword ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" y1="2" x2="22" y2="22" />
                    </svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Checkbox: Terms of Service & Privacy Policy */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.625rem',
                  marginTop: '0.25rem',
                  marginBottom: '0.5rem',
                }}
              >
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '4px',
                    border: '1px solid #cbd5e1',
                    accentColor: '#10b981',
                    cursor: 'pointer',
                    marginTop: '2px',
                    flexShrink: 0,
                  }}
                />
                <label
                  htmlFor="agreeTerms"
                  style={{
                    fontSize: '0.8125rem',
                    color: '#4b5563',
                    lineHeight: 1.4,
                    cursor: 'pointer',
                  }}
                >
                  I agree to the{' '}
                  <span style={{ color: '#10b981', fontWeight: 600 }}>Terms of Service</span> and{' '}
                  <span style={{ color: '#10b981', fontWeight: 600 }}>Privacy Policy</span>.
                </label>
              </div>

              {/* Primary Create account Button */}
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  height: '50px',
                  borderRadius: '9999px',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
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
                  marginTop: '0.25rem',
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
                <span>{isLoading ? 'Creating account...' : 'Create account'}</span>
                <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>&rarr;</span>
              </button>

              {/* Horizontal Divider */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  margin: '1rem 0',
                }}
              >
                <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
                <span
                  style={{
                    padding: '0 1rem',
                    fontSize: '0.8125rem',
                    color: '#94a3b8',
                    textTransform: 'lowercase',
                  }}
                >
                  or continue with
                </span>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
              </div>

              {/* Social Login Button */}
              <div>
                {/* Google */}
                <button
                  type="button"
                  onClick={() => handleOAuth('google')}
                  aria-label="Continue with Google"
                  style={{
                    width: '100%',
                    height: '48px',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.75rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e2e8f0';
                    e.currentTarget.style.backgroundColor = '#ffffff';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                  </svg>
                  <span
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 600,
                      color: '#1e293b',
                    }}
                  >
                    Continue with Google
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* Responsive Breakpoint CSS */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media (max-width: 960px) {
          .auth-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .auth-left-panel {
            display: none !important;
          }
          .auth-right-panel {
            padding: 5.5rem 1.5rem 2.5rem 1.5rem !important;
          }
          .auth-top-header {
            padding: 1.25rem 1.5rem !important;
          }
        }
        @media (max-width: 540px) {
          .signup-dual-row {
            grid-template-columns: 1fr !important;
          }
          .auth-right-panel {
            padding: 5rem 1.25rem 2rem 1.25rem !important;
          }
        }
      `,
        }}
      />
    </div>
  );
}
