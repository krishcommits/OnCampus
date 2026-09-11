'use client';

import React from 'react';
import Link from 'next/link';
import { AppShell } from '../components/shell/app-shell';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { GlassSurface } from '../components/ui/glass-surface';
import { Badge } from '../components/ui/badge';

export default function HomePage() {
  return (
    <AppShell>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '3.5rem',
          maxWidth: '1100px',
          margin: '0 auto',
        }}
      >
        {/* Hero Section */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '4rem 1rem 2rem 1rem',
            gap: '1.25rem',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Badge variant="STUDENT_CONFIRMED" showIcon>
              OnCampus Operations Platform
            </Badge>
          </div>

          <h1
            className="text-display-hero"
            style={{ maxWidth: '800px', color: 'var(--text-primary)' }}
          >
            Report. Track. Resolve.
          </h1>

          <p
            className="text-body-primary"
            style={{
              maxWidth: '620px',
              fontSize: '1.125rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
            }}
          >
            A unified, transparent operations and facility management platform for modern university
            campuses. Bridging institutional authority with consumer-grade clarity.
          </p>

          <div
            style={{
              display: 'flex',
              gap: '1rem',
              marginTop: '1rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <Link href="/showcase" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="lg">
                Explore Design System
              </Button>
            </Link>
            <Link href="/login" style={{ textDecoration: 'none' }}>
              <Button variant="secondary" size="lg">
                Sign In to Campus
              </Button>
            </Link>
          </div>
        </section>

        {/* Value Pillars (3-Column Layout from docs/ui-ux-design.md) */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem',
          }}
        >
          <GlassSurface
            level="panel"
            style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            <div style={{ fontSize: '1.75rem' }}>⚡</div>
            <h3 className="text-subheading" style={{ color: 'var(--text-primary)' }}>
              Instant Routing
            </h3>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Server-side intelligence maps reports directly to responsible campus facilities,
              maintenance, and IT departments without student guesswork.
            </p>
          </GlassSurface>

          <GlassSurface
            level="panel"
            style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            <div style={{ fontSize: '1.75rem' }}>👁️</div>
            <h3 className="text-subheading" style={{ color: 'var(--text-primary)' }}>
              Transparent Lifecycle
            </h3>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Step-by-step progress tracking with real-time staff public notes, media verification,
              and unambiguous audit timelines.
            </p>
          </GlassSurface>

          <GlassSurface
            level="panel"
            style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            <div style={{ fontSize: '1.75rem' }}>★</div>
            <h3 className="text-subheading" style={{ color: 'var(--text-primary)' }}>
              Student-First Closure
            </h3>
            <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
              Resolutions require student confirmation before final closure, preventing unresolved
              tickets from being prematurely closed.
            </p>
          </GlassSurface>
        </section>

        {/* System Foundation & Quick Access */}
        <Card padding="lg" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h3 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
                System Architecture Foundation
              </h3>
              <p className="text-body-secondary" style={{ color: 'var(--text-secondary)' }}>
                PostgreSQL + Kysely RBAC, Identity Federation, Object Storage, and Next.js App
                Shell.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link href="/register" style={{ textDecoration: 'none' }}>
                <Button variant="outline" size="sm">
                  Student Register
                </Button>
              </Link>
              <Link href="/dashboard" style={{ textDecoration: 'none' }}>
                <Button variant="outline" size="sm">
                  Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Minimal Footer */}
        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '2rem 0',
            borderTop: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
            fontSize: '0.8125rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <span>© {new Date().getFullYear()} OnCampus Platform. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <Link href="/showcase" style={{ color: 'inherit', textDecoration: 'none' }}>
              Design System
            </Link>
            <Link href="/login" style={{ color: 'inherit', textDecoration: 'none' }}>
              Sign In
            </Link>
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
