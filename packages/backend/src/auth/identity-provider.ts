import { IdentityProvider } from './types.js';
import { SupabaseIdentityProvider } from './supabase-provider.js';
import { MockIdentityProvider } from './mock-provider.js';
import { EnvConfig } from '../config/index.js';

let identityProviderInstance: IdentityProvider | null = null;

export function createIdentityProvider(config: EnvConfig): IdentityProvider {
  if (config.AUTH_PROVIDER_TYPE === 'mock' || config.NODE_ENV === 'test') {
    return new MockIdentityProvider();
  }

  if (!config.SUPABASE_URL || !config.SUPABASE_ANON_KEY) {
    // Fallback to mock in development if Supabase credentials are not supplied
    if (config.NODE_ENV === 'development') {
      return new MockIdentityProvider();
    }
    throw new Error(
      'SUPABASE_URL and SUPABASE_ANON_KEY must be configured when AUTH_PROVIDER_TYPE is supabase',
    );
  }

  return new SupabaseIdentityProvider({
    supabaseUrl: config.SUPABASE_URL,
    supabaseAnonKey: config.SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: config.SUPABASE_SERVICE_ROLE_KEY,
  });
}

export function getIdentityProvider(config?: EnvConfig): IdentityProvider {
  if (!identityProviderInstance) {
    if (!config) {
      throw new Error('Configuration must be provided to initialize the IdentityProvider');
    }
    identityProviderInstance = createIdentityProvider(config);
  }
  return identityProviderInstance;
}

export function setCustomIdentityProvider(provider: IdentityProvider | null): void {
  identityProviderInstance = provider;
}
