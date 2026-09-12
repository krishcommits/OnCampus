'use client';

import React from 'react';
import Link from 'next/link';
import { AuthGuard } from '../../../components/auth-guard';
import { AppShell } from '../../../components/shell/app-shell';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';

export default function NewReportPlaceholderPage() {
  return (
    <AuthGuard>
      <AppShell>
        <div
          style={{
            maxWidth: '680px',
            margin: '2rem auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Badge variant="ACKNOWLEDGED" showIcon>
              Phase 6B.2 Pipeline
            </Badge>
          </div>

          <header>
            <h1 className="text-page-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
              Report a New Campus Issue
            </h1>
            <p
              className="text-body-secondary"
              style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)' }}
            >
              Interactive issue submission workflow scheduled for upcoming implementation phase
            </p>
          </header>

          <div
            style={{
              padding: '1.75rem',
              backgroundColor: 'var(--bg-surface-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <h3 className="text-subheading" style={{ margin: 0, color: 'var(--text-primary)' }}>
              Upcoming Report Workflow Features
            </h3>
            <ul
              style={{
                margin: 0,
                paddingLeft: '1.25rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
                fontSize: '0.9375rem',
              }}
            >
              <li>
                Hierarchical campus location picker (Campus &gt; Building &gt; Floor &gt; Room/Area)
              </li>
              <li>
                Operational issue categorization with server-side automatic department routing
              </li>
              <li>Priority level selection & optional GPS coordinate capture</li>
              <li>
                Multi-media attachment support (images/videos) with direct object storage upload
              </li>
              <li>Automated idempotency key generation and duplicate submission prevention</li>
            </ul>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
              <Link href="/dashboard" style={{ textDecoration: 'none' }}>
                <Button variant="primary">Return to Dashboard</Button>
              </Link>
              <Link href="/reports" style={{ textDecoration: 'none' }}>
                <Button variant="secondary">View Existing Reports</Button>
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
