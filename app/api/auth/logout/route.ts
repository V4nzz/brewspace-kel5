import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashSessionToken, SESSION_COOKIE_NAME, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  // 1. If no session cookie exists -> 401 Unauthorized
  if (!rawToken) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Sesi tidak valid atau telah berakhir',
        },
      },
      { status: 401 }
    );
  }

  const tokenHash = hashSessionToken(rawToken);
  const ipAddress = getClientIp(req);
  const userAgent = req.headers.get('user-agent') || null;

  try {
    // 2. Delete session from auth_app.sessions and fetch username for audit log
    const result = await query(
      `WITH deleted AS (
         DELETE FROM auth_app.sessions
         WHERE token_hash = $1
         RETURNING id, user_id
       )
       SELECT d.id, d.user_id, u.username
       FROM deleted d
       LEFT JOIN auth_app.users u ON u.id = d.user_id;`,
      [tokenHash]
    );

    // If session token not found in database -> 401 Unauthorized
    if (result.rowCount === 0) {
      const response = NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Sesi tidak valid atau telah berakhir',
          },
        },
        { status: 401 }
      );
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }

    const sessionRow = result.rows[0];
    await recordAuditLog({
      userId: sessionRow.user_id,
      identifier: sessionRow.username ?? String(sessionRow.user_id),
      action: 'LOGOUT',
      ipAddress,
      userAgent,
      targetType: 'SESSION',
      targetId: String(sessionRow.id),
    });

    // 3. Return 204 No Content and clear session cookie
    const response = new NextResponse(null, { status: 204 });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err: unknown) {
    console.error('[Logout API Error]:', err);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Terjadi kesalahan internal saat memproses logout',
        },
      },
      { status: 500 }
    );
  }
}
