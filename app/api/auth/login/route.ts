import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { query } from "@/lib/db";
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_INACTIVITY_LIMIT_MINUTES,
  verifySameOrigin,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

interface LoginRequestBody {
  identifier?: string;
  username?: string;
  email?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  // Read IP address and User Agent first (dibutuhkan untuk rate limit & audit log)
  const ipAddress = getClientIp(req);
  const userAgent = req.headers.get("user-agent") || null;

  // Enforce login rate limit before touching password hashing or database
  const rateLimit = checkRateLimit(`login:${ipAddress}`, {
    windowMs: 60 * 1000,
    maxAttempts: 5,
  });
  if (!rateLimit.success) {
    return rateLimitResponse(
      rateLimit.retryAfterSeconds,
      "Terlalu banyak percobaan login. Silakan coba lagi setelah 1 menit.",
    );
  }

  let body: LoginRequestBody;

  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid JSON object");
    }
    body = parsed as LoginRequestBody;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Request body must be a valid JSON object",
        },
      },
      { status: 422 },
    );
  }

  const rawIdentifier =
    typeof body.identifier === "string" && body.identifier.trim()
      ? body.identifier
      : typeof body.username === "string" && body.username.trim()
        ? body.username
        : typeof body.email === "string"
          ? body.email
          : "";
  const { password } = body;

  // Validation: check empty/invalid type
  if (
    !rawIdentifier.trim() ||
    !password ||
    typeof password !== "string"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Username atau password salah",
        },
      },
      { status: 401 },
    );
  }

  const sanitizedIdentifier = rawIdentifier.trim();

  try {
    // 1. Fetch user by username or email from auth_app.users
    const userResult = await query(
      `SELECT id, username, name, email, password_hash, role, is_active 
       FROM auth_app.users 
       WHERE username = $1 OR email = LOWER($1) 
       LIMIT 1;`,
      [sanitizedIdentifier],
    );

    // If user does not exist -> record LOGIN_FAILED & return 401
    if (userResult.rowCount === 0) {
      await recordAuditLog({
        userId: null,
        identifier: sanitizedIdentifier,
        action: "LOGIN_FAILED",
        ipAddress,
        userAgent,
      });

      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Username atau password salah",
          },
        },
        { status: 401 },
      );
    }

    const user = userResult.rows[0];

    // If user account is inactive (is_active = false) -> record LOGIN_FAILED & return 401
    if (!user.is_active) {
      await recordAuditLog({
        userId: user.id,
        identifier: sanitizedIdentifier,
        action: "LOGIN_FAILED",
        ipAddress,
        userAgent,
      });

      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Username atau password salah",
          },
        },
        { status: 401 },
      );
    }

    // 2. Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      await recordAuditLog({
        userId: user.id,
        identifier: sanitizedIdentifier,
        action: "LOGIN_FAILED",
        ipAddress,
        userAgent,
      });

      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Username atau password salah",
          },
        },
        { status: 401 },
      );
    }

    // 3. Create cryptographically secure session
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);

    // Clean up expired sessions opportunistically and insert new session
    await query(`DELETE FROM auth_app.sessions WHERE expires_at <= NOW();`);

    await query(
      `INSERT INTO auth_app.sessions (user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, NOW() + make_interval(mins => $5));`,
      [
        user.id,
        tokenHash,
        ipAddress,
        userAgent,
        SESSION_INACTIVITY_LIMIT_MINUTES,
      ],
    );

    // Record LOGIN_SUCCESS audit trail (no password or token stored)
    await recordAuditLog({
      userId: user.id,
      identifier: user.username,
      action: "LOGIN_SUCCESS",
      ipAddress,
      userAgent,
    });

    // 4. Build response: 200 OK + HttpOnly cookie + sanitized user data
    const isProduction = process.env.NODE_ENV === "production";
    const maxAgeSeconds = SESSION_INACTIVITY_LIMIT_MINUTES * 60;

    const response = NextResponse.json(
      {
        message: "Login berhasil",
        data: {
          id: String(user.id),
          username: user.username,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 200 },
    );

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: rawToken,
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: maxAgeSeconds,
    });

    return response;
  } catch (err: unknown) {
    console.error("[Login API Error]:", err);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Terjadi kesalahan internal saat memproses login",
        },
      },
      { status: 500 },
    );
  }
}
