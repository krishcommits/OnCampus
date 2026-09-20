import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  StorageProvider,
  StorageUploadIntentParams,
  StorageUploadIntentResult,
  StorageDownloadUrlParams,
  StorageObjectMetadata,
} from './types.js';

export interface SupabaseStorageProviderOptions {
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  defaultBucket?: string;
  client?: SupabaseClient;
}

export class SupabaseStorageProvider implements StorageProvider {
  readonly providerName = 'supabase';
  readonly defaultBucket: string;
  private client: SupabaseClient;

  constructor(options: SupabaseStorageProviderOptions) {
    if (!options.client) {
      if (!options.supabaseUrl || !options.supabaseServiceRoleKey) {
        throw new Error(
          'SupabaseStorageProvider requires both supabaseUrl and supabaseServiceRoleKey to be configured',
        );
      }
      this.client = createClient(options.supabaseUrl, options.supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
    } else {
      this.client = options.client;
    }

    this.defaultBucket = options.defaultBucket || 'oncampus-media';
  }

  async putObject(params: {
    bucket?: string;
    key: string;
    data: Buffer;
    contentType?: string;
  }): Promise<void> {
    const bucket = params.bucket || this.defaultBucket;
    const { error } = await this.client.storage.from(bucket).upload(params.key, params.data, {
      contentType: params.contentType || 'application/octet-stream',
      upsert: true,
    });

    if (error) {
      throw new Error(`Failed to upload object to storage: ${error.message}`);
    }
  }

  async getObject(params: {
    bucket?: string;
    key: string;
  }): Promise<{ data: Buffer; contentType: string } | null> {
    const bucket = params.bucket || this.defaultBucket;
    const { data, error } = await this.client.storage.from(bucket).download(params.key);

    if (error || !data) {
      return null;
    }

    const arrayBuffer = await data.arrayBuffer();
    return {
      data: Buffer.from(arrayBuffer),
      contentType: data.type || 'application/octet-stream',
    };
  }

  async deleteObject(params: { bucket?: string; key: string }): Promise<void> {
    const bucket = params.bucket || this.defaultBucket;
    const { error } = await this.client.storage.from(bucket).remove([params.key]);

    if (error) {
      throw new Error(`Failed to delete object from storage: ${error.message}`);
    }
  }

  async headObject(params: {
    bucket?: string;
    key: string;
  }): Promise<StorageObjectMetadata | null> {
    const bucket = params.bucket || this.defaultBucket;
    const lastSlash = params.key.lastIndexOf('/');
    const dir = lastSlash !== -1 ? params.key.substring(0, lastSlash) : '';
    const name = lastSlash !== -1 ? params.key.substring(lastSlash + 1) : params.key;

    const { data, error } = await this.client.storage.from(bucket).list(dir, {
      search: name,
    });

    if (error || !data) {
      return null;
    }

    const item = data.find((f) => f.name === name);
    if (!item) {
      return null;
    }

    return {
      exists: true,
      sizeBytes: item.metadata?.size,
      contentType: item.metadata?.mimetype,
    };
  }

  async generateUploadUrl(params: StorageUploadIntentParams): Promise<StorageUploadIntentResult> {
    const bucket = params.bucket || this.defaultBucket;
    const expiresInSeconds = params.expiresInSeconds || 3600;

    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUploadUrl(params.key);

    if (error || !data?.signedUrl) {
      throw new Error(`Failed to generate upload URL: ${error?.message || 'Unknown error'}`);
    }

    return {
      uploadUrl: data.signedUrl,
      bucket,
      key: params.key,
      expiresInSeconds,
    };
  }

  async generateDownloadUrl(params: StorageDownloadUrlParams): Promise<string> {
    const bucket = params.bucket || this.defaultBucket;
    const expiresInSeconds = params.expiresInSeconds || 3600;

    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUrl(params.key, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(`Failed to generate download URL: ${error?.message || 'Unknown error'}`);
    }

    return data.signedUrl;
  }
}
