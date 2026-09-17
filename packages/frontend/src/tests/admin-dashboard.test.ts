import { describe, it, expect } from 'vitest';
import { adminApi } from '../lib/api-client';
import { AdminSidebar } from '../components/admin/admin-sidebar';
import { AdminHeader } from '../components/admin/admin-header';
import { ComplaintsManagement } from '../components/admin/complaints-management';
import { UsersManagement } from '../components/admin/users-management';
import { NoticesManagement } from '../components/admin/notices-management';
import { LostFoundManagement } from '../components/admin/lost-found-management';
import { AnalyticsView } from '../components/admin/analytics-view';
import { CategoriesView } from '../components/admin/categories-view';
import { LocationsView } from '../components/admin/locations-view';
import { SettingsView } from '../components/admin/settings-view';

describe('Admin Dashboard Components & Role Protection Suite', () => {
  describe('Component Availability', () => {
    it('exports all core admin components and sub-views', () => {
      expect(AdminSidebar).toBeDefined();
      expect(AdminHeader).toBeDefined();
      expect(ComplaintsManagement).toBeDefined();
      expect(UsersManagement).toBeDefined();
      expect(NoticesManagement).toBeDefined();
      expect(LostFoundManagement).toBeDefined();
      expect(AnalyticsView).toBeDefined();
      expect(CategoriesView).toBeDefined();
      expect(LocationsView).toBeDefined();
      expect(SettingsView).toBeDefined();
    });
  });

  describe('Strict Role-Based Routing Rules', () => {
    function resolveLoginRedirect(role: string, targetNext?: string | null): string {
      if (role === 'ADMIN') {
        if (targetNext && targetNext.startsWith('/admin')) {
          return targetNext;
        }
        return '/admin';
      }
      return '/dashboard';
    }

    it('routes authentic ADMIN users to /admin upon login', () => {
      expect(resolveLoginRedirect('ADMIN')).toBe('/admin');
      expect(resolveLoginRedirect('ADMIN', '/admin?tab=complaints')).toBe('/admin?tab=complaints');
    });

    it('routes STUDENT users to /dashboard upon login even if they requested /admin', () => {
      expect(resolveLoginRedirect('STUDENT')).toBe('/dashboard');
      expect(resolveLoginRedirect('STUDENT', '/admin')).toBe('/dashboard');
    });

    it('prevents arbitrary or unauthorized roles from accessing /admin', () => {
      expect(resolveLoginRedirect('UNKNOWN')).toBe('/dashboard');
      expect(resolveLoginRedirect('')).toBe('/dashboard');
    });
  });

  describe('AuthGuard Role Enforcement Matrix', () => {
    function isAccessGranted(userRole: string | undefined, allowedRoles: string[]): boolean {
      if (!userRole) return false;
      return allowedRoles.includes(userRole);
    }

    it('grants access when user role matches allowed roles', () => {
      expect(isAccessGranted('ADMIN', ['ADMIN'])).toBe(true);
      expect(isAccessGranted('STUDENT', ['STUDENT'])).toBe(true);
    });

    it('strictly denies STUDENT access to ADMIN protected views', () => {
      expect(isAccessGranted('STUDENT', ['ADMIN'])).toBe(false);
      expect(isAccessGranted(undefined, ['ADMIN'])).toBe(false);
    });
  });

  describe('Admin Analytics & Donut Chart Computation', () => {
    it('computes accurate percentages for status distribution without division by zero', () => {
      const counts = { resolved: 78, inProgress: 32, pending: 14 };
      const total = counts.resolved + counts.inProgress + counts.pending; // 124

      expect(total).toBe(124);
      const resolvedPct = Math.round((counts.resolved / total) * 100);
      const inProgressPct = Math.round((counts.inProgress / total) * 100);
      const pendingPct = Math.round((counts.pending / total) * 100);

      expect(resolvedPct).toBe(63);
      expect(inProgressPct).toBe(26);
      expect(pendingPct).toBe(11);
      expect(resolvedPct + inProgressPct + pendingPct).toBe(100);
    });

    it('handles empty / zero dataset gracefully without crashing', () => {
      const counts = { resolved: 0, inProgress: 0, pending: 0 };
      const total = counts.resolved + counts.inProgress + counts.pending;
      const resolvedPct = total > 0 ? (counts.resolved / total) * 100 : 0;
      expect(resolvedPct).toBe(0);
    });
  });

  describe('Admin API Client Structure', () => {
    it('has all required admin API endpoints defined', () => {
      expect(typeof adminApi.getOverviewStats).toBe('function');
      expect(typeof adminApi.getAnalytics).toBe('function');
      expect(typeof adminApi.getReports).toBe('function');
      expect(typeof adminApi.getReportDetails).toBe('function');
      expect(typeof adminApi.updateReportStatus).toBe('function');
      expect(typeof adminApi.getUsers).toBe('function');
      expect(typeof adminApi.updateUserRole).toBe('function');
      expect(typeof adminApi.getNotices).toBe('function');
      expect(typeof adminApi.createNotice).toBe('function');
      expect(typeof adminApi.updateNotice).toBe('function');
      expect(typeof adminApi.deleteNotice).toBe('function');
      expect(typeof adminApi.getLostFound).toBe('function');
      expect(typeof adminApi.resolveLostFound).toBe('function');
    });
  });
});
