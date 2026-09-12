'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { BrandLogo } from '../../components/brand/brand-logo';
import {
  ChevronLeftIcon,
  EyeIcon,
  EyeOffIcon,
  BuildingIcon,
  SparklesIcon,
} from '../../components/ui/icons';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await login({ email, password });
      router.push('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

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
          minHeight: '560px',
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
          {/* Left Form Panel */}
          <div
            style={{
              padding: '2.5rem 2.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.5rem',
            }}
          >
            {/* Top Back Nav */}
            <div>
              <Link
                href="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                }}
              >
                <ChevronLeftIcon size={16} />
                <span>Back</span>
              </Link>
            </div>

            {/* Header & Logo */}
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
                  Welcome back
                </h1>
                <p
                  style={{
                    margin: '0.25rem 0 0 0',
                    fontSize: '0.8125rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Sign in to continue to OnCampus
                </p>
              </div>
            </div>

            {/* Form */}
            <form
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

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
                >
                  Email address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: '100%',
                    height: '42px',
                    padding: '0 0.875rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-canvas)',
                    color: 'var(--text-primary)',
                    fontSize: '0.875rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
                >
                  Password
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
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

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8125rem',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: 'var(--brand-primary)', width: '15px', height: '15px' }}
                  />
                  <span>Remember me</span>
                </label>
                <Link
                  href="/forgot-password"
                  style={{ color: 'var(--brand-primary)', fontWeight: 600, textDecoration: 'none' }}
                >
                  Forgot password?
                </Link>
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
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div
              style={{ textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}
            >
              Don&apos;t have an account?{' '}
              <Link
                href="/register"
                style={{ color: 'var(--brand-primary)', fontWeight: 600, textDecoration: 'none' }}
              >
                Create account
              </Link>
            </div>
          </div>

          {/* Right Atmospheric Hero Panel (Hidden on small screens) */}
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
                Safer students.
                <br />
                Stronger communities.
                <br />A brighter tomorrow.
              </h2>
            </div>

            {/* Bottom Institution Footer */}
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
                  Rajarajeswari College of Engineering
                </span>
                <span style={{ fontSize: '0.6875rem', color: '#3b82f6' }}>
                  Bengaluru, Karnataka
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
