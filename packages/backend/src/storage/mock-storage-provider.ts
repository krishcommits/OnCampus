import {
  StorageProvider,
  StorageUploadIntentParams,
  StorageUploadIntentResult,
  StorageDownloadUrlParams,
  StorageObjectMetadata,
} from './types.js';

export class MockStorageProvider implements StorageProvider {
  readonly providerName = 'mock';
  readonly defaultBucket = 'oncampus-media-mock';

  private objects = new Map<string, StorageObjectMetadata>();

  async generateUploadUrl(params: StorageUploadIntentParams): Promise<StorageUploadIntentResult> {
    const bucket = params.bucket || this.defaultBucket;
    const expiresInSeconds = params.expiresInSeconds || 3600;
    const uploadUrl = `https://storage.oncampus.local/${bucket}/${params.key}?uploadIntent=true&expires=${expiresInSeconds}`;

    // Record pre-allocated object in mock storage
    this.objects.set(`${bucket}:${params.key}`, {
      exists: true,
      sizeBytes: params.maxSizeBytes,
      contentType: params.contentType,
    });

    return {
      uploadUrl,
      bucket,
      key: params.key,
      expiresInSeconds,
    };
  }

  async generateDownloadUrl(params: StorageDownloadUrlParams): Promise<string> {
    const bucket = params.bucket || this.defaultBucket;
    const expiresInSeconds = params.expiresInSeconds || 3600;
    return `https://storage.oncampus.local/${bucket}/${params.key}?downloadToken=mock_signed_token&expires=${expiresInSeconds}`;
  }

  async deleteObject(params: { bucket?: string; key: string }): Promise<void> {
    const bucket = params.bucket || this.defaultBucket;
    this.objects.delete(`${bucket}:${params.key}`);
  }

  async headObject(params: {
    bucket?: string;
    key: string;
  }): Promise<StorageObjectMetadata | null> {
    const bucket = params.bucket || this.defaultBucket;
    return this.objects.get(`${bucket}:${params.key}`) || null;
  }

  async putObject(params: {
    bucket?: string;
    key: string;
    data: Buffer;
    contentType?: string;
  }): Promise<void> {
    const bucket = params.bucket || this.defaultBucket;
    this.objects.set(`${bucket}:${params.key}`, {
      exists: true,
      sizeBytes: params.data.length,
      contentType: params.contentType,
      data: params.data,
    });
  }

  async getObject(params: {
    bucket?: string;
    key: string;
  }): Promise<{ data: Buffer; contentType: string } | null> {
    const bucket = params.bucket || this.defaultBucket;
    const obj = this.objects.get(`${bucket}:${params.key}`);
    if (!obj || !obj.exists) return null;
    return {
      data: obj.data || Buffer.from(''),
      contentType: obj.contentType || 'image/jpeg',
    };
  }
}
