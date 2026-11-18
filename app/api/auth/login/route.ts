import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { query } from '@/lib/db';
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_INACTIVITY_LIMIT_MINUTES,
} from '@/lib/auth';

interface LoginRequestBody {
  username?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  let body: LoginRequestBody;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be a valid JSON object',
        },
      },
      { status: 422 }
    );
  }

  const { username, password } = body;

  // Validation: check empty/invalid type
  if (!username || typeof username !== 'string' || !password || typeof password !== 'string') {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Username atau password salah',
        },
      },
      { status: 401 }
    );
  }

  const sanitizedUsername = username.trim();

  // TODO: [Rate Limiter Integration Point]
  // In the next phase, attach IP and username attempt rate limiting here before database lookup
  // to mitigate brute-force credential stuffing attacks.

  try {
    // 1. Fetch user by username from auth_app.users
    const userResult = await query(
      `SELECT id, username, name, email, password_hash, role, is_active 
       FROM auth_app.users 
       WHERE username = $1 
       LIMIT 1;`,
      [sanitizedUsername]
    );

    // If user does not exist -> 401 generic message
    if (userResult.rowCount === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Username atau password salah',
          },
        },
        { status: 401 }
      );
    }

    const user = userResult.rows[0];

    // If user account is inactive (is_active = false) -> 401 generic message
    if (!user.is_active) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Username atau password salah',
          },
        },
        { status: 401 }
      );
    }

    // 2. Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Username atau password salah',
          },
        },
        { status: 401 }
      );
    }

    // 3. Create cryptographically secure session
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);

    // Read IP address and User Agent for audit logging/tracking
    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || null;

    // Insert session into auth_app.sessions (30 minutes initial inactivity limit)
    await query(
      `INSERT INTO auth_app.sessions (user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, NOW() + INTERVAL '${SESSION_INACTIVITY_LIMIT_MINUTES} minutes');`,
      [user.id, tokenHash, ipAddress, userAgent]
    );

    // TODO: [Audit Log Integration Point]
    // In the next phase, insert an audit trail record into public.audit_logs here:
    // { user_id: user.id, action: 'LOGIN', target_type: 'AUTH', target_id: user.id, ip_address: ipAddress }

    // 4. Build response: 200 OK + HttpOnly cookie + sanitized user data
    const isProduction = process.env.NODE_ENV === 'production';
    const maxAgeSeconds = SESSION_INACTIVITY_LIMIT_MINUTES * 60;

    const response = NextResponse.json(
      {
        message: 'Login berhasil',
        data: {
          id: String(user.id),
          username: user.username,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 200 }
    );

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: rawToken,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: maxAgeSeconds,
    });

    return response;
  } catch (err: unknown) {
    console.error('[Login API Error]:', err);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Terjadi kesalahan internal saat memproses login',
        },
      },
      { status: 500 }
    );
  }
}

