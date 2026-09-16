'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AuthUser } from '@oncampus/shared';

interface DashboardHeroProps {
  user: AuthUser | null;
}

export function DashboardHero({ user }: DashboardHeroProps) {
  const getDisplayName = () => {
    if (!user?.fullName) return 'Krishnajith';
    if (user.fullName.includes('Krishnajith')) return 'Krishnajith';
    const parts = user.fullName.trim().split(' ');
    const mainPart = parts.find((p) => p.length > 2);
    return mainPart || parts[0];
  };

  const firstName = getDisplayName();

  // Time-of-day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: '#ffffff',
        borderRadius: '24px',
        border: '1px solid #f1f5f9',
        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        display: 'flex',
        minHeight: '340px',
      }}
    >
      {/* Left Content Column */}
      <div
        style={{
          flex: '1 1 50%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '2.5rem 2rem 2.5rem 2.5rem',
          zIndex: 10,
        }}
      >
        {/* Dynamic Personalized Greeting */}
        <span
          style={{
            fontSize: '1.0625rem',
            fontWeight: 500,
            color: '#64748b',
            marginBottom: '0.875rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
          }}
        >
          {getGreeting()}, {firstName} <span role="img" aria-label="wave">👋</span>
        </span>

        {/* Main Headline */}
        <h1
          style={{
            fontSize: 'clamp(2rem, 3.2vw, 2.75rem)',
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            color: '#0f172a',
            margin: '0 0 1rem 0',
          }}
        >
          Small reports.<br />
          A bigger tomorrow.
        </h1>

        {/* Subtitle */}
        <p
          style={{
            fontSize: '0.9375rem',
            color: '#64748b',
            lineHeight: 1.5,
            margin: '0 0 2rem 0',
            maxWidth: '380px',
          }}
        >
          Help us keep our campus clean, safe and student-friendly.
        </p>

        {/* Action Button */}
        <div>
          <Link
            href="/reports/new"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.625rem',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '0.8125rem 1.625rem',
              borderRadius: '9999px',
              fontSize: '0.9375rem',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)',
              transition: 'transform 0.15s ease, background-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#1e293b';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#0f172a';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>+</span>
            <span>Report an issue</span>
            <span style={{ fontSize: '1rem', marginLeft: '2px' }}>→</span>
          </Link>
        </div>
      </div>

      {/* Center/Background Campus Building Illustration */}
      <div className="hidden md:block hero-building">
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <Image
            src="/dashboard/campus-building.png"
            alt="Campus Building"
            fill
            sizes="(max-width: 1024px) 360px, 430px"
            style={{
              objectFit: 'contain',
              objectPosition: 'bottom right',
            }}
            priority
          />
        </div>
      </div>

      {/* Right Quote Card */}
      <div
        className="hidden lg:flex"
        style={{
          width: '260px',
          minWidth: '260px',
          margin: '1.25rem',
          marginLeft: 'auto',
          backgroundColor: '#f2f8f5',
          borderRadius: '20px',
          padding: '2rem 1.5rem',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 10,
        }}
      >
        <div>
          {/* Quote Glyph */}
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              fontSize: '3rem',
              lineHeight: 1,
              fontFamily: 'serif',
              color: '#334155',
              marginBottom: '0.75rem',
            }}
          >
            “
          </span>

          {/* Quote Text */}
          <p
            style={{
              fontSize: '0.9375rem',
              fontWeight: 500,
              color: '#1e293b',
              lineHeight: 1.55,
              margin: 0,
            }}
          >
            Change doesn’t happen by itself. It starts with you.
          </p>
        </div>

        {/* Footer Tagline with Divider */}
        <div>
          <div
            style={{
              width: '28px',
              height: '2px',
              backgroundColor: '#cbd5e1',
              marginBottom: '0.75rem',
            }}
          />
          <span
            style={{
              fontSize: '0.6875rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: '#64748b',
              textTransform: 'uppercase',
            }}
          >
            Report · Track · Improve
          </span>
        </div>
      </div>
    </div>
  );
}
