'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandLogo } from '../../components/brand/brand-logo';
import {
  ChevronLeftIcon,
  EyeIcon,
  EyeOffIcon,
  BuildingIcon,
  SparklesIcon,
} from '../../components/ui/icons';
import { createClient } from '../../lib/supabase/client';
import { safeAuthBack } from '../../lib/utils';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLinkExpired, setIsLinkExpired] = useState(false);

  useEffect(() => {
    async function initRecoverySession() {
      // 1. Check for error parameters in URL (e.g. otp_expired)
      const errorParam = searchParams.get('error') || searchParams.get('error_code');
      const errorDesc = searchParams.get('error_description');
      if (errorParam || errorDesc) {
        setIsLinkExpired(true);
        setError('This password reset link is invalid or has expired. Please request a new link.');
        return;
      }

      const supabase = createClient();

      // 2. Check for PKCE code in query parameters
      const code = searchParams.get('code');
      if (code) {
        const { error: codeErr } = await supabase.auth.exchangeCodeForSession(code);
        if (codeErr) {
          setIsLinkExpired(true);
          setError('This password reset link is invalid or has expired. Please request a new link.');
          return;
        }
        return;
      }

      // 3. Check for recovery tokens in URL hash fragment (#access_token=...&type=recovery)
      if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (accessToken && refreshToken) {
          const { error: sessionErr } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (sessionErr) {
            setIsLinkExpired(true);
            setError('This password reset link is invalid or has expired. Please request a new link.');
            return;
          }

          // Clean sensitive tokens from history
          window.history.replaceState(null, '', window.location.pathname);
          return;
        }
      }
    }

    initRecoverySession();
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setMessage(null);

    if (!password) {
      setError('Please enter a new password.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (!confirmPassword) {
      setError('Please confirm your new password.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify and try again.');
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        throw updateError;
      }

      setMessage('Password successfully reset. Redirecting to sign in...');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset password.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        padding: '2.5rem 2.25rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '1.5rem',
      }}
    >
      <div>
        <button
          type="button"
          onClick={() => safeAuthBack(router, '/')}
          aria-label="Go back"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <ChevronLeftIcon size={16} />
          <span>Back</span>
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '0.5rem',
        }}
      >
        <BrandLogo size="md" showText={true} showTagline={true} />
        <div style={{ marginTop: '1rem' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            Set new password
          </h1>
          <p
            style={{
              margin: '0.25rem 0 0 0',
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)',
            }}
          >
            Enter your new account password below.
          </p>
        </div>
      </div>

      {isLinkExpired ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            role="alert"
            style={{
              padding: '0.875rem 1rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-danger-bg)',
              color: 'var(--color-danger-text)',
              fontSize: '0.875rem',
              fontWeight: 500,
              lineHeight: 1.4,
            }}
          >
            {error || 'This password reset link is invalid or has expired.'}
          </div>
          <Link
            href="/forgot-password"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-primary)',
              color: '#ffffff',
              fontSize: '0.9375rem',
              fontWeight: 700,
              textDecoration: 'none',
              textAlign: 'center',
            }}
          >
            Request New Reset Link
          </Link>
        </div>
      ) : (
        <form
          action="#"
          method="POST"
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          {error && (
            <div
              role="alert"
              style={{
                padding: '0.625rem 0.875rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--color-danger-bg)',
                color: 'var(--color-danger-text)',
                fontSize: '0.8125rem',
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          {message && (
            <div
              style={{
                padding: '0.625rem 0.875rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--color-success-text)',
                fontSize: '0.8125rem',
                fontWeight: 500,
              }}
            >
              {message}
            </div>
          )}

          {/* New Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label
              style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
            >
              New Password
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '0 2.5rem 0 0.875rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-canvas)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  padding: '4px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label
              style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
            >
              Confirm New Password
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '0 2.5rem 0 0.875rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-canvas)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'none',
                  border: 'none',
                  padding: '4px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showConfirmPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-primary)',
              color: '#ffffff',
              border: 'none',
              fontSize: '0.9375rem',
              fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1,
              boxShadow: 'var(--shadow-button)',
              marginTop: '0.5rem',
              transition: 'all var(--transition-fast)',
            }}
          >
            {isLoading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}

      <div style={{ textAlign: 'center', fontSize: '0.8125rem' }}>
        <Link
          href="/login"
          style={{ color: 'var(--brand-primary)', fontWeight: 600, textDecoration: 'none' }}
        >
          ← Back to sign in
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-surface-canvas)',
        backgroundImage: 'var(--bg-atmospheric)',
        padding: '1.5rem',
      }}
    >
      <div
        className="surface-glass-card"
        style={{
          width: '100%',
          maxWidth: '960px',
          minHeight: '520px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.15fr)',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-surface-card)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="grid md:grid-cols-[1.15fr_1fr] w-full">
          <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center' }}>Loading reset form...</div>}>
            <ResetPasswordForm />
          </Suspense>

          <div
            className="hidden md:flex"
            style={{
              backgroundColor: '#e4f0fc',
              backgroundImage: 'linear-gradient(135deg, #e3f0fc 0%, #cde4fa 100%)',
              borderLeft: '1px solid var(--border-subtle)',
              padding: '2.5rem 2rem',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: '-30px',
                top: '-30px',
                opacity: 0.15,
                color: 'var(--brand-primary)',
                pointerEvents: 'none',
              }}
            >
              <SparklesIcon size={220} />
            </div>

            <div style={{ zIndex: 1, marginTop: '4rem' }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  color: '#0f3b82',
                  lineHeight: 1.3,
                  letterSpacing: '-0.02em',
                }}
              >
                Secure access.
                <br />
                Restored account.
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', zIndex: 1 }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(255, 255, 255, 0.8)',
                  color: 'var(--brand-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BuildingIcon size={20} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f3b82' }}>
                  Amrita Vishwa Vidyapeetham
                </span>
                <span style={{ fontSize: '0.6875rem', color: '#3b82f6' }}>
                  Amritapuri, Kerala
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
