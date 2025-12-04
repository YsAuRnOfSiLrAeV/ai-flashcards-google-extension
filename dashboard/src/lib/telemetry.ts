import dayjs from 'dayjs';
import { query } from './db';

export type TelemetryEvent = {
  userId: string;
  eventType: 'generate' | 'error';
  latencyMs: number;
  status: 'success' | 'error';
  meta?: Record<string, unknown>;
};

export async function logEvent(event: TelemetryEvent) {
  await query(
    `insert into events (user_id, event_type, latency_ms, status, meta, created_at)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      event.userId,
      event.eventType,
      event.latencyMs,
      event.status,
      event.meta ?? {},
      dayjs().toISOString(),
    ],
  );
}