import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const SESSION_COOKIE_NAME = 'brewspace_session';
export const SESSION_INACTIVITY_LIMIT_MINUTES = 30;

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
  sessionId: string;
}

/**
 * SHA-256 hash helper for raw session tokens before database persistence/lookup
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a cryptographically secure random session token (32 bytes -> 64 hex chars)
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Reads and verifies the current session from incoming cookies.
 * - Rejects expired sessions (and removes them from database)
 * - Updates expires_at with sliding window (30 minutes from now) when active
 * - Returns user data with role for authorization (e.g. Admin modules)
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);

  const selectQuery = `
    SELECT 
      s.id AS session_id,
      (s.expires_at <= NOW()) AS is_expired,
      u.id AS user_id,
      u.username,
      u.name,
      u.email,
      u.role,
      u.is_active
    FROM auth_app.sessions s
    JOIN auth_app.users u ON u.id = s.user_id
    WHERE s.token_hash = $1
    LIMIT 1;
  `;

  const result = await query(selectQuery, [tokenHash]);

  if (result.rowCount === 0) {
    return null;
  }

  const row = result.rows[0];

  // Check database-evaluated expiry and account active status
  if (row.is_expired || !row.is_active) {
    await query('DELETE FROM auth_app.sessions WHERE id = $1;', [row.session_id]);
    return null;
  }

  // Sliding session window: extend expires_at only if still valid
  const extended = await query(
    `UPDATE auth_app.sessions 
     SET expires_at = NOW() + make_interval(mins => $2)
     WHERE id = $1 AND expires_at > NOW()
     RETURNING id;`,
    [row.session_id, SESSION_INACTIVITY_LIMIT_MINUTES]
  );

  if (extended.rowCount === 0) {
    return null;
  }

  return {
    id: String(row.user_id),
    username: row.username,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    sessionId: String(row.session_id),
  };
}

/**
 * Standard JSON error helper for API routes.
 */
export function apiError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function isMatchingOriginUrl(rawUrl: string, expectedHost: string): boolean {
  if (!rawUrl || rawUrl === 'null') {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

/**
 * Strict fail-closed CSRF / Same-Origin check for state-changing requests.
 * Requires Origin/Referer matching the request Host (or Sec-Fetch-Site: same-origin).
 */
export function verifySameOrigin(req: NextRequest): NextResponse | null {
  const secFetchSite = req.headers.get('sec-fetch-site')?.trim().toLowerCase() ?? null;
  if (secFetchSite === 'cross-site') {
    return apiError(403, 'CSRF_FORBIDDEN', 'Permintaan lintas situs ditolak');
  }

  const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const host = rawHost?.split(',')[0].trim().toLowerCase();
  if (!host) {
    return apiError(403, 'CSRF_FORBIDDEN', 'Header Host tidak valid');
  }

  const origin = req.headers.get('origin')?.trim();
  if (origin) {
    if (!isMatchingOriginUrl(origin, host)) {
      return apiError(403, 'CSRF_FORBIDDEN', 'Origin tidak valid');
    }
    return null;
  }

  const referer = req.headers.get('referer')?.trim();
  if (referer) {
    if (!isMatchingOriginUrl(referer, host)) {
      return apiError(403, 'CSRF_FORBIDDEN', 'Referer tidak valid');
    }
    return null;
  }

  if (secFetchSite === 'same-origin') {
    return null;
  }

  return apiError(403, 'CSRF_FORBIDDEN', 'Header Origin atau Referer wajib disertakan');
}

type AuthResult =
  | { user: SessionUser; response?: never }
  | { user?: never; response: NextResponse };

/**
 * Enforces an authenticated session on server-side routes (deny by default).
 */
export async function requireAuth(): Promise<AuthResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      response: apiError(401, 'UNAUTHORIZED', 'Unauthorized: Silakan login terlebih dahulu'),
    };
  }
  return { user };
}

/**
 * Enforces an authenticated Admin session on server-side routes.
 */
export async function requireAdmin(): Promise<AuthResult> {
  const auth = await requireAuth();
  if (auth.response) {
    return auth;
  }
  if (auth.user.role !== 'admin') {
    return {
      response: apiError(403, 'FORBIDDEN', 'Forbidden: Akses hanya untuk Admin'),
    };
  }
  return auth;
}

