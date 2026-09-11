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
}
