import { z } from 'zod';
import {
  CreateReportSchema,
  AcknowledgeReportSchema,
  AssignReportSchema,
  ReassignReportSchema,
  StartProgressSchema,
  ResolveReportSchema,
  ConfirmResolutionSchema,
  RejectResolutionSchema,
  CreateProgressNoteSchema,
  ReportFilterQuerySchema,
  ReportDetailSchema,
  ReportMediaItemSchema,
  ReportStatusHistoryItemSchema,
  ReportAssignmentHistoryItemSchema,
  ReportProgressNoteItemSchema,
  ReportTimelineSchema,
  REPORT_STATUSES,
  PROGRESS_NOTE_VISIBILITY,
} from '../schemas/report.js';

export type ReportStatus = (typeof REPORT_STATUSES)[number];
export type ProgressNoteVisibility = (typeof PROGRESS_NOTE_VISIBILITY)[number];

export type CreateReportRequest = z.infer<typeof CreateReportSchema>;
export type AcknowledgeReportRequest = z.infer<typeof AcknowledgeReportSchema>;
export type AssignReportRequest = z.infer<typeof AssignReportSchema>;
export type ReassignReportRequest = z.infer<typeof ReassignReportSchema>;
export type StartProgressRequest = z.infer<typeof StartProgressSchema>;
export type ResolveReportRequest = z.infer<typeof ResolveReportSchema>;
export type ConfirmResolutionRequest = z.infer<typeof ConfirmResolutionSchema>;
export type RejectResolutionRequest = z.infer<typeof RejectResolutionSchema>;

export type CreateProgressNoteRequest = z.infer<typeof CreateProgressNoteSchema>;
export type ReportFilterQueryParams = z.infer<typeof ReportFilterQuerySchema>;

export type ReportMediaItem = z.infer<typeof ReportMediaItemSchema>;
export type ReportDetail = z.infer<typeof ReportDetailSchema>;
export type ReportStatusHistoryItem = z.infer<typeof ReportStatusHistoryItemSchema>;
export type ReportAssignmentHistoryItem = z.infer<typeof ReportAssignmentHistoryItemSchema>;
export type ReportProgressNoteItem = z.infer<typeof ReportProgressNoteItemSchema>;
export type ReportTimeline = z.infer<typeof ReportTimelineSchema>;

export interface SingleReportResponse {
  data: ReportDetail;
}

export interface ReportListResponse {
  data: ReportDetail[];
  pagination: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
    totalCount?: number;
  };
}

export interface ReportTimelineResponse {
  data: ReportTimeline;
}

export interface ProgressNoteResponse {
  data: ReportProgressNoteItem;
}
