import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { query } from "@/lib/db";
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_INACTIVITY_LIMIT_MINUTES,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

interface LoginRequestBody {
  username?: string;
  password?: string;
}

// ==========================================
// 1. MODUL RATE LIMITER (In-Memory Sederhana)
// ==========================================
interface RateLimitStore {
  count: number;
  startTime: number;
}

const loginAttempts = new Map<string, RateLimitStore>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000; // Jendela waktu 1 menit
  const maxAttempts = 5; // Maksimal 5 percobaan berhasil/gagal, percobaan ke-6 diblokir

  if (!loginAttempts.has(ip)) {
    loginAttempts.set(ip, { count: 1, startTime: now });
    return true;
  }

  const data = loginAttempts.get(ip)!;

  // Reset jika sudah lewat 1 menit
  if (now - data.startTime > windowMs) {
    loginAttempts.set(ip, { count: 1, startTime: now });
    return true;
  }

  // Jika sudah mencapai batas, tolak
  if (data.count >= maxAttempts) {
    return false;
  }

  data.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  // Read IP address and User Agent first (dibutuhkan untuk rate limit & audit log)
  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || null;

  // ==========================================
  // 2. CEK RATE LIMIT SEBELUM PROSES LOGIN
  // ==========================================
  if (!checkRateLimit(ipAddress)) {
    return NextResponse.json(
      {
        error: {
          code: "TOO_MANY_REQUESTS",
          message:
            "Terlalu banyak percobaan login. Silakan coba lagi setelah 1 menit.",
        },
      },
      { status: 429 }, // 429 Too Many Requests
    );
  }

  let body: LoginRequestBody;

  try {
    body = await req.json();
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

  const { username, password } = body;

  // Validation: check empty/invalid type
  if (
    !username ||
    typeof username !== "string" ||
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

  const sanitizedUsername = username.trim();

  try {
    // 1. Fetch user by username from auth_app.users
    const userResult = await query(
      `SELECT id, username, name, email, password_hash, role, is_active 
       FROM auth_app.users 
       WHERE username = $1 
       LIMIT 1;`,
      [sanitizedUsername],
    );

    // If user does not exist -> record LOGIN_FAILED & return 401
    if (userResult.rowCount === 0) {
      await recordAuditLog({
        userId: null,
        identifier: sanitizedUsername,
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
        identifier: sanitizedUsername,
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
        identifier: sanitizedUsername,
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

    // Insert session into auth_app.sessions (30 minutes initial inactivity limit)
    await query(
      `INSERT INTO auth_app.sessions (user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, NOW() + INTERVAL '${SESSION_INACTIVITY_LIMIT_MINUTES} minutes');`,
      [user.id, tokenHash, ipAddress, userAgent],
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
