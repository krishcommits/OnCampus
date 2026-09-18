import { z } from 'zod';

export const REPORT_STATUSES = [
  'SUBMITTED',
  'ACKNOWLEDGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'STUDENT_CONFIRMED',
  'CLOSED',
] as const;

export const ReportStatusSchema = z.enum(REPORT_STATUSES);

export const ReportGpsCoordinatesSchema = z.object({
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
});

// 1. Create Report Schema (Student-submitted)
export const CreateReportSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(255, 'Title must be 255 characters or fewer'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must be 5000 characters or fewer'),
  categoryId: z.string().uuid('Invalid Category ID format'),
  priorityId: z.string().uuid('Invalid Priority ID format'),
  campusId: z.string().uuid('Invalid Campus ID format'),
  buildingId: z.string().uuid('Invalid Building ID format'),
  floorId: z.string().uuid('Invalid Floor ID format'),
  roomAreaId: z.string().uuid('Invalid Room/Area ID format'),
  gps: ReportGpsCoordinatesSchema.optional(),
  mediaIds: z
    .array(z.string().uuid('Invalid Media ID format'))
    .max(5, 'Maximum of 5 media attachments per report')
    .optional(),
});

// 2. Lifecycle Transition Schemas
export const AcknowledgeReportSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  comment: z.string().trim().max(1000).optional(),
});

export const AssignReportSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  departmentId: z.string().uuid('Invalid Department ID format'),
  assignedStaffId: z.string().uuid('Invalid Staff ID format').optional(),
  reason: z.string().trim().max(1000).optional(),
});

export const ReassignReportSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  departmentId: z.string().uuid('Invalid Department ID format'),
  assignedStaffId: z.string().uuid('Invalid Staff ID format').optional(),
  reason: z.string().trim().max(1000).optional(),
});

export const StartProgressSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
});

export const ResolveReportSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  resolutionNotes: z.string().trim().max(5000).optional(),
  mediaIds: z
    .array(z.string().uuid('Invalid Media ID format'))
    .max(5, 'Maximum of 5 media attachments')
    .optional(),
});

export const ConfirmResolutionSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  feedback: z.string().trim().max(1000).optional(),
});

export const RejectResolutionSchema = z.object({
  version: z.number().int().positive('Report version must be a positive integer'),
  rejectionReason: z
    .string()
    .trim()
    .min(5, 'Rejection reason must be at least 5 characters')
    .max(2000, 'Rejection reason must be 2000 characters or fewer'),
});

// 3. Progress Notes Schemas
export const PROGRESS_NOTE_VISIBILITY = ['PUBLIC', 'INTERNAL'] as const;
export const ProgressNoteVisibilitySchema = z.enum(PROGRESS_NOTE_VISIBILITY);

export const CreateProgressNoteSchema = z.object({
  noteText: z
    .string()
    .trim()
    .min(1, 'Note text cannot be empty')
    .max(5000, 'Note text must be 5000 characters or fewer'),
  visibilityScope: ProgressNoteVisibilitySchema.default('PUBLIC'),
});

// 4. Query / Filter Schemas
export const ReportFilterQuerySchema = z.object({
  status: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  priorityId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  campusId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

// 5. Response Schemas
export const ReportMediaItemSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number(),
  uploadStatus: z.string(),
  url: z.string().optional(),
});

export const ReportDetailSchema = z.object({
  id: z.string().uuid(),
  trackingNumber: z.string(),
  reporterId: z.string().uuid(),
  categoryId: z.string().uuid(),
  categorySnapshot: z.string(),
  priorityId: z.string().uuid(),
  prioritySnapshot: z.string(),
  roomAreaId: z.string().uuid(),
  locationSnapshot: z.string(),
  gpsLatitude: z.number().nullable(),
  gpsLongitude: z.number().nullable(),
  departmentId: z.string().uuid().nullable(),
  assignedStaffId: z.string().uuid().nullable(),
  title: z.string(),
  description: z.string(),
  currentStatus: ReportStatusSchema,
  version: z.number().int(),
  createdAt: z.string().datetime(),
  acknowledgedAt: z.string().datetime().nullable(),
  assignedAt: z.string().datetime().nullable(),
  inProgressAt: z.string().datetime().nullable(),
  resolvedAt: z.string().datetime().nullable(),
  closedAt: z.string().datetime().nullable(),
  autoClosedAt: z.string().datetime().nullable(),
  reopenedAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
  media: z.array(ReportMediaItemSchema).optional(),
});

export const ReportStatusHistoryItemSchema = z.object({
  id: z.string().uuid(),
  reportId: z.string().uuid(),
  fromStatus: z.string().nullable(),
  toStatus: z.string(),
  actorId: z.string().uuid().nullable(),
  actorRole: z.string().nullable(),
  transitionReason: z.string().nullable(),
  isAutomatic: z.boolean(),
  createdAt: z.string().datetime(),
});

export const ReportAssignmentHistoryItemSchema = z.object({
  id: z.string().uuid(),
  reportId: z.string().uuid(),
  previousDepartmentId: z.string().uuid().nullable(),
  newDepartmentId: z.string().uuid().nullable(),
  previousStaffId: z.string().uuid().nullable(),
  newStaffId: z.string().uuid().nullable(),
  assignedById: z.string().uuid(),
  reassignmentReason: z.string().nullable(),
  assignedAt: z.string().datetime(),
});

export const ReportProgressNoteItemSchema = z.object({
  id: z.string().uuid(),
  reportId: z.string().uuid(),
  authorId: z.string().uuid(),
  authorRole: z.string(),
  noteText: z.string(),
  visibilityScope: ProgressNoteVisibilitySchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const ReportTimelineSchema = z.object({
  reportId: z.string().uuid(),
  statusHistory: z.array(ReportStatusHistoryItemSchema),
  assignmentHistory: z.array(ReportAssignmentHistoryItemSchema),
  progressNotes: z.array(ReportProgressNoteItemSchema),
});
