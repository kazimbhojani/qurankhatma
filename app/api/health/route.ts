import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

// Always run fresh — this is a liveness probe, not a cached page.
export const dynamic = 'force-dynamic';

/**
 * Lightweight health check for uptime monitoring. Exercises the
 * firebase-admin -> Firestore path, which is exactly what broke in the two
 * silent production incidents (missing @opentelemetry/api; expired rules).
 * Point an uptime monitor (Cloud Monitoring, UptimeRobot, etc.) at this URL
 * so the next break pages you instead of a user discovering it.
 */
export async function GET() {
  const startedAt = Date.now();
  try {
    await getAdminDb().collection('khatmas').limit(1).get();
    return NextResponse.json({
      status: 'ok',
      firestore: 'ok',
      latencyMs: Date.now() - startedAt,
      time: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[API/Health] Firestore check failed:', error);
    return NextResponse.json(
      {
        status: 'error',
        firestore: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
        time: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
