import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAuth, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { validateReviewInput } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const rateLimit = checkRateLimit(`review:${auth.user.id}`, {
      windowMs: 60 * 1000,
      maxAttempts: 3,
    });
    if (!rateLimit.success) {
      return rateLimitResponse(
        rateLimit.retryAfterSeconds,
        'Terlalu banyak pengiriman ulasan. Maksimal 3 ulasan per menit. Silakan coba lagi setelah 1 menit.'
      );
    }

    const recentReviews = await query(
      `SELECT COUNT(*)::int AS count,
              EXTRACT(EPOCH FROM (MIN(created_at) + INTERVAL '60 seconds' - NOW()))::int AS retry_after
       FROM public.reviews
       WHERE user_id = $1
         AND created_at >= NOW() - INTERVAL '60 seconds';`,
      [auth.user.id]
    );

    const recentCount = Number(recentReviews.rows[0]?.count ?? 0);
    if (recentCount >= 3) {
      const retryAfter = Math.max(1, Number(recentReviews.rows[0]?.retry_after ?? 60));
      return rateLimitResponse(
        retryAfter,
        'Terlalu banyak pengiriman ulasan. Maksimal 3 ulasan per menit. Silakan coba lagi setelah 1 menit.'
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const cafeId = typeof body.cafeId === 'string' ? body.cafeId.trim() : '';
    if (!/^[a-z0-9-]+$/.test(cafeId) || cafeId.length > 80) {
      return apiError(400, 'VALIDATION_ERROR', 'ID kafe tidak valid');
    }

    const validated = validateReviewInput(body as Record<string, unknown>);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Input tidak valid');
    }

    const cafeExists = await query('SELECT id FROM public.cafes WHERE id = $1 LIMIT 1;', [cafeId]);
    if (!cafeExists.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    const existingReview = await query(
      'SELECT id FROM public.reviews WHERE cafe_id = $1 AND user_id = $2 LIMIT 1;',
      [cafeId, auth.user.id]
    );
    if (existingReview.rowCount) {
      return apiError(
        409,
        'REVIEW_ALREADY_EXISTS',
        'Anda sudah pernah mengirim ulasan untuk kafe ini. Silakan edit ulasan Anda di halaman Ulasan Saya.'
      );
    }

    const { rating, text, facilities } = validated.data;
    const inserted = await query(
      `INSERT INTO public.reviews (cafe_id, user_id, rating, text, facilities, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, cafe_id, rating, text, facilities, status, created_at;`,
      [cafeId, auth.user.id, rating, text, facilities]
    );

    const row = inserted.rows[0];

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'REVIEW_CREATE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'REVIEW',
      targetId: String(row.id),
      metadata: { cafeId: row.cafe_id, rating: Number(row.rating) },
    });

    return NextResponse.json(
      {
        message: 'Ulasan berhasil dikirim dan menunggu moderasi admin',
        data: {
          id: String(row.id),
          cafeId: row.cafe_id,
          rating: Number(row.rating),
          text: row.text,
          facilities: row.facilities,
          status: row.status,
          createdAt: row.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const dbError = error as { code?: string };
    if (dbError?.code === '23505') {
      return apiError(
        409,
        'REVIEW_ALREADY_EXISTS',
        'Anda sudah pernah mengirim ulasan untuk kafe ini. Silakan edit ulasan Anda di halaman Ulasan Saya.'
      );
    }
    console.error('[Reviews POST Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menyimpan ulasan');
  }
}
