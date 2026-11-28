import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAuth, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import { parsePositiveIntId, validateReviewInput } from '@/lib/validation';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const reviewId = parsePositiveIntId(id);
    if (!reviewId) {
      return apiError(400, 'INVALID_ID', 'ID ulasan tidak valid');
    }

    const result = await query(
      `SELECT
         r.id,
         r.cafe_id,
         r.user_id,
         r.rating,
         r.text,
         r.facilities,
         r.status,
         r.rejection_reason,
         r.created_at,
         r.updated_at,
         c.name AS cafe_name,
         c.area AS cafe_area,
         c.image AS cafe_image
       FROM public.reviews r
       JOIN public.cafes c ON c.id = r.cafe_id
       WHERE r.id = $1
       LIMIT 1;`,
      [reviewId]
    );

    if (!result.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    const row = result.rows[0];
    const isOwner = String(row.user_id) === auth.user.id;
    const isAdmin = auth.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return apiError(403, 'FORBIDDEN', 'Anda tidak berhak melihat detail ulasan ini');
    }

    return NextResponse.json(
      {
        data: {
          id: String(row.id),
          cafeId: row.cafe_id,
          cafeName: row.cafe_name,
          location: `${row.cafe_area}, Bandar Lampung`,
          cafeImage: row.cafe_image || '/cafe.jpg',
          rating: Number(row.rating),
          text: row.text,
          facilities: Array.isArray(row.facilities) ? row.facilities : [],
          status: row.status,
          ...(row.rejection_reason ? { rejectionReason: row.rejection_reason } : {}),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Review GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat detail ulasan');
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const reviewId = parsePositiveIntId(id);
    if (!reviewId) {
      return apiError(400, 'INVALID_ID', 'ID ulasan tidak valid');
    }

    const existing = await query(
      'SELECT id, user_id, cafe_id, status FROM public.reviews WHERE id = $1 LIMIT 1;',
      [reviewId]
    );
    if (!existing.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    const existingRow = existing.rows[0];

    // Complete mediation & ownership check: only the owner can edit their review
    if (String(existingRow.user_id) !== auth.user.id) {
      return apiError(403, 'FORBIDDEN', 'Anda tidak berhak mengubah ulasan milik pengguna lain');
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateReviewInput(body as Record<string, unknown>);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Input tidak valid');
    }

    const { rating, text, facilities } = validated.data;
    // Any edit (including published reviews) returns status to 'pending' for re-moderation
    const updated = await query(
      `UPDATE public.reviews
       SET rating = $1,
           text = $2,
           facilities = $3,
           status = 'pending',
           rejection_reason = NULL,
           moderated_by = NULL,
           moderated_at = NULL,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, cafe_id, rating, text, facilities, status, updated_at;`,
      [rating, text, facilities, reviewId, auth.user.id]
    );

    const row = updated.rows[0];

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'REVIEW_UPDATE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'REVIEW',
      targetId: String(row.id),
      metadata: {
        cafeId: row.cafe_id,
        previousStatus: existingRow.status,
        newStatus: row.status,
      },
    });

    return NextResponse.json(
      {
        message: 'Ulasan berhasil diperbarui dan diajukan ulang untuk moderasi',
        data: {
          id: String(row.id),
          cafeId: row.cafe_id,
          rating: Number(row.rating),
          text: row.text,
          facilities: row.facilities,
          status: row.status,
          updatedAt: row.updated_at,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Review PATCH Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memperbarui ulasan');
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const reviewId = parsePositiveIntId(id);
    if (!reviewId) {
      return apiError(400, 'INVALID_ID', 'ID ulasan tidak valid');
    }

    const existing = await query(
      'SELECT id, user_id, cafe_id, status FROM public.reviews WHERE id = $1 LIMIT 1;',
      [reviewId]
    );
    if (!existing.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    const existingRow = existing.rows[0];
    const isOwner = String(existingRow.user_id) === auth.user.id;
    const isAdmin = auth.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return apiError(403, 'FORBIDDEN', 'Anda tidak berhak menghapus ulasan milik pengguna lain');
    }

    await query('DELETE FROM public.reviews WHERE id = $1;', [reviewId]);

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'REVIEW_DELETE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'REVIEW',
      targetId: String(reviewId),
      metadata: {
        cafeId: existingRow.cafe_id,
        previousStatus: existingRow.status,
        deletedByRole: auth.user.role,
      },
    });

    return NextResponse.json({ message: 'Ulasan berhasil dihapus' }, { status: 200 });
  } catch (error) {
    console.error('[Review DELETE Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menghapus ulasan');
  }
}
