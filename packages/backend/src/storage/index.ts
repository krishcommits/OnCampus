import { StorageProvider } from './types.js';
import { MockStorageProvider } from './mock-storage-provider.js';
import { SupabaseStorageProvider } from './supabase-storage-provider.js';
import { EnvConfig } from '../config/index.js';

export * from './types.js';
export * from './mock-storage-provider.js';
export * from './supabase-storage-provider.js';

let customStorageProvider: StorageProvider | null = null;

export function setCustomStorageProvider(provider: StorageProvider | null): void {
  customStorageProvider = provider;
}

export function getStorageProvider(config?: EnvConfig): StorageProvider {
  if (customStorageProvider) {
    return customStorageProvider;
  }
  if (config?.STORAGE_PROVIDER_TYPE === 'supabase') {
    if (!config.SUPABASE_URL || !config.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured when STORAGE_PROVIDER_TYPE is supabase',
      );
    }
    return new SupabaseStorageProvider({
      supabaseUrl: config.SUPABASE_URL,
      supabaseServiceRoleKey: config.SUPABASE_SERVICE_ROLE_KEY,
      defaultBucket: config.SUPABASE_STORAGE_BUCKET,
    });
  }
  // Default to mock storage provider for local dev and offline tests
  return new MockStorageProvider();
}
