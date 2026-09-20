import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { IdentityProvider, AuthUserIdentity, AuthSessionResult } from './types.js';

export interface SupabaseProviderOptions {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey?: string;
}

export class SupabaseIdentityProvider implements IdentityProvider {
  readonly providerName = 'supabase';
  private client: SupabaseClient;
  private adminClient: SupabaseClient | null = null;
  private supabaseUrl: string;
  private supabaseAnonKey: string;

  constructor(options: SupabaseProviderOptions) {
    if (!options.supabaseUrl || !options.supabaseAnonKey) {
      throw new Error(
        'SupabaseIdentityProvider requires both supabaseUrl and supabaseAnonKey to be configured',
      );
    }

    this.supabaseUrl = options.supabaseUrl;
    this.supabaseAnonKey = options.supabaseAnonKey;

    this.client = createClient(options.supabaseUrl, options.supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    if (options.supabaseServiceRoleKey) {
      this.adminClient = createClient(options.supabaseUrl, options.supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
    }
  }

  async register(credentials: { email: string; password: string }): Promise<AuthUserIdentity> {
    const { data, error } = await this.client.auth.signUp({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already registered') || msg.includes('user already exists')) {
        throw new Error('An account with this email address already exists');
      }
      throw new Error(error.message);
    }

    if (!data.user || (Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
      throw new Error('An account with this email address already exists');
    }

    return {
      providerSubjectId: data.user.id,
      email: data.user.email || credentials.email,
      isEmailVerified: !!data.user.email_confirmed_at,
    };
  }

  async authenticate(credentials: { email: string; password: string }): Promise<AuthSessionResult> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error || !data.session || !data.user) {
      const msg = error?.message?.toLowerCase() || '';
      if (msg.includes('email not confirmed')) {
        throw new Error('Please confirm your email address before signing in.');
      }
      throw new Error(error?.message || 'Invalid email or password');
    }

    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresInSeconds: data.session.expires_in || 3600,
      providerSubjectId: data.user.id,
    };
  }

  async verifySession(token: string): Promise<AuthUserIdentity> {
    const { data, error } = await this.client.auth.getUser(token);

    if (error || !data.user) {
      throw new Error(error?.message || 'Invalid or expired session token');
    }

    const metadata = (data.user.user_metadata || {}) as Record<string, unknown>;
    const fullName =
      typeof metadata.full_name === 'string'
        ? metadata.full_name
        : typeof metadata.name === 'string'
          ? metadata.name
          : undefined;

    return {
      providerSubjectId: data.user.id,
      email: data.user.email || '',
      isEmailVerified: !!data.user.email_confirmed_at,
      fullName,
      metadata,
    };
  }

  async revokeSession(token: string): Promise<void> {
    try {
      const client = createClient(this.supabaseUrl, this.supabaseAnonKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      });
      await client.auth.signOut();
    } catch {
      // Best-effort revocation
    }
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email);
    if (error) {
      throw new Error(error.message);
    }
  }

  async resetPassword(params: { token: string; newPassword: string }): Promise<void> {
    const client = createClient(this.supabaseUrl, this.supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${params.token}`,
        },
      },
    });

    const { error } = await client.auth.updateUser({
      password: params.newPassword,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async verifyEmail(token: string): Promise<void> {
    const { error } = await this.client.auth.verifyOtp({
      token_hash: token,
      type: 'email',
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async deleteUser(providerSubjectId: string): Promise<void> {
    if (!this.adminClient) {
      console.warn('Supabase service role key not configured; skipping auth user admin deletion');
      return;
    }
    const { error } = await this.adminClient.auth.admin.deleteUser(providerSubjectId);
    if (error) {
      console.error('Supabase admin deleteUser error:', error);
      throw new Error(error.message);
    }
  }
}
