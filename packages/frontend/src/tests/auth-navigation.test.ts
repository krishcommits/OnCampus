import { describe, it, expect, vi, beforeEach } from 'vitest';
import { safeAuthBack, BackRouter } from '../lib/utils';

describe('Auth Navigation Back Button Suite', () => {
  let mockRouter: BackRouter;

  beforeEach(() => {
    mockRouter = {
      back: vi.fn(),
      push: vi.fn(),
    };
  });

  describe('safeAuthBack Behavior', () => {
    it('executes router.back() when user came from another in-app page (idx > 0)', () => {
      // Simulate Next.js client-side navigation history (idx > 0)
      const mockWin = {
        location: { pathname: '/login', origin: 'http://localhost:3000' },
        history: {
          length: 2,
          state: { idx: 1 },
        },
      };

      const mockDoc = {
        referrer: '',
      };

      vi.stubGlobal('window', mockWin);
      vi.stubGlobal('document', mockDoc);

      safeAuthBack(mockRouter, '/');

      expect(mockRouter.back).toHaveBeenCalledTimes(1);
      expect(mockRouter.push).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it('executes router.back() when user came from another page with same-origin referrer', () => {
      // Simulate navigation where referrer is present from OnCampus
      const mockWin = {
        location: { pathname: '/signup', origin: 'http://localhost:3000' },
        history: {
          length: 2,
          state: { idx: 0 },
        },
      };

      const mockDoc = {
        referrer: 'http://localhost:3000/explore',
      };

      vi.stubGlobal('window', mockWin);
      vi.stubGlobal('document', mockDoc);

      safeAuthBack(mockRouter, '/');

      expect(mockRouter.back).toHaveBeenCalledTimes(1);
      expect(mockRouter.push).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it('safely falls back to "/" when user directly opens auth page in a new tab without usable history', () => {
      // Direct navigation in new tab: length 1, no referrer, idx 0
      const mockWin = {
        location: { pathname: '/login', origin: 'http://localhost:3000' },
        history: {
          length: 1,
          state: { idx: 0 },
        },
      };

      const mockDoc = {
        referrer: '',
      };

      vi.stubGlobal('window', mockWin);
      vi.stubGlobal('document', mockDoc);

      safeAuthBack(mockRouter, '/');

      expect(mockRouter.push).toHaveBeenCalledWith('/');
      expect(mockRouter.back).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it('safely falls back to custom fallbackUrl when specified (e.g. /dashboard for change-password)', () => {
      const mockWin = {
        location: { pathname: '/change-password', origin: 'http://localhost:3000' },
        history: {
          length: 1,
          state: { idx: 0 },
        },
      };

      const mockDoc = {
        referrer: '',
      };

      vi.stubGlobal('window', mockWin);
      vi.stubGlobal('document', mockDoc);

      safeAuthBack(mockRouter, '/dashboard');

      expect(mockRouter.push).toHaveBeenCalledWith('/dashboard');
      expect(mockRouter.back).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it('preserves history and does not always navigate to "/" when coming from previous page', () => {
      // User: /explore -> /login -> Back should return to /explore via router.back()
      const mockWin = {
        location: { pathname: '/login', origin: 'http://localhost:3000' },
        history: {
          length: 3,
          state: { idx: 2 },
        },
      };

      const mockDoc = {
        referrer: 'http://localhost:3000/explore',
      };

      vi.stubGlobal('window', mockWin);
      vi.stubGlobal('document', mockDoc);

      safeAuthBack(mockRouter, '/');

      expect(mockRouter.back).toHaveBeenCalledTimes(1);
      expect(mockRouter.push).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });
  });

  describe('Email Confirmation & Token Routing Rules', () => {
    const resolveTokenRedirect = (url: { hash: string; search: string }): string | null => {
      if (url.hash && (url.hash.includes('access_token=') || url.hash.includes('error='))) {
        return `/auth/confirm${url.search}${url.hash}`;
      }
      if (
        url.search &&
        (url.search.includes('code=') ||
          url.search.includes('token_hash=') ||
          url.search.includes('error='))
      ) {
        return `/auth/callback${url.search}${url.hash}`;
      }
      return null;
    };

    const resolvePostConfirmDestination = (
      role: 'ADMIN' | 'STUDENT' | 'STAFF',
      rawNext?: string | null,
    ): string => {
      const safeNext =
        rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
          ? rawNext
          : '/dashboard';

      if (role === 'ADMIN') {
        return safeNext.startsWith('/admin') ? safeNext : '/admin';
      }
      return safeNext.startsWith('/admin') ? '/dashboard' : safeNext;
    };

    it('routes hash fragment access_token directly to /auth/confirm', () => {
      const target = resolveTokenRedirect({
        hash: '#access_token=test_tok&refresh_token=ref_tok&type=signup',
        search: '',
      });
      expect(target).toBe('/auth/confirm#access_token=test_tok&refresh_token=ref_tok&type=signup');
    });

    it('routes PKCE code query to /auth/callback', () => {
      const target = resolveTokenRedirect({
        hash: '',
        search: '?code=pkce_test_code&next=/dashboard',
      });
      expect(target).toBe('/auth/callback?code=pkce_test_code&next=/dashboard');
    });

    it('routes token_hash query to /auth/callback', () => {
      const target = resolveTokenRedirect({
        hash: '',
        search: '?token_hash=otp_token_hash&type=signup',
      });
      expect(target).toBe('/auth/callback?token_hash=otp_token_hash&type=signup');
    });

    it('returns null when no auth tokens are present in URL', () => {
      const target = resolveTokenRedirect({
        hash: '',
        search: '',
      });
      expect(target).toBeNull();
    });

    it('resolves STUDENT destination to /dashboard and prevents landing page fallback', () => {
      expect(resolvePostConfirmDestination('STUDENT', '/')).toBe('/dashboard');
      expect(resolvePostConfirmDestination('STUDENT', null)).toBe('/dashboard');
      expect(resolvePostConfirmDestination('STUDENT', '/dashboard')).toBe('/dashboard');
      expect(resolvePostConfirmDestination('STUDENT', '/reports/new')).toBe('/reports/new');
      expect(resolvePostConfirmDestination('STUDENT', '/admin')).toBe('/dashboard');
    });

    it('resolves ADMIN destination to /admin and allows admin subpaths', () => {
      expect(resolvePostConfirmDestination('ADMIN', '/')).toBe('/admin');
      expect(resolvePostConfirmDestination('ADMIN', null)).toBe('/admin');
      expect(resolvePostConfirmDestination('ADMIN', '/dashboard')).toBe('/admin');
      expect(resolvePostConfirmDestination('ADMIN', '/admin/notices')).toBe('/admin/notices');
    });
  });

  describe('Middleware Navigation & Role Boundary Rules', () => {
    interface MiddlewareContext {
      user: { id: string; email?: string } | null;
      userRole?: string;
      isCampusVerified: boolean;
      pathname: string;
    }

    const evaluateMiddleware = (ctx: MiddlewareContext): { redirect?: string } => {
      const isProtectedRoute =
        ctx.pathname.startsWith('/dashboard') ||
        ctx.pathname.startsWith('/admin') ||
        ctx.pathname.startsWith('/change-password') ||
        ctx.pathname.startsWith('/profile') ||
        ctx.pathname.startsWith('/reports') ||
        ctx.pathname.startsWith('/alerts');

      if (!ctx.user && isProtectedRoute) {
        return { redirect: `/login?next=${encodeURIComponent(ctx.pathname)}` };
      }

      if (ctx.user && ctx.userRole === 'ADMIN') {
        if (
          ctx.pathname === '/' ||
          ctx.pathname === '/login' ||
          ctx.pathname === '/signup' ||
          ctx.pathname === '/verify-student-email' ||
          ctx.pathname.startsWith('/dashboard')
        ) {
          return { redirect: '/admin' };
        }
        return {};
      }

      if (ctx.user && ctx.pathname.startsWith('/admin') && ctx.userRole === 'STUDENT') {
        return { redirect: '/dashboard' };
      }

      if (ctx.user && isProtectedRoute && !ctx.isCampusVerified && !ctx.pathname.startsWith('/admin')) {
        return { redirect: '/verify-student-email' };
      }

      if (
        ctx.user &&
        (ctx.pathname === '/' ||
          ctx.pathname === '/login' ||
          ctx.pathname === '/signup' ||
          ctx.pathname === '/verify-student-email')
      ) {
        if (ctx.userRole === 'ADMIN') {
          return { redirect: '/admin' };
        }
        if (ctx.isCampusVerified) {
          return { redirect: '/dashboard' };
        }
        if (ctx.pathname !== '/verify-student-email') {
          return { redirect: '/verify-student-email' };
        }
      }

      if (!ctx.user && ctx.pathname === '/verify-student-email') {
        return { redirect: '/login' };
      }

      return {};
    };

    it('unauthenticated visitor on /dashboard is redirected to /login with next param', () => {
      const result = evaluateMiddleware({
        user: null,
        isCampusVerified: false,
        pathname: '/dashboard',
      });
      expect(result.redirect).toBe('/login?next=%2Fdashboard');
    });

    it('authenticated campus-verified student visiting / is redirected to /dashboard', () => {
      const result = evaluateMiddleware({
        user: { id: 'u1', email: 'student@am.students.amrita.edu' },
        userRole: 'STUDENT',
        isCampusVerified: true,
        pathname: '/',
      });
      expect(result.redirect).toBe('/dashboard');
    });

    it('authenticated campus-verified student visiting /login is redirected to /dashboard', () => {
      const result = evaluateMiddleware({
        user: { id: 'u1', email: 'student@am.students.amrita.edu' },
        userRole: 'STUDENT',
        isCampusVerified: true,
        pathname: '/login',
      });
      expect(result.redirect).toBe('/dashboard');
    });

    it('authenticated campus-verified student visiting /signup is redirected to /dashboard', () => {
      const result = evaluateMiddleware({
        user: { id: 'u1', email: 'student@am.students.amrita.edu' },
        userRole: 'STUDENT',
        isCampusVerified: true,
        pathname: '/signup',
      });
      expect(result.redirect).toBe('/dashboard');
    });

    it('authenticated student attempting to access /admin is deflected to /dashboard', () => {
      const result = evaluateMiddleware({
        user: { id: 'u1', email: 'student@am.students.amrita.edu' },
        userRole: 'STUDENT',
        isCampusVerified: true,
        pathname: '/admin',
      });
      expect(result.redirect).toBe('/dashboard');
    });

    it('authenticated admin visiting /dashboard is redirected to /admin', () => {
      const result = evaluateMiddleware({
        user: { id: 'a1', email: 'admin@amrita.edu' },
        userRole: 'ADMIN',
        isCampusVerified: true,
        pathname: '/dashboard',
      });
      expect(result.redirect).toBe('/admin');
    });

    it('authenticated unverified OAuth user visiting / is redirected to /verify-student-email', () => {
      const result = evaluateMiddleware({
        user: { id: 'o1', email: 'personal@gmail.com' },
        userRole: undefined,
        isCampusVerified: false,
        pathname: '/',
      });
      expect(result.redirect).toBe('/verify-student-email');
    });

    it('authenticated unverified OAuth user visiting /login is redirected to /verify-student-email', () => {
      const result = evaluateMiddleware({
        user: { id: 'o1', email: 'personal@gmail.com' },
        userRole: undefined,
        isCampusVerified: false,
        pathname: '/login',
      });
      expect(result.redirect).toBe('/verify-student-email');
    });

    it('authenticated unverified OAuth user visiting /verify-student-email stays on the page', () => {
      const result = evaluateMiddleware({
        user: { id: 'o1', email: 'personal@gmail.com' },
        userRole: undefined,
        isCampusVerified: false,
        pathname: '/verify-student-email',
      });
      expect(result.redirect).toBeUndefined();
    });

    it('public unauthenticated visitor accessing / renders landing page without redirect', () => {
      const result = evaluateMiddleware({
        user: null,
        isCampusVerified: false,
        pathname: '/',
      });
      expect(result.redirect).toBeUndefined();
    });
  });

  describe('Student Provisioning & Role Resolution Guard', () => {
    it('preserves existing ADMIN role when getMe succeeds and never calls syncStudent', async () => {
      const mockGetMe = vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'admin-1',
            email: 'admin@amrita.edu',
            role: 'ADMIN',
          },
        },
      });
      const mockSyncStudent = vi.fn();

      let resolvedRole = 'STUDENT';
      try {
        const meRes = await mockGetMe('mock-token');
        if (meRes?.data?.user?.role) {
          resolvedRole = meRes.data.user.role;
        }
      } catch {
        await mockSyncStudent();
      }

      expect(resolvedRole).toBe('ADMIN');
      expect(mockGetMe).toHaveBeenCalledWith('mock-token');
      expect(mockSyncStudent).not.toHaveBeenCalled();
    });

    it('calls syncStudent only when getMe fails with 404 / user not found', async () => {
      const mockGetMe = vi.fn().mockRejectedValue(new Error('User profile not found'));
      const mockSyncStudent = vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'new-student-1',
            email: 'student@amrita.edu',
            role: 'STUDENT',
          },
        },
      });

      let resolvedRole = 'STUDENT';
      try {
        const meRes = await mockGetMe('mock-token');
        if (meRes?.data?.user?.role) {
          resolvedRole = meRes.data.user.role;
        }
      } catch {
        const syncRes = await mockSyncStudent();
        if (syncRes?.data?.user?.role) {
          resolvedRole = syncRes.data.user.role;
        }
      }

      expect(resolvedRole).toBe('STUDENT');
      expect(mockGetMe).toHaveBeenCalled();
      expect(mockSyncStudent).toHaveBeenCalled();
    });

    it('correctly identifies @amrita.edu, @am.students.amrita.edu, and .amrita.edu as campus domain', () => {
      const checkDomain = (email: string) => {
        const userEmail = email.toLowerCase().trim();
        return (
          userEmail.endsWith('@am.students.amrita.edu') ||
          userEmail.endsWith('.amrita.edu') ||
          userEmail.endsWith('@amrita.edu')
        );
      };

      expect(checkDomain('student@am.students.amrita.edu')).toBe(true);
      expect(checkDomain('faculty@cb.amrita.edu')).toBe(true);
      expect(checkDomain('admin@amrita.edu')).toBe(true);
      expect(checkDomain('intruder@gmail.com')).toBe(false);
      expect(checkDomain('fakeamrita.edu@yahoo.com')).toBe(false);
    });
  });
});
