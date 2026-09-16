import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return supabaseResponse;
  }

  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    });

    // Refresh auth token if necessary
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const email = user?.email?.toLowerCase().trim() || '';
    const isAmritaDomain =
      email.endsWith('@am.students.amrita.edu') ||
      email.endsWith('.amrita.edu') ||
      email === 'amrita.edu';
    const hasCampusCookie = request.cookies.get('oncampus_campus_verified')?.value === 'true';
    const isCampusVerified = isAmritaDomain || user?.user_metadata?.campus_verified === true || hasCampusCookie;

    // Protected routes requiring active session
    const isProtectedRoute =
      request.nextUrl.pathname.startsWith('/dashboard') ||
      request.nextUrl.pathname.startsWith('/change-password') ||
      request.nextUrl.pathname.startsWith('/profile') ||
      request.nextUrl.pathname.startsWith('/reports') ||
      request.nextUrl.pathname.startsWith('/alerts');

    const isDevPreview =
      process.env.NODE_ENV === 'development' &&
      request.cookies.get('oncampus_dev_preview')?.value === 'true';

    if (!user && !isDevPreview && isProtectedRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('next', request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Authenticated users whose campus email is NOT verified attempting to access protected routes
    if (user && isProtectedRoute && !isCampusVerified) {
      const verifyUrl = request.nextUrl.clone();
      verifyUrl.pathname = '/verify-student-email';
      return NextResponse.redirect(verifyUrl);
    }

    // Authenticated and verified users visiting /login, /signup, or /verify-student-email go directly to /dashboard
    if (
      user &&
      isCampusVerified &&
      (request.nextUrl.pathname === '/login' ||
        request.nextUrl.pathname === '/signup' ||
        request.nextUrl.pathname === '/verify-student-email')
    ) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = '/dashboard';
      return NextResponse.redirect(dashboardUrl);
    }

    // Unauthenticated users visiting /verify-student-email go to /login
    if (!user && request.nextUrl.pathname === '/verify-student-email') {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }
  } catch (error) {
    console.error('Next.js Supabase middleware session check error:', error);
    const isProtectedRoute =
      request.nextUrl.pathname.startsWith('/dashboard') ||
      request.nextUrl.pathname.startsWith('/change-password') ||
      request.nextUrl.pathname.startsWith('/profile') ||
      request.nextUrl.pathname.startsWith('/reports');

    if (isProtectedRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }
  }

  return supabaseResponse;
}
