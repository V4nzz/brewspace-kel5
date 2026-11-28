import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { query } from '@/lib/db';
import { verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

const USERNAME_REGEX = /^\w{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const BCRYPT_SALT_ROUNDS = 10;

interface RegisterRequestBody {
  username?: string;
  name?: string;
  email?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const rateLimit = checkRateLimit(`register:${getClientIp(req)}`, {
    windowMs: 60 * 1000,
    maxAttempts: 5,
  });
  if (!rateLimit.success) {
    return rateLimitResponse(
      rateLimit.retryAfterSeconds,
      'Terlalu banyak percobaan registrasi. Silakan coba lagi setelah 1 menit.'
    );
  }

  let body: RegisterRequestBody;

  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid JSON object');
    }
    body = parsed as RegisterRequestBody;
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

  const { username, name, email, password } = body;

  // 1. Validation: required fields & format
  if (!username || typeof username !== 'string' || !USERNAME_REGEX.test(username.trim())) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message:
            'Username is required, must be 3-50 characters long, and contain only letters, numbers, and underscores',
        },
      },
      { status: 422 }
    );
  }

  if (!name || typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Name is required and must not exceed 100 characters',
        },
      },
      { status: 422 }
    );
  }

  if (
    !email ||
    typeof email !== 'string' ||
    email.trim().length > 255 ||
    !EMAIL_REGEX.test(email.trim().toLowerCase())
  ) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email must be a valid email address and not exceed 255 characters',
        },
      },
      { status: 422 }
    );
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Password is required and must be at least 8 characters long',
        },
      },
      { status: 422 }
    );
  }

  const sanitizedUsername = username.trim();
  const sanitizedName = name.trim();
  const sanitizedEmail = email.trim().toLowerCase();

  try {
    // 2. Hash password with bcrypt
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // 3. Parameterized INSERT query: role is hardcoded to 'user' on the server
    const insertQuery = `
      INSERT INTO auth_app.users (username, name, email, password_hash, role)
      VALUES ($1, $2, $3, $4, 'user')
      RETURNING id, username, name, email, role, is_active, created_at;
    `;

    const result = await query(insertQuery, [
      sanitizedUsername,
      sanitizedName,
      sanitizedEmail,
      passwordHash,
    ]);

    const createdUser = result.rows[0];

    await recordAuditLog({
      userId: createdUser.id,
      identifier: createdUser.username,
      action: 'REGISTER',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'USER',
      targetId: String(createdUser.id),
    });

    // 4. Return 201 Created without sensitive fields (no password or hash)
    return NextResponse.json(
      {
        message: 'User registered successfully',
        data: {
          id: String(createdUser.id),
          username: createdUser.username,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
          isActive: createdUser.is_active,
          createdAt: createdUser.created_at,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const dbError = err as { code?: string; constraint?: string; message?: string };

    // PostgreSQL unique_violation error code = '23505'
    if (dbError.code === '23505') {
      const constraint = dbError.constraint ?? '';
      if (constraint.includes('username') || dbError.message?.includes('username')) {
        return NextResponse.json(
          {
            error: {
              code: 'USERNAME_ALREADY_EXISTS',
              message: 'Username is already registered. Please choose another username.',
            },
          },
          { status: 409 }
        );
      }

      if (constraint.includes('email') || dbError.message?.includes('email')) {
        return NextResponse.json(
          {
            error: {
              code: 'EMAIL_ALREADY_EXISTS',
              message: 'Email is already registered. Please use another email address.',
            },
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'A unique constraint violation occurred. Username or email already in use.',
          },
        },
        { status: 409 }
      );
    }

    console.error('[Register API Error]:', err);
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while processing registration',
        },
      },
      { status: 500 }
    );
  }
}

