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
});
