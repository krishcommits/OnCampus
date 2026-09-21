import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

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

  // Safe redirect URL sanitization (prevent open redirects, prevent landing page redirect)
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
      ? rawNext
      : '/dashboard';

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

  const cookieStore = await cookies();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  let verifiedSession: { access_token: string } | null = null;
  let verifiedUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null =
    null;

  if (token_hash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error && data?.session && data?.user) {
      verifiedSession = data.session;
      verifiedUser = data.user;
    }
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.session && data?.user) {
      verifiedSession = data.session;
      verifiedUser = data.user;
    }
  }

  if (verifiedSession && verifiedUser) {
    // Validate campus student email domain
    const email = verifiedUser.email?.toLowerCase().trim() || '';
    const parts = email.split('@');
    const domain = parts.length > 1 ? parts[1] : '';
    const isAllowedAmrita =
      domain === 'am.students.amrita.edu' ||
      domain.endsWith('.amrita.edu') ||
      domain === 'amrita.edu';

    // Check backend authoritative role & linking status
    let resolvedRole: 'ADMIN' | 'STUDENT' | null = null;
    let isLinked = false;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    // 1. Try getMe first to check existing user & authoritative role
    try {
      const meRes = await fetch(`${apiBase}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${verifiedSession.access_token}` },
      });
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson?.data?.user?.role === 'ADMIN' || meJson?.data?.user?.role === 'STUDENT') {
          resolvedRole = meJson.data.user.role;
          isLinked = true;
        }
      }
    } catch (err) {
      console.error('Error checking /me in callback:', err);
    }

    // 2. Check oauth-status
    if (!resolvedRole) {
      try {
        const res = await fetch(`${apiBase}/api/v1/auth/oauth-status`, {
          headers: { Authorization: `Bearer ${verifiedSession.access_token}` },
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
    }

    // 3. For new signups or Amrita domain, sync student profile if not yet resolved
    if (!resolvedRole && isAllowedAmrita) {
      try {
        const meta = (verifiedUser.user_metadata || {}) as Record<string, string>;
        const syncRes = await fetch(`${apiBase}/api/v1/auth/sync-student`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${verifiedSession.access_token}`,
          },
          body: JSON.stringify({
            accessToken: verifiedSession.access_token,
            providerSubjectId: verifiedUser.id,
            email: verifiedUser.email || '',
            fullName: meta.full_name || meta.name || '',
            institution: meta.institution,
          }),
        });
        if (syncRes.ok) {
          const syncJson = await syncRes.json();
          if (syncJson?.data?.user?.role) {
            resolvedRole = syncJson.data.user.role;
            isLinked = true;
          }
        }
      } catch (err) {
        console.error('Error syncing student in callback:', err);
      }
    }

    // Default to STUDENT if allowed Amrita domain
    if (!resolvedRole && isAllowedAmrita) {
      resolvedRole = 'STUDENT';
    }

    // Case 1: ADMIN user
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

      cookieStore.set('oncampus_user_role', 'ADMIN', {
        path: '/',
        sameSite: 'lax',
        maxAge: 31536000,
      });
      cookieStore.set('oncampus_campus_verified', 'true', {
        path: '/',
        sameSite: 'lax',
        maxAge: 31536000,
      });
      return NextResponse.redirect(adminRedirect);
    }

    // Case 2: Verified STUDENT user
    if (isLinked || isAllowedAmrita || resolvedRole === 'STUDENT') {
      const studentRedirect = request.nextUrl.clone();
      studentRedirect.pathname = safeNext.startsWith('/admin') ? '/dashboard' : safeNext;
      studentRedirect.searchParams.delete('token_hash');
      studentRedirect.searchParams.delete('type');
      studentRedirect.searchParams.delete('code');
      studentRedirect.searchParams.delete('next');
      studentRedirect.searchParams.delete('error');
      studentRedirect.searchParams.delete('error_code');
      studentRedirect.searchParams.delete('error_description');

      cookieStore.set('oncampus_user_role', 'STUDENT', {
        path: '/',
        sameSite: 'lax',
        maxAge: 31536000,
      });
      cookieStore.set('oncampus_campus_verified', 'true', {
        path: '/',
        sameSite: 'lax',
        maxAge: 31536000,
      });
      return NextResponse.redirect(studentRedirect);
    }

    // Case 3: Unlinked personal OAuth account
    const verifyRedirect = request.nextUrl.clone();
    verifyRedirect.pathname = '/verify-student-email';
    verifyRedirect.searchParams.delete('token_hash');
    verifyRedirect.searchParams.delete('type');
    verifyRedirect.searchParams.delete('code');
    verifyRedirect.searchParams.delete('next');

    return NextResponse.redirect(verifyRedirect);
  }

  // If token_hash or code was supplied but exchange failed, redirect to login
  if (token_hash || code) {
    const errorRedirect = request.nextUrl.clone();
    errorRedirect.pathname = '/login';
    errorRedirect.searchParams.set('error', 'confirmation_failed');
    return NextResponse.redirect(errorRedirect);
  }

  // Fallback: If arrived without query code/token_hash, check if client URL has hash fragments
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Verifying session...</title>
  <script>
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('access_token=')) {
      window.location.replace('/auth/confirm' + window.location.search + window.location.hash);
    } else {
      window.location.replace('/login?error=confirmation_failed');
    }
  </script>
</head>
<body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;background:#ffffff;">
  <div style="text-align:center;">
    <div style="font-size:1.5rem;font-weight:800;color:#0f172a;margin-bottom:0.75rem;">OnCampus</div>
    <div style="font-size:0.95rem;color:#64748b;">Completing verification...</div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html' },
  });
}
