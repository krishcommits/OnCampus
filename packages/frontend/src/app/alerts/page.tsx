'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { AuthGuard } from '../../components/auth-guard';
import { AppShell } from '../../components/shell/app-shell';
import { EmptyState } from '../../components/ui/empty-state';

export default function AlertsPage() {
  const router = useRouter();

  return (
    <AuthGuard>
      <AppShell>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
          <header
            style={{ paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-subtle)' }}
          >
            <h1 className="text-page-title" style={{ margin: 0, color: 'var(--text-primary)' }}>
              Campus Alerts & Notifications
            </h1>
            <p
              className="text-body-secondary"
              style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)' }}
            >
              Updates on your submitted reports, emergency notices, and campus facilities
            </p>
          </header>

          <EmptyState
            title="You're all caught up"
            description="There are no active urgent alerts or unread notifications at this time."
            actionLabel="Go to Dashboard"
            onAction={() => router.push('/dashboard')}
          />
        </div>
      </AppShell>
    </AuthGuard>
  );
}
