import 'server-only';
import { query } from '@/lib/db';

export type AuditAction = 'LOGIN_SUCCESS' | 'LOGIN_FAILED';

export interface AuditLogInput {
  userId?: string | number | null;
  identifier: string;
  action: AuditAction;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Record authentication audit events into auth_app.audit_logs.
 * Intentionally excludes passwords, password hashes, and session tokens.
 */
export async function recordAuditLog({
  userId = null,
  identifier,
  action,
  ipAddress = null,
  userAgent = null,
}: AuditLogInput): Promise<void> {
  try {
    await query(
      `INSERT INTO auth_app.audit_logs (user_id, identifier, action, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5);`,
      [userId, identifier, action, ipAddress, userAgent]
    );
  } catch (err) {
    // Do not throw so audit log DB hiccups do not break auth responses;
    // also avoid logging sensitive payload details.
    console.error('[Audit Log Error]: Failed to persist audit log', {
      action,
      identifier,
      error: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}