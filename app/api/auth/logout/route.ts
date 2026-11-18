import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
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

  try {
    // 2. Delete session from auth_app.sessions
    const result = await query(
      `DELETE FROM auth_app.sessions 
       WHERE token_hash = $1 
       RETURNING id, user_id;`,
      [tokenHash]
    );

    // If session token not found in database -> 401 Unauthorized
    if (result.rowCount === 0) {
      // Clear cookie anyway to prevent orphaned cookies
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

    // TODO: [Audit Log Integration Point]
    // In the next phase, insert an audit trail record into public.audit_logs here:
    // { user_id: sessionRow.user_id, action: 'LOGOUT', target_type: 'AUTH', target_id: sessionRow.id }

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

