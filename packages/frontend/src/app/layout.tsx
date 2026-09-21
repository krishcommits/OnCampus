import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/auth-context';
import { ThemeProvider } from '../context/theme-context';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.on-campus.me'),
  alternates: {
    canonical: 'https://www.on-campus.me/',
  },
  title: {
    default: 'OnCampus — Operations & Facility Platform',
    template: '%s | OnCampus',
  },
  description:
    'A unified, transparent operations and facility management platform for modern university campuses.',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://www.on-campus.me/',
    siteName: 'OnCampus',
    title: 'OnCampus — Operations & Facility Platform',
    description:
      'A unified, transparent operations and facility management platform for modern university campuses.',
  },
  twitter: {
    card: 'summary',
    title: 'OnCampus — Operations & Facility Platform',
    description:
      'A unified, transparent operations and facility management platform for modern university campuses.',
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: '/favicon.png',
  },
};

const themeInitScript = `
  (function() {
    try {
      var match = document.cookie.match(/oncampus-theme=([^;]+)/);
      var stored = match ? match[1] : null;
      var theme = stored === 'dark' || stored === 'system' ? stored : 'light';
      var resolved = theme;
      if (theme === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-theme', theme);
      if (resolved === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
