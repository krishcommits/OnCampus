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

      // Check backend linking status and authoritative role
      let resolvedRole: 'ADMIN' | 'STUDENT' | null = null;
      let isLinked = false;

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const res = await fetch(`${apiBase}/api/v1/auth/oauth-status`, {
          headers: { Authorization: `Bearer ${data.session.access_token}` },
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.linked) {
            isLinked = true;
            if (json.data.user?.role === 'ADMIN' || json.data.user?.role === 'STUDENT') {
              resolvedRole = json.data.user.role;
            }
          }
        }
      } catch (err) {
        console.error('Error checking OAuth status in callback:', err);
      }

      // 1. ADMIN user (Case 1)
      if (resolvedRole === 'ADMIN') {
        const adminRedirect = request.nextUrl.clone();
        adminRedirect.pathname = safeNext.startsWith('/admin') ? safeNext : '/admin';
        adminRedirect.searchParams.delete('token_hash');
        adminRedirect.searchParams.delete('type');
        adminRedirect.searchParams.delete('code');
        adminRedirect.searchParams.delete('next');
        adminRedirect.searchParams.delete('error');
        adminRedirect.searchParams.delete('error_code');
        adminRedirect.searchParams.delete('error_description');

        const adminResponse = NextResponse.redirect(adminRedirect);
        response.cookies.getAll().forEach((cookie) => {
          adminResponse.cookies.set(cookie);
        });
        adminResponse.cookies.set('oncampus_user_role', 'ADMIN', { path: '/', sameSite: 'lax', maxAge: 31536000 });
        adminResponse.cookies.set('oncampus_campus_verified', 'true', { path: '/', sameSite: 'lax', maxAge: 31536000 });
        return adminResponse;
      }

      // 2. Verified STUDENT user (Case 2: Amrita domain or already linked)
      if (isLinked || isAllowedAmrita) {
        const studentRedirect = request.nextUrl.clone();
        studentRedirect.pathname = safeNext.startsWith('/admin') ? '/dashboard' : safeNext;
        studentRedirect.searchParams.delete('token_hash');
        studentRedirect.searchParams.delete('type');
        studentRedirect.searchParams.delete('code');
        studentRedirect.searchParams.delete('next');
        studentRedirect.searchParams.delete('error');
        studentRedirect.searchParams.delete('error_code');
        studentRedirect.searchParams.delete('error_description');

        const studentResponse = NextResponse.redirect(studentRedirect);
        response.cookies.getAll().forEach((cookie) => {
          studentResponse.cookies.set(cookie);
        });
        studentResponse.cookies.set('oncampus_user_role', 'STUDENT', { path: '/', sameSite: 'lax', maxAge: 31536000 });
        studentResponse.cookies.set('oncampus_campus_verified', 'true', { path: '/', sameSite: 'lax', maxAge: 31536000 });
        return studentResponse;
      }

      // 3. Unlinked personal OAuth account (Case 3)
      // Keep authenticated OAuth session and redirect to student email verification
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
