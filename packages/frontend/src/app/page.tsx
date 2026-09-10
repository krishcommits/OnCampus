import { clientConfig } from '../lib/config';

export default function HomePage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="card">
        <h2 className="title">{clientConfig.appName} Foundation</h2>
        <p className="subtitle">Phase 0 workspace initialization successfully established.</p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
            marginTop: '1rem',
          }}
        >
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Frontend Client</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              Next.js 15 App Router (PWA Ready)
            </p>
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Backend API</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              Fastify Modular Monolith (TypeScript)
            </p>
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '1rem' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Shared Package</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>
              Type-safe Zod contracts and DTOs
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
