import { IdentityProvider, AuthUserIdentity, AuthSessionResult } from './types.js';
import { generateUuidV7 } from '../db/client.js';

interface MockUserRecord {
  id: string; // provider subject ID
  email: string;
  password: string;
  isEmailVerified: boolean;
}

export class MockIdentityProvider implements IdentityProvider {
  readonly providerName = 'mock';
  private users: Map<string, MockUserRecord> = new Map(); // email -> user
  private tokens: Map<string, string> = new Map(); // token -> email
  private resetTokens: Map<string, string> = new Map(); // token -> email
  public deleteFailureError: Error | null = null;

  async register(credentials: { email: string; password: string }): Promise<AuthUserIdentity> {
    const normalizedEmail = credentials.email.toLowerCase().trim();

    if (this.users.has(normalizedEmail)) {
      throw new Error('User already registered in identity provider');
    }

    const userId = generateUuidV7();
    const user: MockUserRecord = {
      id: userId,
      email: normalizedEmail,
      password: credentials.password,
      isEmailVerified: true,
    };

    this.users.set(normalizedEmail, user);

    return {
      providerSubjectId: user.id,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    };
  }

  async authenticate(credentials: { email: string; password: string }): Promise<AuthSessionResult> {
    const normalizedEmail = credentials.email.toLowerCase().trim();
    const user = this.users.get(normalizedEmail);

    if (!user || user.password !== credentials.password) {
      throw new Error('Invalid email or password');
    }

    const token = `mock_token_${generateUuidV7()}`;
    this.tokens.set(token, normalizedEmail);

    return {
      accessToken: token,
      refreshToken: `mock_refresh_${generateUuidV7()}`,
      expiresInSeconds: 3600,
      providerSubjectId: user.id,
    };
  }

  async verifySession(token: string): Promise<AuthUserIdentity> {
    const email = this.tokens.get(token);
    if (!email) {
      throw new Error('Invalid or expired session token');
    }

    const user = this.users.get(email);
    if (!user) {
      throw new Error('User not found');
    }

    return {
      providerSubjectId: user.id,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    };
  }

  async revokeSession(token: string): Promise<void> {
    this.tokens.delete(token);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = this.users.get(normalizedEmail);
    if (user) {
      const resetToken = `reset_${generateUuidV7()}`;
      this.resetTokens.set(resetToken, normalizedEmail);
    }
  }

  async resetPassword(params: { token: string; newPassword: string }): Promise<void> {
    const normalized = params.token.toLowerCase().trim();
    const email =
      this.resetTokens.get(params.token) ||
      (this.users.has(normalized) ? normalized : undefined) ||
      this.tokens.get(params.token);
    if (!email) {
      throw new Error('Invalid or expired password reset token');
    }

    const user = this.users.get(email);
    if (!user) {
      throw new Error('User not found');
    }

    user.password = params.newPassword;
    this.resetTokens.delete(params.token);
  }

  async verifyEmail(token: string): Promise<void> {
    // In mock, any non-empty token validates
    if (!token) {
      throw new Error('Invalid email verification token');
    }
  }

  async deleteUser(providerSubjectId: string): Promise<void> {
    if (this.deleteFailureError) {
      throw this.deleteFailureError;
    }
    for (const [email, user] of this.users.entries()) {
      if (user.id === providerSubjectId) {
        this.users.delete(email);
        for (const [token, tokenEmail] of this.tokens.entries()) {
          if (tokenEmail === email) {
            this.tokens.delete(token);
          }
        }
        break;
      }
    }
  }

  // Test helper
  createMockToken(user: { email: string; providerSubjectId: string; fullName?: string }): string {
    const normalizedEmail = user.email.toLowerCase().trim();
    this.users.set(normalizedEmail, {
      id: user.providerSubjectId,
      email: normalizedEmail,
      password: 'mock_password',
      isEmailVerified: true,
    });
    const token = `mock_token_${user.providerSubjectId}`;
    this.tokens.set(token, normalizedEmail);
    return token;
  }

  clear(): void {
    this.users.clear();
    this.tokens.clear();
    this.resetTokens.clear();
    this.deleteFailureError = null;
  }
}
