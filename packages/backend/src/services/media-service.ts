import { Kysely } from 'kysely';
import {
  RequestMediaUploadUrlRequest,
  MediaUploadUrlResponse,
  MediaDownloadUrlResponse,
  ReportMediaDetail,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from '@oncampus/shared';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';
import { StorageProvider } from '../storage/types.js';
import { AuthenticatedUser } from '../auth/types.js';

export class MediaService {
  constructor(
    private storageProvider: StorageProvider,
    private customDb?: Kysely<Database> | null,
  ) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  async requestUploadUrl(
    userId: string,
    input: RequestMediaUploadUrlRequest,
  ): Promise<MediaUploadUrlResponse['data']> {
    // 1. Enforce media policy limits
    const isImage = ALLOWED_IMAGE_MIME_TYPES.includes(
      input.mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
    );
    const isVideo = ALLOWED_VIDEO_MIME_TYPES.includes(
      input.mimeType as (typeof ALLOWED_VIDEO_MIME_TYPES)[number],
    );

    if (!isImage && !isVideo) {
      throw new Error(
        'Unsupported media type. Only image/jpeg, image/png, and video/mp4 are permitted.',
      );
    }

    if (isImage && input.fileSizeBytes > MAX_IMAGE_SIZE_BYTES) {
      throw new Error(
        `Image exceeds maximum allowed size of 10 MB (${MAX_IMAGE_SIZE_BYTES} bytes).`,
      );
    }

    if (isVideo && input.fileSizeBytes > MAX_VIDEO_SIZE_BYTES) {
      throw new Error(
        `Video exceeds maximum allowed size of 50 MB (${MAX_VIDEO_SIZE_BYTES} bytes).`,
      );
    }

    // 2. Generate private storage key
    const mediaId = generateUuidV7();
    const sanitizedFileName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `uploads/${userId}/${mediaId}_${sanitizedFileName}`;
    const expiresInSeconds = 3600;

    // 3. Record pending media metadata in database
    await this.db
      .insertInto('report_media')
      .values({
        id: mediaId,
        report_id: null,
        uploader_id: userId,
        storage_bucket: this.storageProvider.defaultBucket,
        storage_key: storageKey,
        original_file_name: input.fileName,
        mime_type: input.mimeType,
        file_size_bytes: input.fileSizeBytes,
        sha256_checksum: input.sha256Checksum ?? null,
        upload_status: 'PENDING',
        quarantine_status: 'CLEAN',
        retention_status: 'ACTIVE',
      })
      .execute();

    // 4. Generate upload intent through storage provider
    const uploadResult = await this.storageProvider.generateUploadUrl({
      key: storageKey,
      contentType: input.mimeType,
      maxSizeBytes: input.fileSizeBytes,
      expiresInSeconds,
    });

    return {
      mediaId,
      uploadUrl: uploadResult.uploadUrl,
      storageKey,
      expiresInSeconds,
    };
  }

  async getDownloadUrl(
    user: AuthenticatedUser,
    mediaId: string,
  ): Promise<MediaDownloadUrlResponse['data']> {
    const media = await this.db
      .selectFrom('report_media')
      .where('id', '=', mediaId)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!media) {
      throw new Error('Media resource not found');
    }

    // Authorization verification:
    // 1. ADMIN has global administrative access
    // 2. Original uploader has access to their own media
    // Note: Staff authorization for media attached to reports will be scoped via department/report assignments in Phase 5.
    // For unattached/pending media, access is strictly limited to the uploader and ADMIN.
    const isOwner = media.uploader_id === user.id;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      throw new Error('You do not have permission to access this private media resource');
    }

    const expiresInSeconds = 3600;
    const downloadUrl = await this.storageProvider.generateDownloadUrl({
      bucket: media.storage_bucket,
      key: media.storage_key,
      expiresInSeconds,
    });

    return {
      mediaId: media.id,
      downloadUrl,
      expiresInSeconds,
    };
  }

  async getMediaById(mediaId: string): Promise<ReportMediaDetail> {
    const media = await this.db
      .selectFrom('report_media')
      .where('id', '=', mediaId)
      .selectAll()
      .executeTakeFirst();

    if (!media) {
      throw new Error('Media resource not found');
    }

    return {
      id: media.id,
      reportId: media.report_id ?? null,
      uploaderId: media.uploader_id,
      storageBucket: media.storage_bucket,
      storageKey: media.storage_key,
      originalFileName: media.original_file_name,
      mimeType: media.mime_type,
      fileSizeBytes: Number(media.file_size_bytes),
      sha256Checksum: media.sha256_checksum ?? null,
      uploadStatus: media.upload_status as ReportMediaDetail['uploadStatus'],
      quarantineStatus: media.quarantine_status as ReportMediaDetail['quarantineStatus'],
      retentionStatus: media.retention_status as ReportMediaDetail['retentionStatus'],
      createdAt: media.created_at.toISOString(),
      deletedAt: media.deleted_at ? media.deleted_at.toISOString() : null,
    };
  }

  async uploadMediaDirect(
    userId: string,
    input: {
      fileName: string;
      mimeType: 'image/jpeg' | 'image/png';
      fileSizeBytes: number;
      data: string;
    },
  ): Promise<{
    id: string;
    mediaId: string;
    originalFileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageKey: string;
    url: string;
  }> {
    if (!['image/jpeg', 'image/png'].includes(input.mimeType)) {
      throw new Error('Unsupported media type. Only image/jpeg and image/png are permitted.');
    }

    if (input.fileSizeBytes > MAX_IMAGE_SIZE_BYTES) {
      throw new Error(
        `Image exceeds maximum allowed size of 10 MB (${MAX_IMAGE_SIZE_BYTES} bytes).`,
      );
    }

    const mediaId = generateUuidV7();
    const sanitizedFileName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `uploads/${userId}/${mediaId}_${sanitizedFileName}`;

    await this.db
      .insertInto('report_media')
      .values({
        id: mediaId,
        report_id: null,
        uploader_id: userId,
        storage_bucket: this.storageProvider.defaultBucket,
        storage_key: storageKey,
        original_file_name: input.fileName,
        mime_type: input.mimeType,
        file_size_bytes: input.fileSizeBytes,
        sha256_checksum: null,
        upload_status: 'PENDING',
        quarantine_status: 'CLEAN',
        retention_status: 'ACTIVE',
      })
      .execute();

    const buffer = Buffer.from(input.data, 'base64');
    if (this.storageProvider.putObject) {
      await this.storageProvider.putObject({
        bucket: this.storageProvider.defaultBucket,
        key: storageKey,
        data: buffer,
        contentType: input.mimeType,
      });
    }

    return {
      id: mediaId,
      mediaId,
      originalFileName: input.fileName,
      mimeType: input.mimeType,
      fileSizeBytes: input.fileSizeBytes,
      storageKey,
      url: `/api/v1/media/${mediaId}/content`,
    };
  }

  async getMediaContent(
    user: AuthenticatedUser,
    mediaId: string,
  ): Promise<{ data: Buffer; contentType: string }> {
    const media = await this.db
      .selectFrom('report_media')
      .where('id', '=', mediaId)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!media) {
      throw new Error('Media resource not found');
    }

    const isOwner = media.uploader_id === user.id;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      throw new Error('You do not have permission to access this private media resource');
    }

    if (this.storageProvider.getObject) {
      const obj = await this.storageProvider.getObject({
        bucket: media.storage_bucket,
        key: media.storage_key,
      });
      if (obj && obj.data && obj.data.length > 0) {
        return {
          data: obj.data,
          contentType: media.mime_type,
        };
      }
    }

    // Fallback visual representation for seeded test data without real binary payload
    const safeName = media.original_file_name.replace(/[<>&"']/g, '');
    const sizeKb = (Number(media.file_size_bytes) / 1024).toFixed(1);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" rx="12"/>
      <circle cx="300" cy="160" r="44" fill="#e2e8f0"/>
      <path d="M280 175 L300 145 L320 175 Z" fill="#94a3b8"/>
      <circle cx="312" cy="142" r="6" fill="#94a3b8"/>
      <text x="300" y="240" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#1e293b">${safeName}</text>
      <text x="300" y="270" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#64748b">Issue Photo Attachment (${sizeKb} KB)</text>
    </svg>`;
    return {
      data: Buffer.from(svg),
      contentType: 'image/svg+xml',
    };
  }
}
