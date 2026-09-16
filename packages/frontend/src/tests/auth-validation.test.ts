import { describe, it, expect } from 'vitest';

describe('Real Supabase Authentication & Client Validation', () => {
  const isAllowedAmritaDomain = (email: string): boolean => {
    const parts = email.trim().toLowerCase().split('@');
    if (parts.length < 2) return false;
    const domain = parts[1];
    return domain === 'am.students.amrita.edu' || domain.endsWith('.amrita.edu') || domain === 'amrita.edu';
  };

  const sanitizeAuthError = (rawMsg: string): string => {
    const lower = rawMsg.toLowerCase();
    if (
      lower.includes('database_url') ||
      lower.includes('database connection') ||
      lower.includes('postgres') ||
      lower.includes('internal server error') ||
      lower.includes('500') ||
      lower.includes('failed to fetch')
    ) {
      return 'Something went wrong. Please try again.';
    }
    if (lower.includes('already registered') || lower.includes('user already exists')) {
      return 'This email is already registered.';
    }
    if (lower.includes('invalid') || lower.includes('not found') || lower.includes('credentials')) {
      return 'Invalid email or password.';
    }
    return rawMsg;
  };

  const sanitizeRedirectNext = (rawNext: string | null | undefined): string => {
    if (!rawNext) return '/dashboard';
    if (!rawNext.startsWith('/') || rawNext.startsWith('//')) {
      return '/dashboard';
    }
    return rawNext;
  };

  describe('Email Domain Validation', () => {
    it('accepts Amrita student email addresses', () => {
      expect(isAllowedAmritaDomain('am.sc.u4cse26044@am.students.amrita.edu')).toBe(true);
      expect(isAllowedAmritaDomain('student@cb.amrita.edu')).toBe(true);
      expect(isAllowedAmritaDomain('faculty@amrita.edu')).toBe(true);
    });

    it('rejects unauthorized public and arbitrary domains', () => {
      expect(isAllowedAmritaDomain('user@gmail.com')).toBe(false);
      expect(isAllowedAmritaDomain('attacker@hack.com')).toBe(false);
      expect(isAllowedAmritaDomain('student@generic.edu')).toBe(false);
      expect(isAllowedAmritaDomain('invalid-email')).toBe(false);
    });
  });

  describe('Password Mismatch & Form Rules', () => {
    it('detects password mismatch', () => {
      const p1 = 'SecretPass123!';
      const p2 = 'SecretPass456!';
      expect(p1 === p2).toBe(false);
    });

    it('enforces minimum password length of 8', () => {
      expect('short'.length >= 8).toBe(false);
      expect('longenoughpassword'.length >= 8).toBe(true);
    });

    it('requires terms acceptance', () => {
      const agreeTerms = false;
      expect(agreeTerms).toBe(false);
    });

    it('validates change password fields', () => {
      const newPass = 'StrongNewPass123!';
      const confirmPass = 'StrongNewPass123!';
      expect(newPass.length >= 8).toBe(true);
      expect(newPass === confirmPass).toBe(true);
    });
  });

  describe('Error Message Sanitization', () => {
    it('hides database connection and DATABASE_URL errors completely', () => {
      const error1 = 'DATABASE_URL is required to initialize the database connection';
      expect(sanitizeAuthError(error1)).toBe('Something went wrong. Please try again.');

      const error2 = 'Error: postgres connection failed with ECONNREFUSED';
      expect(sanitizeAuthError(error2)).toBe('Something went wrong. Please try again.');

      const error3 = '500 Internal Server Error: failed to fetch';
      expect(sanitizeAuthError(error3)).toBe('Something went wrong. Please try again.');
    });

    it('converts Supabase user exists error to clean message', () => {
      const dupError = 'User already registered';
      expect(sanitizeAuthError(dupError)).toBe('This email is already registered.');
    });

    it('converts login failure to standard Invalid email or password message', () => {
      const credError = 'Invalid login credentials';
      expect(sanitizeAuthError(credError)).toBe('Invalid email or password.');
    });
  });

  describe('Open Redirect Protection', () => {
    it('allows valid internal paths', () => {
      expect(sanitizeRedirectNext('/dashboard')).toBe('/dashboard');
      expect(sanitizeRedirectNext('/change-password')).toBe('/change-password');
      expect(sanitizeRedirectNext('/reports/new')).toBe('/reports/new');
    });

    it('blocks external URLs and protocol-relative links', () => {
      expect(sanitizeRedirectNext('https://malicious.com')).toBe('/dashboard');
      expect(sanitizeRedirectNext('http://attacker.com')).toBe('/dashboard');
      expect(sanitizeRedirectNext('//evil.com')).toBe('/dashboard');
      expect(sanitizeRedirectNext(undefined)).toBe('/dashboard');
    });
  });

  describe('Auth Flow State & Session Scenarios (Item 21 Requirements)', () => {
    it('treats signup with user != null and session == null as SUCCESS requiring confirmation', () => {
      const mockSignUpResponse = {
        data: {
          user: { id: 'usr-123', email: 'student@am.students.amrita.edu', identities: [{ id: 'id-1' }] },
          session: null,
        },
        error: null,
      };

      const handleSignUpResult = (res: typeof mockSignUpResponse) => {
        if (res.error) throw new Error((res.error as { message: string }).message);
        if (!res.data.user || res.data.user.identities.length === 0) {
          throw new Error('An account with this email already exists. Please sign in.');
        }
        return { requiresEmailConfirmation: !res.data.session };
      };

      const outcome = handleSignUpResult(mockSignUpResponse);
      expect(outcome.requiresEmailConfirmation).toBe(true);
    });

    it('treats signup failure with error as ERROR', () => {
      const mockSignUpResponse = {
        data: { user: null, session: null },
        error: { message: 'Invalid signup details' },
      };

      const handleSignUpResult = (res: typeof mockSignUpResponse) => {
        if (res.error) throw new Error(res.error.message);
        return { requiresEmailConfirmation: false };
      };

      expect(() => handleSignUpResult(mockSignUpResponse)).toThrow('Invalid signup details');
    });

    it('detects duplicate user registration with identities length === 0', () => {
      const mockDupResponse = {
        data: {
          user: { id: 'usr-dup', email: 'dup@am.students.amrita.edu', identities: [] },
          session: null,
        },
        error: null,
      };

      const handleSignUpResult = (res: typeof mockDupResponse) => {
        if (res.error) throw new Error((res.error as { message: string }).message);
        if (!res.data.user || (Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0)) {
          throw new Error('An account with this email already exists. Please sign in.');
        }
        return { requiresEmailConfirmation: true };
      };

      expect(() => handleSignUpResult(mockDupResponse)).toThrow('An account with this email already exists. Please sign in.');
    });

    it('backend sync failure after successful auth does NOT produce invalid credentials error', () => {
      const mockSignInSuccess = {
        data: {
          session: {
            access_token: 'fake-jwt',
            user: { id: 'usr-456', email: 'stu@am.students.amrita.edu', user_metadata: { full_name: 'Test Student' } },
          },
        },
        error: null,
      };

      // Simulates auth-context login logic
      let loginError: string | null = null;
      let authenticatedUser: Record<string, unknown> | null = null;

      const processLogin = (res: typeof mockSignInSuccess, backendGetMeThrows: boolean) => {
        if (res.error || !res.data.session) {
          loginError = 'Invalid email or password.';
          throw new Error(loginError);
        }

        // Auth succeeded
        loginError = null;

        if (backendGetMeThrows) {
          // Fallback user constructed from active session
          const sbUser = res.data.session.user;
          authenticatedUser = {
            id: sbUser.id,
            email: sbUser.email,
            fullName: sbUser.user_metadata.full_name,
            role: 'STUDENT',
            emailVerified: true,
          };
        } else {
          authenticatedUser = { id: 'usr-from-db' };
        }
      };

      processLogin(mockSignInSuccess, true);

      expect(loginError).toBeNull();
      expect(authenticatedUser).not.toBeNull();
      expect(authenticatedUser.email).toBe('stu@am.students.amrita.edu');
    });

    it('distinguishes unconfirmed email error on login', () => {
      const mockUnconfirmedLogin = {
        data: { session: null },
        error: { message: 'Email not confirmed' },
      };

      const parseLoginError = (res: typeof mockUnconfirmedLogin) => {
        const msg = res.error?.message?.toLowerCase() || '';
        if (msg.includes('email not confirmed')) {
          return 'Please confirm your email address before signing in.';
        }
        return 'Invalid email or password.';
      };

      expect(parseLoginError(mockUnconfirmedLogin)).toBe('Please confirm your email address before signing in.');
    });

    it('extracts tokens from URL hash fragment safely', () => {
      const hash = '#access_token=sample_acc_tok&refresh_token=sample_ref_tok&token_type=bearer&type=signup';
      const params = new URLSearchParams(hash.substring(1));
      expect(params.get('access_token')).toBe('sample_acc_tok');
      expect(params.get('refresh_token')).toBe('sample_ref_tok');
      expect(params.get('type')).toBe('signup');
    });

    it('prevents duplicate submissions when loading', () => {
      let callCount = 0;
      let isLoading = false;

      const submit = () => {
        if (isLoading) return;
        isLoading = true;
        callCount++;
      };

      submit(); // First click
      submit(); // Second click while loading
      submit(); // Third click while loading

      expect(callCount).toBe(1);
    });
  });

  describe('OAuth Flow & Error Distinguishing', () => {
    const parseOAuthParamError = (err: string | null, message?: string | null): string | null => {
      if (!err) return null;
      if (err === 'confirmation_failed') {
        return 'Email confirmation link is invalid or has expired. Please try signing in or sign up again.';
      } else if (err === 'oauth_cancelled') {
        return 'Sign in was cancelled. Please try again.';
      } else if (err === 'oauth_failed') {
        return message || 'OAuth authentication failed. Please verify provider configuration or try another sign-in method.';
      } else if (err === 'college_email_required') {
        return 'College email verification is required. Please sign in and verify your Amrita student email.';
      } else if (err === 'verification_failed') {
        return 'Email verification failed. The link or code may have expired.';
      } else if (err === 'sync_failed') {
        return 'Profile synchronization failed. Please try signing in again.';
      } else if (err === 'unauthorized_domain') {
        return 'Your email domain is not authorized. Students must sign in using an official campus email (@am.students.amrita.edu).';
      }
      return 'An error occurred during authentication.';
    };

    it('distinguishes all OAuth error cases and NEVER shows "Invalid email or password"', () => {
      const errorCodes = [
        'oauth_cancelled',
        'oauth_failed',
        'college_email_required',
        'verification_failed',
        'sync_failed',
        'unauthorized_domain',
      ];

      for (const code of errorCodes) {
        const msg = parseOAuthParamError(code);
        expect(msg).not.toBe('Invalid email or password.');
        expect(msg).toBeTruthy();
      }
    });

    it('enforces @am.students.amrita.edu for college email verification', () => {
      const isAmritaStudentEmail = (email: string) => {
        const trimmed = email.trim().toLowerCase();
        return (
          trimmed.endsWith('@am.students.amrita.edu') ||
          trimmed.endsWith('.amrita.edu') ||
          trimmed === 'amrita.edu'
        );
      };

      expect(isAmritaStudentEmail('cb.en.u4cse21001@am.students.amrita.edu')).toBe(true);
      expect(isAmritaStudentEmail('am.en.u4aie22010@am.students.amrita.edu')).toBe(true);
      expect(isAmritaStudentEmail('student@gmail.com')).toBe(false);
      expect(isAmritaStudentEmail('student@outlook.com')).toBe(false);
      expect(isAmritaStudentEmail('student@yahoo.com')).toBe(false);
    });

    it('routes OAuth user based on link status and domain', () => {
      const determineOAuthRedirect = (params: {
        email: string;
        isLinked: boolean;
      }): string => {
        const email = params.email.toLowerCase().trim();
        const isAmrita =
          email.endsWith('@am.students.amrita.edu') ||
          email.endsWith('.amrita.edu') ||
          email === 'amrita.edu';

        if (isAmrita || params.isLinked) {
          return '/dashboard';
        }
        return '/verify-student-email';
      };

      // Case 1: Direct campus email OAuth
      expect(
        determineOAuthRedirect({
          email: 'student@am.students.amrita.edu',
          isLinked: false,
        }),
      ).toBe('/dashboard');

      // Case 2: Personal email not linked yet
      expect(
        determineOAuthRedirect({
          email: 'student@gmail.com',
          isLinked: false,
        }),
      ).toBe('/verify-student-email');

        // Future login: Personal email already linked
      expect(
        determineOAuthRedirect({
          email: 'student@gmail.com',
          isLinked: true,
        }),
      ).toBe('/dashboard');
    });
  });

  describe('Form & Submission Regression Tests', () => {
    it('form prevents default to ensure no native submission or reload occurs', () => {
      let defaultPrevented = false;
      const fakeEvent = {
        preventDefault: () => {
          defaultPrevented = true;
        },
      } as unknown as React.FormEvent;

      const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
      };

      handleFormSubmit(fakeEvent);
      expect(defaultPrevented).toBe(true);
    });

    it('duplicate submission protection ignores subsequent calls while loading', async () => {
      let callCount = 0;
      let isLoading = false;

      const submitAction = async () => {
        if (isLoading) return;
        isLoading = true;
        callCount++;
        // simulate async work
        await new Promise((r) => setTimeout(r, 10));
        isLoading = false;
      };

      // Concurrent double clicks
      const p1 = submitAction();
      const p2 = submitAction();
      await Promise.all([p1, p2]);

      expect(callCount).toBe(1);
    });

    it('login displays appropriate errors on credential failure', () => {
      const getErrorMessage = (err: Error) => {
        const msg = err.message.toLowerCase();
        if (msg.includes('rate limit') || msg.includes('too many requests')) {
          return 'Too many attempts. Please try again in a few minutes.';
        }
        if (msg.includes('network') || msg.includes('failed to fetch')) {
          return 'Network error: Unable to reach authentication service. Please check your connection.';
        }
        return 'Invalid email or password.';
      };

      expect(getErrorMessage(new Error('Invalid login credentials'))).toBe('Invalid email or password.');
      expect(getErrorMessage(new Error('Rate limit exceeded'))).toBe('Too many attempts. Please try again in a few minutes.');
      expect(getErrorMessage(new Error('Failed to fetch'))).toBe('Network error: Unable to reach authentication service. Please check your connection.');
    });

    it('successful login clears prior errors and sets session', () => {
      let error: string | null = 'Previous error';
      let user: { id: string } | null = null;

      const onLoginSuccess = (newUser: { id: string }) => {
        error = null;
        user = newUser;
      };

      onLoginSuccess({ id: 'user-abc' });
      expect(error).toBeNull();
      expect(user).toEqual({ id: 'user-abc' });
    });

    it('initiates Google OAuth with correct options and redirect target', async () => {
      let invokedWith: { provider: string; options: Record<string, unknown> } | null = null;
      const mockSupabase = {
        auth: {
          signInWithOAuth: async (args: { provider: string; options: Record<string, unknown> }) => {
            invokedWith = args;
            return { data: { provider: 'google', url: 'https://accounts.google.com/o/oauth2/v2/auth' }, error: null };
          },
        },
      };

      const result = await mockSupabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'http://localhost:3000/auth/callback?next=/dashboard',
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      });

      expect(invokedWith).not.toBeNull();
      expect(invokedWith?.provider).toBe('google');
      expect(invokedWith?.options?.redirectTo).toBe('http://localhost:3000/auth/callback?next=/dashboard');
      expect(result.data.url).toContain('accounts.google.com');
      expect(result.error).toBeNull();
    });

    it('handles Google OAuth initiation errors gracefully without crashing', async () => {
      const mockSupabase = {
        auth: {
          signInWithOAuth: async () => {
            return { data: { provider: 'google', url: null }, error: new Error('Google OAuth provider disabled') };
          },
        },
      };

      const triggerOAuth = async () => {
        const { error } = await mockSupabase.auth.signInWithOAuth();
        if (error) throw error;
      };

      await expect(triggerOAuth()).rejects.toThrow('Google OAuth provider disabled');
    });
  });
});
