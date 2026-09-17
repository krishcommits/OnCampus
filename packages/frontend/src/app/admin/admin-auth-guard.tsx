'use client';

import React from 'react';
import { AuthGuard } from '../../components/auth-guard';

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['ADMIN']}>
      <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a' }}>
        {children}
      </div>
    </AuthGuard>
  );
}
