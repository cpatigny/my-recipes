import 'server-only';
import { randomUUID } from 'node:crypto';

type Operation = 'auth.config' | 'auth.login' | 'auth.logout' | 'auth.session'
  | 'database.query' | 'photo.read' | 'photo.write';

const reasons = new Set([
  'INVALID_ORIGIN', 'INVALID_EMAIL_OR_PASSWORD', 'EMAIL_NOT_VERIFIED', 'TOO_MANY_REQUESTS',
  'NOT_ADMIN', 'NOT_CONFIGURED', 'AccessDenied', 'NoSuchKey', 'SlowDown', 'TimeoutError',
  'ECONNRESET', 'ETIMEDOUT', '23503', '23505', '40001', 'P1001', 'P1002', 'P2024',
]);

function reasonFor(error: unknown) {
  if (error && typeof error === 'object') {
    const code = 'code' in error ? error.code : undefined;
    if (typeof code === 'string' && reasons.has(code)) return code;
    if (error instanceof Error && reasons.has(error.name)) return error.name;
    if ('status' in error && error.status === 429) return 'TOO_MANY_REQUESTS';
  }
  return 'UNAVAILABLE';
}

// Never serialize the SDK error, request, query, credentials or user input.
export function reportFailure(operation: Operation, error: unknown) {
  if (error instanceof DatabaseFailure) return error.eventId;
  const eventId = randomUUID();
  console.warn(JSON.stringify({ operation, eventId, reason: reasonFor(error) }));
  return eventId;
}

export class DatabaseFailure extends Error {
  readonly eventId: string;
  readonly code: string;

  constructor(error: unknown) {
    const eventId = reportFailure('database.query', error);
    super(`Database query failed (${eventId})`);
    this.eventId = eventId;
    this.code = reasonFor(error);
  }
}

export async function timed<T>(operation: Operation, run: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const result = await run();
  const durationMs = Math.round(performance.now() - start);
  if (durationMs >= 1500) console.warn(JSON.stringify({ operation, reason: 'SLOW', durationMs }));
  return result;
}

export async function authRequest<T extends { error?: unknown }>(
  operation: 'auth.login' | 'auth.logout' | 'auth.session', run: () => Promise<T>,
) {
  try {
    const result = await timed(operation, run);
    if (!result.error) return result;
    reportFailure(operation, result.error);
  } catch (error) {
    reportFailure(operation, error);
  }
  return null;
}
