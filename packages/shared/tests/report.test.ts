import { describe, it, expect } from 'vitest';
import {
  CreateReportSchema,
  AcknowledgeReportSchema,
  AssignReportSchema,
  RejectResolutionSchema,
  CreateProgressNoteSchema,
  ReportStatusSchema,
} from '../src/index.js';

describe('Shared Report Schemas', () => {
  const validUUID = '0192e21b-8e3d-7201-9457-3f9cf9677e11';

  describe('CreateReportSchema', () => {
    it('accepts valid report payload', () => {
      const result = CreateReportSchema.safeParse({
        title: 'Water pipe leak in lab',
        description: 'Water is dripping from the ceiling above computer terminals.',
        categoryId: validUUID,
        priorityId: validUUID,
        campusId: validUUID,
        buildingId: validUUID,
        floorId: validUUID,
        roomAreaId: validUUID,
        gps: {
          latitude: 12.9716,
          longitude: 77.5946,
        },
        mediaIds: [validUUID],
      });

      expect(result.success).toBe(true);
    });

    it('rejects title shorter than 3 characters', () => {
      const result = CreateReportSchema.safeParse({
        title: 'AB',
        description: 'Valid description with enough characters.',
        categoryId: validUUID,
        priorityId: validUUID,
        campusId: validUUID,
        buildingId: validUUID,
        floorId: validUUID,
        roomAreaId: validUUID,
      });

      expect(result.success).toBe(false);
    });

    it('rejects description shorter than 10 characters', () => {
      const result = CreateReportSchema.safeParse({
        title: 'Valid title',
        description: 'Short',
        categoryId: validUUID,
        priorityId: validUUID,
        campusId: validUUID,
        buildingId: validUUID,
        floorId: validUUID,
        roomAreaId: validUUID,
      });

      expect(result.success).toBe(false);
    });

    it('rejects invalid GPS coordinates', () => {
      const result = CreateReportSchema.safeParse({
        title: 'Valid title',
        description: 'Valid description with enough characters.',
        categoryId: validUUID,
        priorityId: validUUID,
        campusId: validUUID,
        buildingId: validUUID,
        floorId: validUUID,
        roomAreaId: validUUID,
        gps: {
          latitude: 95, // Out of -90..90 range
          longitude: 77.5946,
        },
      });

      expect(result.success).toBe(false);
    });

    it('rejects more than 5 media attachments', () => {
      const result = CreateReportSchema.safeParse({
        title: 'Valid title',
        description: 'Valid description with enough characters.',
        categoryId: validUUID,
        priorityId: validUUID,
        campusId: validUUID,
        buildingId: validUUID,
        floorId: validUUID,
        roomAreaId: validUUID,
        mediaIds: [
          validUUID,
          validUUID,
          validUUID,
          validUUID,
          validUUID,
          '0192e21b-8e3d-7201-9457-3f9cf9677e12',
        ],
      });

      expect(result.success).toBe(false);
    });
  });

  describe('Transition Schemas', () => {
    it('validates AcknowledgeReportSchema with positive version', () => {
      expect(AcknowledgeReportSchema.safeParse({ version: 1 }).success).toBe(true);
      expect(AcknowledgeReportSchema.safeParse({ version: 0 }).success).toBe(false);
      expect(AcknowledgeReportSchema.safeParse({ version: -1 }).success).toBe(false);
    });

    it('validates AssignReportSchema requires departmentId', () => {
      expect(AssignReportSchema.safeParse({ version: 1, departmentId: validUUID }).success).toBe(
        true,
      );
      expect(AssignReportSchema.safeParse({ version: 1 }).success).toBe(false);
    });

    it('validates RejectResolutionSchema requires non-empty rejectionReason >= 5 chars', () => {
      expect(
        RejectResolutionSchema.safeParse({
          version: 1,
          rejectionReason: 'Still leaking after repair',
        }).success,
      ).toBe(true);
      expect(
        RejectResolutionSchema.safeParse({
          version: 1,
          rejectionReason: 'No',
        }).success,
      ).toBe(false);
    });
  });

  describe('Progress Note Schemas', () => {
    it('defaults visibilityScope to PUBLIC', () => {
      const result = CreateProgressNoteSchema.safeParse({
        noteText: 'Inspected the pipe, ordered parts.',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.visibilityScope).toBe('PUBLIC');
      }
    });

    it('accepts INTERNAL scope', () => {
      const result = CreateProgressNoteSchema.safeParse({
        noteText: 'Internal vendor invoice #49281',
        visibilityScope: 'INTERNAL',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('ReportStatusSchema', () => {
    it('accepts valid statuses', () => {
      expect(ReportStatusSchema.safeParse('SUBMITTED').success).toBe(true);
      expect(ReportStatusSchema.safeParse('ACKNOWLEDGED').success).toBe(true);
      expect(ReportStatusSchema.safeParse('ASSIGNED').success).toBe(true);
      expect(ReportStatusSchema.safeParse('IN_PROGRESS').success).toBe(true);
      expect(ReportStatusSchema.safeParse('RESOLVED').success).toBe(true);
      expect(ReportStatusSchema.safeParse('STUDENT_CONFIRMED').success).toBe(true);
      expect(ReportStatusSchema.safeParse('CLOSED').success).toBe(true);
    });

    it('rejects invalid statuses', () => {
      expect(ReportStatusSchema.safeParse('PENDING').success).toBe(false);
      expect(ReportStatusSchema.safeParse('DELETED').success).toBe(false);
    });
  });
});
