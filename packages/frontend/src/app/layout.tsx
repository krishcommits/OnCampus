import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OnCampus - Operations Platform',
  description: 'Campus operations, issue reporting, and management platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--card)' }}>
          <div
            className="container"
            style={{
              padding: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>
              OnCampus
            </h1>
            <span className="badge">Phase 0 Foundation</span>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
