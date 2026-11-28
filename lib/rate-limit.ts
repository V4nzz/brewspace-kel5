import 'server-only';
import { NextRequest, NextResponse } from 'next/server';

interface RateLimitStore {
  count: number;
  startTime: number;
  windowMs: number;
}

export interface RateLimitOptions {
  windowMs?: number;
  maxAttempts?: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const DEFAULT_WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_ATTEMPTS = 5;
const PRUNE_THRESHOLD = 500;

const rateLimitAttempts = new Map<string, RateLimitStore>();

function pruneExpiredEntries(now: number): void {
  if (rateLimitAttempts.size <= PRUNE_THRESHOLD) {
    return;
  }
  for (const [key, entry] of rateLimitAttempts) {
    if (now - entry.startTime > entry.windowMs) {
      rateLimitAttempts.delete(key);
    }
  }
}

/**
 * Extracts best-effort client IP from request headers.
 */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    '127.0.0.1'
  );
}

/**
 * Fixed-window in-memory rate limiter keyed by namespace + client identifier.
 * Note: In multi-instance serverless deployments, each instance maintains its own store.
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  const now = Date.now();
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;

  pruneExpiredEntries(now);

  const existing = rateLimitAttempts.get(key);
  if (!existing || now - existing.startTime > existing.windowMs) {
    rateLimitAttempts.set(key, { count: 1, startTime: now, windowMs });
    return {
      success: true,
      remaining: Math.max(0, maxAttempts - 1),
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= maxAttempts) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.startTime + existing.windowMs - now) / 1000)
    );
    return {
      success: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  existing.count += 1;
  return {
    success: true,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSeconds: 0,
  };
}

/**
 * Builds a standard 429 Too Many Requests response with Retry-After header.
 */
export function rateLimitResponse(
  retryAfterSeconds: number,
  message = 'Terlalu banyak permintaan. Silakan coba lagi setelah beberapa saat.'
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: 'TOO_MANY_REQUESTS',
        message,
      },
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
      },
    }
  );
}
