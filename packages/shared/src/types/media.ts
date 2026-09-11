import { z } from 'zod';
import {
  RequestMediaUploadUrlSchema,
  MediaUploadUrlResponseSchema,
  MediaDownloadUrlResponseSchema,
  ReportMediaDetailSchema,
} from '../schemas/media.js';

export type RequestMediaUploadUrlRequest = z.infer<typeof RequestMediaUploadUrlSchema>;
export type MediaUploadUrlResponse = z.infer<typeof MediaUploadUrlResponseSchema>;
export type MediaDownloadUrlResponse = z.infer<typeof MediaDownloadUrlResponseSchema>;
export type ReportMediaDetail = z.infer<typeof ReportMediaDetailSchema>;
