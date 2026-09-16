import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // 1. Handle OAuth cancellation / provider errors
  const oauthError = searchParams.get('error') || searchParams.get('error_code');
  if (oauthError) {
    const errorRedirect = request.nextUrl.clone();
    errorRedirect.pathname = '/login';
    if (oauthError === 'access_denied') {
      errorRedirect.searchParams.set('error', 'oauth_cancelled');
    } else {
      errorRedirect.searchParams.set('error', 'oauth_failed');
      const desc = searchParams.get('error_description');
      if (desc) errorRedirect.searchParams.set('message', desc);
    }
    return NextResponse.redirect(errorRedirect);
  }

  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next') ?? '/dashboard';

  // Safe redirect URL sanitization (prevent open redirects)
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = safeNext;
  redirectTo.searchParams.delete('token_hash');
  redirectTo.searchParams.delete('type');
  redirectTo.searchParams.delete('code');
  redirectTo.searchParams.delete('next');
  redirectTo.searchParams.delete('error');
  redirectTo.searchParams.delete('error_code');
  redirectTo.searchParams.delete('error_description');

  let response = NextResponse.redirect(redirectTo);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    const errorUrl = request.nextUrl.clone();
    errorUrl.pathname = '/login';
    errorUrl.searchParams.set('error', 'configuration_error');
    return NextResponse.redirect(errorUrl);
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.redirect(redirectTo);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return response;
    }
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user && data.session) {
      // Validate campus student email domain
      const email = data.user.email?.toLowerCase().trim() || '';
      const parts = email.split('@');
      const domain = parts.length > 1 ? parts[1] : '';
      const isAllowedAmrita =
        domain === 'am.students.amrita.edu' ||
        domain.endsWith('.amrita.edu') ||
        domain === 'amrita.edu';

      // 1. Direct Amrita Email (Case 1)
      if (isAllowedAmrita) {
        try {
          const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
          await fetch(`${apiBase}/api/v1/auth/oauth-status`, {
            headers: { Authorization: `Bearer ${data.session.access_token}` },
          });
        } catch {
          // Backend sync error is non-fatal; dashboard getMe will retry
        }
        return response;
      }

      // 2. Personal OAuth account (Case 2)
      // Check whether this OAuth identity is already linked to an OnCampus account
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiBase}/api/v1/auth/oauth-status`, {
          headers: { Authorization: `Bearer ${data.session.access_token}` },
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.linked) {
            // Already linked! Directly access dashboard
            return response;
          }
        }
      } catch {
        // Fall through to verify-student-email
      }

      // Not linked: Keep authenticated OAuth session and redirect to verification page
      const verifyRedirect = request.nextUrl.clone();
      verifyRedirect.pathname = '/verify-student-email';
      verifyRedirect.searchParams.delete('token_hash');
      verifyRedirect.searchParams.delete('type');
      verifyRedirect.searchParams.delete('code');
      verifyRedirect.searchParams.delete('next');

      const verifyResponse = NextResponse.redirect(verifyRedirect);
      response.cookies.getAll().forEach((cookie) => {
        verifyResponse.cookies.set(cookie);
      });
      return verifyResponse;
    }
  }

  const errorRedirect = request.nextUrl.clone();
  errorRedirect.pathname = '/login';
  errorRedirect.searchParams.set('error', 'confirmation_failed');
  return NextResponse.redirect(errorRedirect);
}
