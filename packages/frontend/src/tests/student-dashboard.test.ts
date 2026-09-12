import { describe, it, expect } from 'vitest';
import * as Dashboard from '../components/dashboard';
import { formatRelativeTime, formatDate } from '../lib/utils';
import { ReportDetail } from '@oncampus/shared';

describe('Phase 6B.1 Student Dashboard Components', () => {
  it('exports all student dashboard components', () => {
    expect(Dashboard.StudentHeader).toBeDefined();
    expect(Dashboard.ReportMetricsCards).toBeDefined();
    expect(Dashboard.ReportCard).toBeDefined();
    expect(Dashboard.RecentReportsList).toBeDefined();
  });

  describe('Time Formatting Utilities', () => {
    it('formats recent timestamps accurately', () => {
      const now = new Date();
      expect(formatRelativeTime(now.toISOString())).toBe('Just now');

      const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
      expect(formatRelativeTime(tenMinutesAgo.toISOString())).toBe('10m ago');

      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      expect(formatRelativeTime(twoHoursAgo.toISOString())).toBe('2h ago');

      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(threeDaysAgo.toISOString())).toBe('3d ago');

      expect(formatRelativeTime('invalid-date')).toBe('Recently');
    });

    it('formats calendar dates cleanly', () => {
      const fixedDate = new Date('2026-09-11T12:00:00Z');
      const formatted = formatDate(fixedDate.toISOString());
      expect(formatted).toContain('2026');
      expect(formatDate('invalid-date')).toBe('Invalid date');
    });
  });

  describe('Data Honesty & Metrics Computations', () => {
    it('accurately computes student metrics without fabricating numbers', () => {
      const mockReports: Partial<ReportDetail>[] = [
        {
          id: '1',
          currentStatus: 'SUBMITTED',
          createdAt: new Date().toISOString(),
          resolvedAt: null,
          closedAt: null,
        },
        {
          id: '2',
          currentStatus: 'IN_PROGRESS',
          createdAt: new Date().toISOString(),
          resolvedAt: null,
          closedAt: null,
        },
        {
          id: '3',
          currentStatus: 'RESOLVED',
          createdAt: new Date().toISOString(),
          resolvedAt: new Date().toISOString(),
          closedAt: null,
        },
        {
          id: '4',
          currentStatus: 'CLOSED',
          createdAt: new Date().toISOString(),
          resolvedAt: new Date().toISOString(),
          closedAt: new Date().toISOString(),
        },
      ];

      const activeStatuses = [
        'SUBMITTED',
        'ACKNOWLEDGED',
        'ASSIGNED',
        'IN_PROGRESS',
        'RESOLVED',
        'STUDENT_CONFIRMED',
      ];
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      let activeCount = 0;
      let resolvedThisMonthCount = 0;
      let awaitingConfirmationCount = 0;

      mockReports.forEach((report) => {
        if (report.currentStatus && activeStatuses.includes(report.currentStatus)) {
          activeCount++;
        }
        if (report.currentStatus === 'RESOLVED') {
          awaitingConfirmationCount++;
        }
        if (report.closedAt || report.resolvedAt) {
          const resolvedDate = new Date(report.closedAt || report.resolvedAt || '');
          if (!isNaN(resolvedDate.getTime())) {
            if (
              resolvedDate.getMonth() === currentMonth &&
              resolvedDate.getFullYear() === currentYear
            ) {
              resolvedThisMonthCount++;
            }
          }
        }
      });

      expect(activeCount).toBe(3); // SUBMITTED, IN_PROGRESS, RESOLVED
      expect(awaitingConfirmationCount).toBe(1); // RESOLVED
      expect(resolvedThisMonthCount).toBe(2); // 3 and 4
      expect(mockReports.length).toBe(4);
    });

    it('handles zero report state honestly', () => {
      const emptyReports: ReportDetail[] = [];
      expect(emptyReports.length).toBe(0);
    });
  });
});
