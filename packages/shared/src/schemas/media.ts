import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4'] as const;
export const ALLOWED_MEDIA_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const RequestMediaUploadUrlSchema = z
  .object({
    fileName: z.string().trim().min(1, 'File name is required').max(255),
    mimeType: z
      .string()
      .trim()
      .refine(
        (val) =>
          ALLOWED_MEDIA_MIME_TYPES.includes(val as (typeof ALLOWED_MEDIA_MIME_TYPES)[number]),
        {
          message: 'Unsupported media MIME type. Allowed types: image/jpeg, image/png, video/mp4',
        },
      ),
    fileSizeBytes: z
      .number()
      .int()
      .positive('File size must be positive')
      .max(MAX_VIDEO_SIZE_BYTES, 'File size exceeds maximum limit of 50 MB'),
    sha256Checksum: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/i, 'Checksum must be a 64-character hexadecimal SHA-256 string')
      .optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (
        ALLOWED_IMAGE_MIME_TYPES.includes(
          data.mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
        )
      ) {
        return data.fileSizeBytes <= MAX_IMAGE_SIZE_BYTES;
      }
      return true;
    },
    {
      message: 'Image files must not exceed 10 MB',
      path: ['fileSizeBytes'],
    },
  );

export const MediaUploadUrlResponseSchema = z.object({
  data: z.object({
    mediaId: z.string().uuid(),
    uploadUrl: z.string().url(),
    storageKey: z.string(),
    expiresInSeconds: z.number().int().positive(),
  }),
});

export const MediaDownloadUrlResponseSchema = z.object({
  data: z.object({
    mediaId: z.string().uuid(),
    downloadUrl: z.string().url(),
    expiresInSeconds: z.number().int().positive(),
  }),
});

export const ReportMediaDetailSchema = z.object({
  id: z.string().uuid(),
  reportId: z.string().uuid().nullable().optional(),
  uploaderId: z.string().uuid(),
  storageBucket: z.string(),
  storageKey: z.string(),
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number().int(),
  sha256Checksum: z.string().nullable().optional(),
  uploadStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']),
  quarantineStatus: z.enum(['CLEAN', 'SUSPICIOUS', 'QUARANTINED']),
  retentionStatus: z.enum(['ACTIVE', 'SCHEDULED_DELETION', 'DELETED']),
  createdAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});
