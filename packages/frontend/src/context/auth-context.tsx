'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { AuthUser, LoginRequest, RegisterRequest } from '@oncampus/shared';
import { authApi } from '../lib/api-client';
import { createClient } from '../lib/supabase/client';

export interface RegisterPayload extends RegisterRequest {
  institution?: string;
}

export interface RegisterResult {
  requiresEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  signInWithOAuth: (provider?: 'google') => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function createFallbackAuthUser(
  id: string,
  email: string,
  fullName: string,
  institution?: string,
): AuthUser {
  return {
    id,
    email,
    fullName,
    role: 'STUDENT',
    isActive: true,
    studentProfile: {
      studentIdNumber: 'STU-TEMP',
      academicDepartment: institution || null,
      enrollmentYear: new Date().getFullYear(),
      phoneNumber: null,
    },
    staffProfile: null,
    departmentMemberships: [],
    departmentScopes: [],
    createdAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const inFlightRefreshRef = useRef<Promise<AuthUser | null> | null>(null);

  const refreshUser = useCallback(async (): Promise<void> => {
    if (inFlightRefreshRef.current) {
      await inFlightRefreshRef.current;
      return;
    }

    const refreshPromise = (async (): Promise<AuthUser | null> => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const session = sessionData?.session;

        if (sessionError || !session) {
          if (
            process.env.NODE_ENV === 'development' &&
            typeof document !== 'undefined' &&
            document.cookie.includes('oncampus_dev_preview=true')
          ) {
            const devUser: AuthUser = {
              id: '01a096cf-944b-7be1-8c4d-93f5350d7c50',
              email: 'am.sc.u4cse26044@am.students.amrita.edu',
              fullName: 'A S Krishnajith',
              role: 'STUDENT',
              isActive: true,
              studentProfile: {
                studentIdNumber: 'AM.SC.U4CSE26044',
                academicDepartment: 'CSE',
                enrollmentYear: 2026,
                phoneNumber: null,
              },
              staffProfile: null,
              departmentMemberships: [],
              departmentScopes: [],
              createdAt: new Date().toISOString(),
            };
            setUser(devUser);
            return devUser;
          }
          setUser(null);
          return null;
        }

        // 1. Try to retrieve existing OnCampus profile using the access token
        let userProfile: AuthUser | null = null;
        try {
          const res = await authApi.getMe(session.access_token);
          if (res.data?.user) {
            userProfile = res.data.user;
          }
        } catch {
          // Profile does not yet exist in backend (e.g. brand new user)
        }

        if (userProfile) {
          setUser(userProfile);
          if (typeof document !== 'undefined') {
            document.cookie = `oncampus_user_role=${userProfile.role}; Path=/; max-age=31536000; SameSite=Lax`;
            document.cookie = 'oncampus_campus_verified=true; Path=/; max-age=31536000; SameSite=Lax';
          }
          return userProfile;
        }

        // 2. Profile not found in backend: check if authorized campus domain or already linked
        const userEmail = session.user.email?.toLowerCase().trim() || '';
        const isAmritaDomain =
          userEmail.endsWith('@am.students.amrita.edu') ||
          userEmail.endsWith('.amrita.edu') ||
          userEmail.endsWith('@amrita.edu');
        const isCampusVerified =
          isAmritaDomain ||
          session.user.user_metadata?.campus_verified === true ||
          (session.user.app_metadata?.provider === 'email' &&
            !!(session.user.email_confirmed_at || (session.user as unknown as { confirmed_at?: string }).confirmed_at)) ||
          (typeof document !== 'undefined' &&
            document.cookie.includes('oncampus_campus_verified=true'));

        if (!isCampusVerified) {
          try {
            const statusRes = await authApi.checkOAuthStatus(session.access_token);
            if (statusRes.data.linked && statusRes.data.user) {
              const linkedUser = statusRes.data.user;
              setUser(linkedUser);
              if (typeof document !== 'undefined') {
                document.cookie = `oncampus_user_role=${linkedUser.role}; Path=/; max-age=31536000; SameSite=Lax`;
                document.cookie = 'oncampus_campus_verified=true; Path=/; max-age=31536000; SameSite=Lax';
              }
              return linkedUser;
            }
          } catch {
            // Unlinked OAuth user
          }
          // Do NOT sign out the OAuth session, but do NOT set student user either
          setUser(null);
          return null;
        }

        // 3. Campus verified new user: sync student profile (DO NOT call getMe() a second time!)
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) {
          const meta = (userData.user.user_metadata || {}) as Record<string, string>;
          try {
            const synced = await authApi.syncStudent({
              accessToken: session.access_token,
              providerSubjectId: userData.user.id,
              email: userEmail,
              fullName: meta.full_name || meta.name || '',
              institution: meta.institution,
            });
            const syncedUser = synced.data.user;
            setUser(syncedUser);
            if (typeof document !== 'undefined') {
              document.cookie = `oncampus_user_role=${syncedUser.role}; Path=/; max-age=31536000; SameSite=Lax`;
              document.cookie = 'oncampus_campus_verified=true; Path=/; max-age=31536000; SameSite=Lax';
            }
            return syncedUser;
          } catch {
            // Fallback: construct authenticated student from active session
            const fallbackUser = createFallbackAuthUser(
              userData.user.id,
              userEmail,
              meta.full_name || meta.name || userEmail.split('@')[0],
              meta.institution,
            );
            setUser(fallbackUser);
            if (typeof document !== 'undefined') {
              document.cookie = `oncampus_user_role=${fallbackUser.role}; Path=/; max-age=31536000; SameSite=Lax`;
              document.cookie = 'oncampus_campus_verified=true; Path=/; max-age=31536000; SameSite=Lax';
            }
            return fallbackUser;
          }
        } else {
          setUser(null);
          return null;
        }
      } catch {
        setUser(null);
        return null;
      } finally {
        setIsLoading(false);
        inFlightRefreshRef.current = null;
      }
    })();

    inFlightRefreshRef.current = refreshPromise;
    await refreshPromise;
  }, [supabase]);

  useEffect(() => {
    refreshUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setIsLoading(false);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (session) {
          refreshUser();
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshUser, supabase]);

  const login = async (credentials: LoginRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const normalizedEmail = credentials.email.trim().toLowerCase();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: credentials.password,
      });

      if (signInError || !data.session) {
        const msg = signInError?.message?.toLowerCase() || '';
        if (msg.includes('email not confirmed')) {
          const unconfErr = new Error('Please confirm your email address before signing in.');
          setError(unconfErr.message);
          throw unconfErr;
        }
        if (msg.includes('rate limit') || msg.includes('too many requests')) {
          const rateErr = new Error('Too many attempts. Please try again in a few minutes.');
          setError(rateErr.message);
          throw rateErr;
        }
        if (msg.includes('network') || msg.includes('failed to fetch')) {
          const netErr = new Error('Network error: Unable to reach authentication service. Please check your connection.');
          setError(netErr.message);
          throw netErr;
        }
        const credErr = new Error('Invalid email or password.');
        setError(credErr.message);
        throw credErr;
      }

      // Supabase authentication succeeded! Clear any previous errors immediately.
      setError(null);

      // Attempt to fetch or sync profile from OnCampus backend
      let authenticatedUser: AuthUser;
      try {
        const res = await authApi.getMe(data.session.access_token);
        authenticatedUser = res.data.user;
        setUser(authenticatedUser);
      } catch {
        const sbUser = data.session.user;
        const meta = (sbUser.user_metadata || {}) as Record<string, string>;
        try {
          const syncRes = await authApi.syncStudent({
            accessToken: data.session.access_token,
            providerSubjectId: sbUser.id,
            email: sbUser.email || normalizedEmail,
            fullName: meta.full_name || meta.name || '',
            institution: meta.institution,
          });
          authenticatedUser = syncRes.data.user;
          setUser(authenticatedUser);
        } catch {
          // If backend is momentarily offline or profile not yet indexed,
          // DO NOT report invalid credentials! The Supabase session is 100% valid.
          authenticatedUser = createFallbackAuthUser(
            sbUser.id,
            sbUser.email || normalizedEmail,
            meta.full_name || meta.name || normalizedEmail.split('@')[0],
            meta.institution,
          );
          setUser(authenticatedUser);
        }
      }

      if (typeof document !== 'undefined' && authenticatedUser) {
        document.cookie = `oncampus_user_role=${authenticatedUser.role}; Path=/; max-age=31536000; SameSite=Lax`;
        document.cookie = 'oncampus_campus_verified=true; Path=/; max-age=31536000; SameSite=Lax';
      }
      return authenticatedUser;
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      const lower = raw.toLowerCase();
      let userMsg = raw;
      if (lower.includes('failed to fetch') || lower.includes('network')) {
        userMsg = 'Network error: Unable to reach authentication service. Please check your connection.';
      }
      setError(userMsg);
      throw new Error(userMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload): Promise<RegisterResult> => {
    setIsLoading(true);
    setError(null);
    try {
      const normalizedEmail = payload.email.trim().toLowerCase();

      // 1. Register with Supabase Auth with explicit confirmation redirect
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const emailRedirectTo = `${origin}/auth/confirm?next=/dashboard`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: payload.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: payload.fullName.trim(),
            institution: payload.institution,
          },
        },
      });

      if (signUpError) {
        const lower = signUpError.message.toLowerCase();
        if (lower.includes('already registered') || lower.includes('user already exists') || lower.includes('already exists')) {
          const existsErr = new Error('An account with this email already exists. Please sign in.');
          setError(existsErr.message);
          throw existsErr;
        }
        if (lower.includes('rate limit') || lower.includes('too many requests')) {
          const rateErr = new Error('Too many registration attempts. Please try again in a few minutes.');
          setError(rateErr.message);
          throw rateErr;
        }
        if (lower.includes('network') || lower.includes('failed to fetch')) {
          const netErr = new Error('Network error: Unable to reach authentication service. Please check your connection.');
          setError(netErr.message);
          throw netErr;
        }
        if (lower.includes('signups are disabled')) {
          const disErr = new Error(
            'Email signups are currently disabled in Supabase. Please enable "Allow new users to sign up" in your Supabase Dashboard.',
          );
          setError(disErr.message);
          throw disErr;
        }
        setError(signUpError.message);
        throw new Error(signUpError.message);
      }

      if (!data.user || (Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
        const existsErr = new Error('An account with this email already exists. Please sign in.');
        setError(existsErr.message);
        throw existsErr;
      }

      // 2. When email confirmation is enabled, Supabase returns user != null and session == null.
      // This is a 100% successful signup!
      if (!data.session) {
        setError(null);
        return { requiresEmailConfirmation: true };
      }

      // 3. If immediate session exists (e.g. email confirmation disabled), sync student
      try {
        const synced = await authApi.syncStudent({
          accessToken: data.session.access_token,
          providerSubjectId: data.user.id,
          email: normalizedEmail,
          fullName: payload.fullName.trim(),
          institution: payload.institution,
          studentIdNumber: payload.studentIdNumber,
          academicDepartment: payload.academicDepartment,
          enrollmentYear: payload.enrollmentYear,
          phoneNumber: payload.phoneNumber,
        });
        setUser(synced.data.user);
      } catch {
        setUser(
          createFallbackAuthUser(
            data.user.id,
            normalizedEmail,
            payload.fullName.trim(),
            payload.institution,
          ),
        );
      }

      setError(null);
      return { requiresEmailConfirmation: false };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Registration failed';
      const lower = rawMsg.toLowerCase();
      let userMsg = rawMsg;
      if (lower.includes('failed to fetch') || lower.includes('network')) {
        userMsg = 'Network error: Unable to reach authentication service. Please check your connection.';
      }
      setError(userMsg);
      throw new Error(userMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithOAuth = async (_provider: 'google' = 'google') => {
    setIsLoading(true);
    setError(null);
    try {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const redirectTo = `${origin}/auth/callback`;

      const { data, error: oAuthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (oAuthError) {
        throw oAuthError;
      }

      if (data?.url && typeof window !== 'undefined') {
        window.location.href = data.url;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initiate Google sign in.';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (newPassword: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        throw updateError;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update password.';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (typeof document !== 'undefined') {
        document.cookie = 'oncampus_user_role=; Path=/; Max-Age=0; SameSite=Lax';
        document.cookie = 'oncampus_campus_verified=; Path=/; Max-Age=0; SameSite=Lax';
      }
      await supabase.auth.signOut();
      await authApi.logout();
    } catch {
      // Best-effort logout
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        login,
        register,
        logout,
        signInWithOAuth,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
