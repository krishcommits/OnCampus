import { describe, it, expect } from 'vitest';
import {
  CreateCampusSchema,
  CreateBuildingSchema,
  CreateFloorSchema,
  CreateRoomAreaSchema,
  CreateIssueCategorySchema,
  CreateIssuePrioritySchema,
  ValidateReportClassificationSchema,
  RequestMediaUploadUrlSchema,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from '../src/index.js';

describe('Shared Schemas: Location, Taxonomy, and Media', () => {
  describe('Location Schemas', () => {
    it('validates a valid campus creation payload', () => {
      const valid = { name: 'Main Campus', code: 'MAIN' };
      const parsed = CreateCampusSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('rejects empty campus name', () => {
      const invalid = { name: '' };
      const parsed = CreateCampusSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });

    it('validates a valid building creation payload with UUID campusId', () => {
      const valid = {
        campusId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f',
        name: 'Science Complex',
        code: 'SCI',
      };
      const parsed = CreateBuildingSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('rejects building with non-UUID campusId', () => {
      const invalid = {
        campusId: 'invalid-uuid',
        name: 'Science Complex',
      };
      const parsed = CreateBuildingSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });

    it('validates floor with buildingId and floorNumber', () => {
      const valid = {
        buildingId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f',
        floorNumber: 2,
        name: '2nd Floor',
      };
      const parsed = CreateFloorSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('validates room area creation', () => {
      const valid = {
        floorId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e0f',
        name: 'Lab 204',
        roomNumber: '204',
        areaType: 'LABORATORY',
      };
      const parsed = CreateRoomAreaSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });
  });

  describe('Taxonomy Schemas', () => {
    it('validates valid issue category creation', () => {
      const valid = {
        name: 'Electrical',
        description: 'Issues with wiring, lighting, and power outlets',
        icon: 'zap',
        displayOrder: 1,
      };
      const parsed = CreateIssueCategorySchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('validates valid issue priority creation', () => {
      const valid = {
        code: 'HIGH',
        name: 'High Priority',
        rankOrder: 3,
        description: 'Requires urgent response within 4 hours',
      };
      const parsed = CreateIssuePrioritySchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('validates full report classification validation payload', () => {
      const valid = {
        campusId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e01',
        buildingId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e02',
        floorId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e03',
        roomAreaId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e04',
        categoryId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e05',
        priorityId: '018d3b2f-7c1a-7b3c-9a4f-8e2b9c7d1e06',
      };
      const parsed = ValidateReportClassificationSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });
  });

  describe('Media Policy Schemas', () => {
    it('accepts JPEG image within 10 MB limit', () => {
      const valid = {
        fileName: 'broken_light.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 5 * 1024 * 1024, // 5 MB
      };
      const parsed = RequestMediaUploadUrlSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('accepts PNG image at exactly 10 MB limit', () => {
      const valid = {
        fileName: 'floor_crack.png',
        mimeType: 'image/png',
        fileSizeBytes: MAX_IMAGE_SIZE_BYTES,
      };
      const parsed = RequestMediaUploadUrlSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('rejects image exceeding 10 MB limit', () => {
      const invalid = {
        fileName: 'huge_photo.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: MAX_IMAGE_SIZE_BYTES + 1,
      };
      const parsed = RequestMediaUploadUrlSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });

    it('accepts MP4 video within 50 MB limit', () => {
      const valid = {
        fileName: 'water_leak.mp4',
        mimeType: 'video/mp4',
        fileSizeBytes: 30 * 1024 * 1024, // 30 MB
      };
      const parsed = RequestMediaUploadUrlSchema.safeParse(valid);
      expect(parsed.success).toBe(true);
    });

    it('rejects MP4 video exceeding 50 MB limit', () => {
      const invalid = {
        fileName: 'huge_video.mp4',
        mimeType: 'video/mp4',
        fileSizeBytes: MAX_VIDEO_SIZE_BYTES + 1,
      };
      const parsed = RequestMediaUploadUrlSchema.safeParse(invalid);
      expect(parsed.success).toBe(false);
    });

    it('rejects unsupported media MIME type (e.g. application/pdf, image/gif, text/plain)', () => {
      const invalidTypes = [
        'application/pdf',
        'image/gif',
        'text/plain',
        'application/x-executable',
      ];
      for (const mimeType of invalidTypes) {
        const parsed = RequestMediaUploadUrlSchema.safeParse({
          fileName: 'test_file',
          mimeType,
          fileSizeBytes: 1024,
        });
        expect(parsed.success).toBe(false);
      }
    });

    it('validates 64-character SHA-256 checksum format', () => {
      const valid = {
        fileName: 'valid.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 1024,
        sha256Checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      };
      expect(RequestMediaUploadUrlSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        fileName: 'invalid.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 1024,
        sha256Checksum: 'not-a-valid-checksum',
      };
      expect(RequestMediaUploadUrlSchema.safeParse(invalid).success).toBe(false);
    });
  });
});
