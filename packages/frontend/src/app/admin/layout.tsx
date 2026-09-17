import type { Metadata } from 'next';
import { AdminAuthGuard } from './admin-auth-guard';

export const metadata: Metadata = {
  title: 'Admin Portal — OnCampus',
  description: 'Campus operations and administration management dashboard.',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGuard>
      {children}
    </AdminAuthGuard>
  );
}
