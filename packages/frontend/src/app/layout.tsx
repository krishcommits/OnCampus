import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/auth-context';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'OnCampus - Operations Platform',
  description: 'Campus operations, issue reporting, and management platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <header
            style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--card)' }}
          >
            <div
              className="container"
              style={{
                padding: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Link href="/" style={{ textDecoration: 'none' }}>
                <h1
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 'bold',
                    color: 'var(--primary)',
                    margin: 0,
                  }}
                >
                  OnCampus
                </h1>
              </Link>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className="badge">Phase 2 Auth Foundation</span>
              </div>
            </div>
          </header>
          <main className="container">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
