import { Kysely, sql } from 'kysely';
import crypto from 'node:crypto';
import { Database } from '../db/types.js';
import { getDb } from '../db/client.js';

export interface IdempotentResult<T> {
  status: number;
  payload: T;
  isCached?: boolean;
}

export class IdempotencyService {
  constructor(private customDb?: Kysely<Database> | null) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  static computeFingerprint(userId: string, method: string, path: string, body?: unknown): string {
    const raw = `${userId}:${method.toUpperCase()}:${path}:${body ? JSON.stringify(body) : ''}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  async execute<T>(
    userId: string,
    idempotencyKey: string | undefined,
    fingerprint: string,
    operation: () => Promise<{ status: number; payload: T }>,
  ): Promise<IdempotentResult<T>> {
    if (!idempotencyKey || !idempotencyKey.trim()) {
      const result = await operation();
      return { status: result.status, payload: result.payload, isCached: false };
    }

    const trimmedKey = idempotencyKey.trim();

    // 1. Check existing record
    const existing = await this.db
      .selectFrom('idempotency_records')
      .where('key', '=', trimmedKey)
      .where('user_id', '=', userId)
      .selectAll()
      .executeTakeFirst();

    if (existing) {
      const now = new Date();
      if (existing.expires_at > now) {
        const stored = existing.response_payload as { fingerprint?: string; data?: T };

        if (stored && stored.fingerprint && stored.fingerprint !== fingerprint) {
          const err = new Error(
            'Idempotency key has already been used with a different request payload.',
          ) as Error & { statusCode?: number; code?: string };
          err.statusCode = 409;
          err.code = 'IDEMPOTENCY_KEY_REUSE_MISMATCH';
          throw err;
        }

        return {
          status: existing.response_status,
          payload: (stored?.data ?? stored) as T,
          isCached: true,
        };
      }
    }

    // 2. Execute operation
    const result = await operation();

    // 3. Store idempotency record (24-hour expiration)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const storedPayload = {
      fingerprint,
      data: result.payload,
    };

    await this.db
      .insertInto('idempotency_records')
      .values({
        key: trimmedKey,
        user_id: userId,
        response_status: result.status,
        response_payload: sql`${JSON.stringify(storedPayload)}::jsonb`,
        expires_at: expiresAt,
      })
      .onConflict((oc) =>
        oc.column('key').doUpdateSet({
          user_id: userId,
          response_status: result.status,
          response_payload: sql`${JSON.stringify(storedPayload)}::jsonb`,
          expires_at: expiresAt,
        }),
      )
      .execute();

    return {
      status: result.status,
      payload: result.payload,
      isCached: false,
    };
  }
}
