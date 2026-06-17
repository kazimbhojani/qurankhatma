'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Surfaced in the SSR function logs; replace with a real error tracker
    // (e.g. Sentry) by reporting `error` here.
    console.error('[App Error]', error);
  }, [error]);

  return (
    <main className="page-shell flex min-h-[80vh] items-center justify-center px-4">
      <Panel className="glass-card flex max-w-md flex-col items-center gap-5 border-none p-10 text-center ring-1 ring-[var(--line)]">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-[var(--font-heading)] text-3xl">Something went wrong</h1>
          <p className="text-sm leading-relaxed text-muted">
            An unexpected error interrupted this page. You can try again, or head back home.
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={reset}>Try again</Button>
          <Link href="/"><Button tone="secondary">Go home</Button></Link>
        </div>
      </Panel>
    </main>
  );
}
