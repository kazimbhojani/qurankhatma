'use client';

import { useEffect } from 'react';

// Catches errors thrown in the root layout itself (where the normal error.tsx
// boundary can't render). Must include <html>/<body>.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[Global Error]', error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', margin: 0, padding: '1.5rem', textAlign: 'center', background: '#faf7f1', color: '#1c1917' }}>
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Something went wrong</h1>
          <p style={{ color: '#78716c', marginBottom: '1.5rem' }}>
            The app hit an unexpected error. Please try again.
          </p>
          <button
            onClick={reset}
            style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: '9999px', padding: '0.75rem 1.5rem', fontWeight: 600, cursor: 'pointer' }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
