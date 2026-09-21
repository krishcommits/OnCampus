'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserRole } from '@oncampus/shared';
import { useAuth } from '../context/auth-context';
import { LoadingState } from './ui/loading-state';
import { ErrorState } from './ui/error-state';

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LoadingState message="Redirecting to login..." />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ padding: '3rem 1.5rem', maxWidth: '600px', margin: '0 auto' }}>
        <ErrorState
          title="Access Denied"
          message={`Your authenticated account (${user.role}) does not have permission to view this section.`}
          retryLabel="Return to Dashboard"
          onRetry={() => router.push('/dashboard')}
        />
      </div>
    );
  }

  return <>{children}</>;
}
