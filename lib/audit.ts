import 'server-only';
import { query } from '@/lib/db';

export type AuditAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'REGISTER'
  | 'REVIEW_CREATE'
  | 'REVIEW_UPDATE'
  | 'REVIEW_DELETE'
  | 'REVIEW_MODERATE'
  | 'CAFE_CREATE'
  | 'CAFE_UPDATE'
  | 'CAFE_DELETE';

export interface AuditLogInput {
  userId?: string | number | null;
  identifier: string;
  action: AuditAction;
  ipAddress?: string | null;
  userAgent?: string | null;
  targetType?: string | null;
  targetId?: string | number | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Record security and moderation audit events into auth_app.audit_logs.
 * Intentionally excludes passwords, password hashes, and session tokens.
 */
export async function recordAuditLog({
  userId = null,
  identifier,
  action,
  ipAddress = null,
  userAgent = null,
  targetType = null,
  targetId = null,
  metadata = null,
}: AuditLogInput): Promise<void> {
  try {
    await query(
      `INSERT INTO auth_app.audit_logs (
         user_id, identifier, action, ip_address, user_agent, target_type, target_id, metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb);`,
      [
        userId,
        identifier,
        action,
        ipAddress,
        userAgent,
        targetType,
        targetId !== null && targetId !== undefined ? String(targetId) : null,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );
  } catch (err) {
    // Do not throw so audit log DB hiccups do not break primary API responses;
    // also avoid logging sensitive payload details.
    console.error('[Audit Log Error]: Failed to persist audit log', {
      action,
      identifier,
      error: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
