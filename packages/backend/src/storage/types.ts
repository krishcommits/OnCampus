export interface StorageUploadIntentParams {
  bucket?: string;
  key: string;
  contentType: string;
  maxSizeBytes: number;
  expiresInSeconds?: number;
}

export interface StorageUploadIntentResult {
  uploadUrl: string;
  bucket: string;
  key: string;
  expiresInSeconds: number;
}

export interface StorageDownloadUrlParams {
  bucket?: string;
  key: string;
  expiresInSeconds?: number;
}

export interface StorageObjectMetadata {
  exists: boolean;
  sizeBytes?: number;
  contentType?: string;
  sha256Checksum?: string;
  data?: Buffer;
}

export interface StorageProvider {
  readonly providerName: string;
  readonly defaultBucket: string;
  generateUploadUrl(params: StorageUploadIntentParams): Promise<StorageUploadIntentResult>;
  generateDownloadUrl(params: StorageDownloadUrlParams): Promise<string>;
  deleteObject(params: { bucket?: string; key: string }): Promise<void>;
  headObject(params: { bucket?: string; key: string }): Promise<StorageObjectMetadata | null>;
  putObject?(params: {
    bucket?: string;
    key: string;
    data: Buffer;
    contentType?: string;
  }): Promise<void>;
  getObject?(params: {
    bucket?: string;
    key: string;
  }): Promise<{ data: Buffer; contentType: string } | null>;
}
