'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserRole } from '@oncampus/shared';
import { useAuth } from '../context/auth-context';

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'sans-serif' }}>
        <p>Loading session...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div
        style={{ padding: '2rem', textAlign: 'center', fontFamily: 'sans-serif', color: '#c00' }}
      >
        <h2>Access Denied</h2>
        <p>Your account ({user.role}) does not have permission to view this page.</p>
      </div>
    );
  }

  return <>{children}</>;
}
