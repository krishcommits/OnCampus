'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { createClient } from '../../lib/supabase/client';
import { authApi } from '../../lib/api-client';

export function LandingPageContent() {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const hasCheckedSessionRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hash = window.location.hash || '';
    const search = window.location.search || '';

    // 1. If URL has hash tokens (e.g. #access_token=... from Supabase confirmation)
    if (hash && (hash.includes('access_token=') || hash.includes('error='))) {
      setIsRedirecting(true);
      window.location.replace(`/auth/confirm${search}${hash}`);
      return;
    }

    // 2. If URL has query tokens (e.g. ?code=... or ?token_hash=...)
    if (
      search &&
      (search.includes('code=') || search.includes('token_hash=') || search.includes('error='))
    ) {
      setIsRedirecting(true);
      window.location.replace(`/auth/callback${search}${hash}`);
      return;
    }

    // 3. If authenticated user
    if (!isLoading && user) {
      setIsRedirecting(true);
      const target = user.role === 'ADMIN' ? '/admin' : '/dashboard';
      router.replace(target);
      return;
    }

    // 4. Fallback: If session exists in Supabase but user not yet provisioned in backend
    if (!isLoading && !user && !hasCheckedSessionRef.current) {
      hasCheckedSessionRef.current = true;
      (async () => {
        try {
          const supabase = createClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.access_token) {
            setIsRedirecting(true);
            try {
              const meRes = await authApi.getMe(session.access_token);
              if (meRes?.data?.user) {
                await refreshUser();
                const target = meRes.data.user.role === 'ADMIN' ? '/admin' : '/dashboard';
                router.replace(target);
                return;
              }
            } catch {
              const sbUser = session.user;
              const userEmail = sbUser.email?.toLowerCase().trim() || '';
              const isAmritaDomain =
                userEmail.endsWith('@am.students.amrita.edu') ||
                userEmail.endsWith('.amrita.edu') ||
                userEmail.endsWith('@amrita.edu');
              const isVerified =
                isAmritaDomain ||
                sbUser.user_metadata?.campus_verified === true ||
                (sbUser.app_metadata?.provider === 'email' &&
                  !!(sbUser.email_confirmed_at || (sbUser as unknown as { confirmed_at?: string }).confirmed_at));

              if (isVerified) {
                const meta = (sbUser.user_metadata || {}) as Record<string, string>;
                const synced = await authApi.syncStudent({
                  accessToken: session.access_token,
                  providerSubjectId: sbUser.id,
                  email: userEmail,
                  fullName: meta.full_name || meta.name || '',
                  institution: meta.institution,
                });
                await refreshUser();
                const target = synced?.data?.user?.role === 'ADMIN' ? '/admin' : '/dashboard';
                router.replace(target);
                return;
              }
            }
            setIsRedirecting(false);
          }
        } catch (err) {
          console.warn('Session check on landing page:', err);
          setIsRedirecting(false);
        }
      })();
    }
  }, [user, isLoading, router, refreshUser]);

  return (
    <>
      {isRedirecting && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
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
      )}

      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#ffffff',
          color: '#111827',
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          overflowX: 'hidden',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Background Soft Atmospheric Depth */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '65vw',
            height: '100vh',
            background:
              'radial-gradient(ellipse at 70% 30%, rgba(224, 238, 252, 0.55) 0%, rgba(240, 246, 254, 0.3) 45%, rgba(255, 255, 255, 0) 75%)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {/* Header */}
        <header
          style={{
            position: 'relative',
            zIndex: 30,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '1.75rem 2.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Brand Wordmark with green dot */}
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
                fontSize: '1.45rem',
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

          {/* Center Navigation */}
          <nav
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2.5rem',
            }}
            className="landing-desktop-nav"
          >
            <a
              href="#features"
              style={{
                color: '#374151',
                fontSize: '0.9375rem',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              style={{
                color: '#374151',
                fontSize: '0.9375rem',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
            >
              How it works
            </a>
            <a
              href="#about"
              style={{
                color: '#374151',
                fontSize: '0.9375rem',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
            >
              About
            </a>
            <Link
              href="/contact"
              style={{
                color: '#374151',
                fontSize: '0.9375rem',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
            >
              Contact
            </Link>
          </nav>

          {/* Right Sign In Button */}
          <div>
            <Link
              href="/login"
              style={{
                backgroundColor: '#000000',
                color: '#ffffff',
                borderRadius: '9999px',
                padding: '0.625rem 1.625rem',
                fontSize: '0.9375rem',
                fontWeight: 500,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.15s ease, background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#1f2937';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#000000';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Sign in
            </Link>
          </div>
        </header>

        {/* Hero Container */}
        <main
          style={{
            position: 'relative',
            zIndex: 10,
            flex: 1,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '1.5rem 2.5rem 4rem 2.5rem',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1.15fr)',
            alignItems: 'center',
            gap: '2.5rem',
          }}
          className="landing-hero-grid"
        >
          {/* Left Side: Headline & CTAs */}
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              zIndex: 10,
            }}
          >
            {/* Main Headline */}
            <h1
              style={{
                fontSize: 'clamp(2.75rem, 5.2vw, 4.25rem)',
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: '-0.038em',
                color: '#000000',
                margin: '0 0 1.5rem 0',
              }}
            >
              Drop your
              <br />
              complaints.
              <br />
              See real change.
            </h1>

            {/* Supporting Copy */}
            <p
              style={{
                fontSize: '1.125rem',
                lineHeight: 1.55,
                color: '#4b5563',
                maxWidth: '430px',
                margin: '0 0 2rem 0',
                fontWeight: 400,
              }}
            >
              A simple and transparent way to report and track campus issues — because your voice
              matters.
            </p>

            {/* Primary CTA */}
            <Link
              href="/login?next=/reports/new"
              style={{
                backgroundColor: '#000000',
                color: '#ffffff',
                borderRadius: '9999px',
                padding: '0.9375rem 2rem',
                fontSize: '1rem',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.625rem',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.14)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                marginBottom: '2.5rem',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.14)';
              }}
            >
              <span>File a complaint</span>
              <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>&rarr;</span>
            </Link>

            {/* Three Benefit Items */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.8125rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  fontSize: '0.9375rem',
                  fontWeight: 500,
                  color: '#1f2937',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Private & secure reporting</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  fontSize: '0.9375rem',
                  fontWeight: 500,
                  color: '#1f2937',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Track complaint status</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  fontSize: '0.9375rem',
                  fontWeight: 500,
                  color: '#1f2937',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Faster resolutions</span>
              </div>
            </div>
          </section>

          {/* Right Side: Hero Visual with Organic Cascading Composition */}
          <section
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '672px',
              height: '780px',
              marginTop: '-60px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 'auto',
            }}
            className="landing-visual-wrapper"
          >
            {/* Unified Visual Group that stays perfectly locked across all zoom levels and viewports */}
            <div
              className="landing-visual-group"
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: '100%',
                maxWidth: '672px',
                height: '100%',
                pointerEvents: 'none',
              }}
            >
              {/* Campus Improvement Journey (3D Isometric Visual in central empty area) */}
              <div
                className="landing-campus-journey"
                style={{
                  position: 'absolute',
                  top: '90px',
                  left: '-340px',
                  width: '518px',
                  maxWidth: 'none',
                  zIndex: 2,
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              >
                <Image
                  src="/landing/campus-journey.png"
                  alt="OnCampus improvement journey: Complaint filed, issue identified, maintenance, resolved, and a cleaner brighter campus"
                  width={1376}
                  height={768}
                  priority
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                />
              </div>

              {/* Green Spark Accent Lines above the Wi-Fi card */}
              <div
                className="landing-hand-spark"
                style={{
                  position: 'absolute',
                  top: '127px',
                  right: '392px',
                  zIndex: 22,
                  pointerEvents: 'none',
                }}
              >
                <svg
                  width="40"
                  height="40"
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

              {/* 1. Main Focal Asset: Hand holding Broken Wi-Fi Complaint Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '-79px',
                  right: '-60px',
                  width: '577px',
                  maxWidth: 'none',
                  zIndex: 20,
                  pointerEvents: 'none',
                  filter:
                    'drop-shadow(0 16px 28px rgba(15, 23, 42, 0.10)) drop-shadow(0 4px 8px rgba(15, 23, 42, 0.04))',
                }}
                className="landing-hand-wifi-element"
              >
                <Image
                  src="/landing/hand-wifi.png"
                  alt="Hand holding Broken Wi-Fi complaint notification"
                  width={1024}
                  height={643}
                  priority
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                />
              </div>

              {/* 2. Street Light Complaint Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '248px',
                  right: '92px',
                  width: '370px',
                  maxWidth: '75vw',
                  zIndex: 16,
                  opacity: 0.95,
                  transform: 'rotate(-2deg)',
                  pointerEvents: 'none',
                  filter:
                    'drop-shadow(0 16px 30px rgba(15, 23, 42, 0.12)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.06))',
                }}
                className="landing-card-streetlight"
              >
                <div className="landing-card-float-1">
                  <Image
                    src="/landing/streetlight.png"
                    alt="Street light not working complaint card"
                    width={1024}
                    height={426}
                    priority
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                    }}
                  />
                </div>
              </div>

              {/* 3. Overflowing Dustbin Complaint Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '364px',
                  right: '78px',
                  width: '344px',
                  maxWidth: '75vw',
                  zIndex: 12,
                  opacity: 0.90,
                  transform: 'rotate(2deg)',
                  pointerEvents: 'none',
                  filter:
                    'drop-shadow(0 16px 30px rgba(15, 23, 42, 0.12)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.06))',
                }}
                className="landing-card-dustbin"
              >
                <div className="landing-card-float-2">
                  <Image
                    src="/landing/dustbin.png"
                    alt="Overflowing dustbin complaint card"
                    width={1024}
                    height={425}
                    priority
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                    }}
                  />
                </div>
              </div>

              {/* 4. Water Shortage Complaint Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '476px',
                  right: '103px',
                  width: '332px',
                  maxWidth: '75vw',
                  zIndex: 8,
                  opacity: 0.82,
                  transform: 'rotate(-1deg)',
                  pointerEvents: 'none',
                  filter:
                    'drop-shadow(0 16px 30px rgba(15, 23, 42, 0.11)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.05))',
                }}
                className="landing-card-water"
              >
                <div className="landing-card-float-3">
                  <Image
                    src="/landing/water.png"
                    alt="Water shortage in hostel complaint card"
                    width={1024}
                    height={384}
                    priority
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                    }}
                  />
                </div>
              </div>

              {/* 5. Bus Timing Issues Complaint Card */}
              <div
                style={{
                  position: 'absolute',
                  top: '571px',
                  right: '55px',
                  width: '332px',
                  maxWidth: '72vw',
                  zIndex: 4,
                  opacity: 0.65,
                  transform: 'rotate(2deg)',
                  pointerEvents: 'none',
                  filter:
                    'drop-shadow(0 16px 30px rgba(15, 23, 42, 0.09)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.04))',
                }}
                className="landing-card-bus"
              >
                <div className="landing-card-float-4">
                  <Image
                    src="/landing/bus.png"
                    alt="Bus timing issues complaint card"
                    width={1024}
                    height={384}
                    priority
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                    }}
                  />
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Features Section */}
        <section
          id="features"
          style={{
            position: 'relative',
            zIndex: 10,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '5rem 2.5rem',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <div style={{ maxWidth: '640px', marginBottom: '3.5rem' }}>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#10b981',
                display: 'block',
                marginBottom: '0.75rem',
              }}
            >
              Features
            </span>
            <h2
              style={{
                fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#000000',
                lineHeight: 1.15,
                margin: '0 0 1rem 0',
              }}
            >
              Designed for swift, transparent resolution.
            </h2>
            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#4b5563',
                margin: 0,
              }}
            >
              Everything you need to voice concerns and verify that campus management takes real action.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2rem',
            }}
          >
            <div
              style={{
                backgroundColor: '#fafafa',
                borderRadius: '1.25rem',
                padding: '2rem',
                border: '1px solid #f3f4f6',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#000000', margin: '0 0 0.5rem 0' }}>
                Private Reporting
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                Report campus issues directly to the administration while keeping your information protected from other students.
              </p>
            </div>

            <div
              style={{
                backgroundColor: '#fafafa',
                borderRadius: '1.25rem',
                padding: '2rem',
                border: '1px solid #f3f4f6',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#000000', margin: '0 0 0.5rem 0' }}>
                Real-Time Tracking
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                Track ticket stages from intake to in-progress to resolved with timestamped, verified updates.
              </p>
            </div>

            <div
              style={{
                backgroundColor: '#fafafa',
                borderRadius: '1.25rem',
                padding: '2rem',
                border: '1px solid #f3f4f6',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#000000', margin: '0 0 0.5rem 0' }}>
                Direct Authority Routing
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                Complaints route straight to the designated facility teams and hostel wardens for accountable action.
              </p>
            </div>
          </div>
        </section>

        {/* How it Works Section */}
        <section
          id="how-it-works"
          style={{
            position: 'relative',
            zIndex: 10,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '5rem 2.5rem',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <div style={{ maxWidth: '640px', marginBottom: '3.5rem' }}>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#10b981',
                display: 'block',
                marginBottom: '0.75rem',
              }}
            >
              How it works
            </span>
            <h2
              style={{
                fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#000000',
                lineHeight: 1.15,
                margin: '0 0 1rem 0',
              }}
            >
              Three steps from complaint to fix.
            </h2>
            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#4b5563',
                margin: 0,
              }}
            >
              No paperwork or lost emails. A direct digital pipeline for campus accountability.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2rem',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <span
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#e5e7eb',
                  lineHeight: 1,
                }}
              >
                01
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#000000', margin: 0 }}>
                Snap & Describe
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                Select the category, add a description or photo, and submit in seconds from any device.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <span
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#e5e7eb',
                  lineHeight: 1,
                }}
              >
                02
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#000000', margin: 0 }}>
                Automated Routing
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                The system assigns your complaint directly to the responsible campus department or authority.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <span
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#e5e7eb',
                  lineHeight: 1,
                }}
              >
                03
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#000000', margin: 0 }}>
                Track to Resolution
              </h3>
              <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, color: '#6b7280', margin: 0 }}>
                Get notified when maintenance reviews, acts upon, and marks your issue resolved.
              </p>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section
          id="about"
          style={{
            position: 'relative',
            zIndex: 10,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '5rem 2.5rem',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <div style={{ maxWidth: '720px' }}>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#10b981',
                display: 'block',
                marginBottom: '0.75rem',
              }}
            >
              About OnCampus
            </span>
            <h2
              style={{
                fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#000000',
                lineHeight: 1.2,
                margin: '0 0 1.5rem 0',
              }}
            >
              Built for students, powered by transparency.
            </h2>
            <p
              style={{
                fontSize: '1.125rem',
                lineHeight: 1.7,
                color: '#4b5563',
                marginBottom: '1.5rem',
              }}
            >
              OnCampus bridges the communication gap between university residents and facility administrators. We believe that a clean, safe, and fully functioning campus is essential for every student's learning experience.
            </p>
            <p
              style={{
                fontSize: '1rem',
                lineHeight: 1.7,
                color: '#6b7280',
                margin: 0,
              }}
            >
              By making grievance reporting transparent and trackable, we empower students to voice issues effortlessly while providing staff with clear, actionable accountability.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer
          style={{
            position: 'relative',
            zIndex: 10,
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '2.5rem 2.5rem 3.5rem 2.5rem',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px' }}>
            <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#000000', letterSpacing: '-0.03em' }}>
              OnCampus
            </span>
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
              }}
            />
            <span style={{ fontSize: '0.875rem', color: '#9ca3af', marginLeft: '0.75rem' }}>
              &copy; {new Date().getFullYear()} OnCampus. All rights reserved.
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <a
              href="mailto:support.oncampus@gmail.com"
              style={{
                fontSize: '0.875rem',
                color: '#6b7280',
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#6b7280')}
            >
              support.oncampus@gmail.com
            </a>
          </div>
        </footer>

        {/* Responsive Breakpoint CSS */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
          html {
            scroll-behavior: smooth;
          }
          @keyframes floatCard1 {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-6px);
            }
          }
          @keyframes floatCard2 {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-5px);
            }
          }
          @keyframes floatCard3 {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-6px);
            }
          }
          @keyframes floatCard4 {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-5px);
            }
          }
          .landing-card-float-1 {
            animation: floatCard1 3.6s ease-in-out infinite;
            will-change: transform;
          }
          .landing-card-float-2 {
            animation: floatCard2 4.0s ease-in-out 0.4s infinite;
            will-change: transform;
          }
          .landing-card-float-3 {
            animation: floatCard3 3.7s ease-in-out 0.8s infinite;
            will-change: transform;
          }
          .landing-card-float-4 {
            animation: floatCard4 4.2s ease-in-out 0.2s infinite;
            will-change: transform;
          }
          @media (prefers-reduced-motion: reduce) {
            .landing-card-float-1,
            .landing-card-float-2,
            .landing-card-float-3,
            .landing-card-float-4 {
              animation: none !important;
              transform: none !important;
            }
          }
          @media (min-width: 1280px) {
            .landing-visual-group {
              right: calc((100vw - 1280px) / -2) !important;
            }
          }
          @media (min-width: 1360px) {
            .landing-campus-journey {
              left: -340px !important;
              width: 518px !important;
              top: 90px !important;
            }
          }
          @media (max-width: 1359px) and (min-width: 1200px) {
            .landing-campus-journey {
              left: -270px !important;
              width: 460px !important;
              top: 85px !important;
            }
          }
          @media (max-width: 1199px) {
            .landing-campus-journey,
            .landing-hand-wifi-element,
            .landing-hand-spark {
              display: none !important;
            }
          }
          @media (max-width: 900px) {
            .landing-desktop-nav {
              display: none !important;
            }
            .landing-hero-grid {
              grid-template-columns: 1fr !important;
              padding-top: 1rem !important;
              gap: 2.5rem !important;
            }
            .landing-visual-wrapper {
              display: none !important;
            }
          }
          @media (max-width: 480px) {
            .landing-hero-grid {
              padding: 1rem 1.25rem 3rem 1.25rem !important;
            }
          }
        `,
          }}
        />
      </div>
    </>
  );
}
