import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { logEvent, TelemetryEvent } from '@/lib/telemetry';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-telemetry-secret');

  if (secret !== env.TELEMETRY_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let payload: Partial<TelemetryEvent>;
  try {
    payload = (await req.json()) as Partial<TelemetryEvent>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (
    typeof payload?.userId !== 'string' ||
    typeof payload?.eventType !== 'string' ||
    typeof payload?.latencyMs !== 'number' ||
    typeof payload?.status !== 'string'
  ) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  try {
    await logEvent({
      userId: payload.userId,
      eventType: payload.eventType as TelemetryEvent['eventType'],
      latencyMs: payload.latencyMs,
      status: payload.status as TelemetryEvent['status'],
      meta: payload.meta,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Telemetry failed', error);
    return NextResponse.json({ error: 'Failed to persist event' }, { status: 500 });
  }
}

