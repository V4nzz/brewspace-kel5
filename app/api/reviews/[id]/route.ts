import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAuth, verifySameOrigin } from '@/lib/auth';
import { parsePositiveIntId, validateReviewInput } from '@/lib/validation';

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
      'SELECT id, user_id FROM public.reviews WHERE id = $1 LIMIT 1;',
      [reviewId]
    );
    if (!existing.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    // Complete mediation & ownership check: only the owner can edit their review
    if (String(existing.rows[0].user_id) !== auth.user.id) {
      return apiError(403, 'FORBIDDEN', 'Anda tidak berhak mengubah ulasan milik pengguna lain');
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateReviewInput(body as Record<string, unknown>);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Input tidak valid');
    }

    const { rating, text, facilities } = validated.data;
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
      'SELECT id, user_id FROM public.reviews WHERE id = $1 LIMIT 1;',
      [reviewId]
    );
    if (!existing.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    const isOwner = String(existing.rows[0].user_id) === auth.user.id;
    const isAdmin = auth.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return apiError(403, 'FORBIDDEN', 'Anda tidak berhak menghapus ulasan milik pengguna lain');
    }

    await query('DELETE FROM public.reviews WHERE id = $1;', [reviewId]);
    return NextResponse.json({ message: 'Ulasan berhasil dihapus' }, { status: 200 });
  } catch (error) {
    console.error('[Review DELETE Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menghapus ulasan');
  }
}
