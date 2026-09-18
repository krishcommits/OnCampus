/**
 * UI Utility Functions
 */

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return 'Recently';
  }
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Invalid date';
  }
}

export interface BackRouter {
  back: () => void;
  push: (url: string) => void;
}

/**
 * Safely executes browser back navigation if usable history exists,
 * otherwise navigates to the provided fallback URL.
 */
export function safeAuthBack(router: BackRouter, fallbackUrl: string = '/'): void {
  if (typeof window === 'undefined') return;

  const currentPath = window.location.pathname;
  const historyState = window.history.state;

  // Next.js App Router tracks client-side navigation step count in historyState.idx
  const hasHistoryIndex =
    historyState && typeof historyState === 'object' && typeof historyState.idx === 'number'
      ? historyState.idx > 0
      : false;

  // Check if referrer exists from the same origin
  const hasSameOriginReferrer = Boolean(
    document.referrer && document.referrer.startsWith(window.location.origin)
  );

  // If the user has in-app navigation history or came from a page within the same origin:
  if (hasHistoryIndex || hasSameOriginReferrer) {
    router.back();

    // Safety timeout: if after 250ms the browser did not navigate away, fallback safely
    setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname === currentPath) {
        router.push(fallbackUrl);
      }
    }, 250);
    return;
  }

  // If window.history.length > 1 and referrer is present:
  if (window.history.length > 1 && document.referrer !== '') {
    router.back();
    setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname === currentPath) {
        router.push(fallbackUrl);
      }
    }, 250);
    return;
  }

  // Direct open in new tab with no usable history -> safe fallback to landing page
  router.push(fallbackUrl);
}

