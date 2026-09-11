import { StorageProvider } from './types.js';
import { MockStorageProvider } from './mock-storage-provider.js';
import { EnvConfig } from '../config/index.js';

export * from './types.js';
export * from './mock-storage-provider.js';

let customStorageProvider: StorageProvider | null = null;

export function setCustomStorageProvider(provider: StorageProvider | null): void {
  customStorageProvider = provider;
}

export function getStorageProvider(_config?: EnvConfig): StorageProvider {
  if (customStorageProvider) {
    return customStorageProvider;
  }
  // Default to mock storage provider for local dev and offline tests
  return new MockStorageProvider();
}
