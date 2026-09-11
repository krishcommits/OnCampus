import Link from 'next/link';
import { clientConfig } from '../lib/config';

export default function HomePage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2rem 0' }}>
      <div className="card">
        <h2 className="title">{clientConfig.appName} Platform</h2>
        <p className="subtitle">
          Phase 2 Authentication & Authorization Foundation (Supabase Auth + OnCampus PostgreSQL
          RBAC).
        </p>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <Link
            href="/login"
            style={{
              backgroundColor: '#2563eb',
              color: '#fff',
              padding: '0.65rem 1.25rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Sign In
          </Link>
          <Link
            href="/register"
            style={{
              backgroundColor: '#f1f5f9',
              color: '#1e293b',
              border: '1px solid #cbd5e1',
              padding: '0.65rem 1.25rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Student Registration
          </Link>
          <Link
            href="/dashboard"
            style={{
              backgroundColor: '#f1f5f9',
              color: '#1e293b',
              border: '1px solid #cbd5e1',
              padding: '0.65rem 1.25rem',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Protected Dashboard
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
            marginTop: '2rem',
          }}
        >
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Authentication Provider</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              Supabase Auth (GoTrue) credential hashing & session issuance behind IdentityProvider
              interface.
            </p>
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Authorization Engine</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              OnCampus PostgreSQL role tiers (STUDENT, STAFF, ADMIN) and departmental scopes.
            </p>
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Frontend Client</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              Next.js 15 App Router with AuthProvider context and AuthGuard route protection.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
