import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import { parsePositiveIntId } from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const reviewId = parsePositiveIntId(id);
    if (!reviewId) {
      return apiError(400, 'INVALID_ID', 'ID ulasan tidak valid');
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const status = body.status;
    if (status !== 'published' && status !== 'rejected') {
      return apiError(400, 'VALIDATION_ERROR', 'Status harus bernilai published atau rejected');
    }

    let rejectionReason: string | null = null;
    if (status === 'rejected') {
      const reason = typeof body.rejectionReason === 'string' ? body.rejectionReason.trim() : '';
      if (!reason || reason.length > 500) {
        return apiError(
          400,
          'VALIDATION_ERROR',
          'Alasan penolakan wajib diisi (maks 500 karakter)'
        );
      }
      rejectionReason = reason;
    }

    const updated = await query(
      `UPDATE public.reviews
       SET status = $1,
           rejection_reason = $2,
           moderated_by = $3,
           moderated_at = NOW(),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, cafe_id, status, rejection_reason, moderated_at;`,
      [status, rejectionReason, auth.user.id, reviewId]
    );

    if (!updated.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Ulasan tidak ditemukan');
    }

    const row = updated.rows[0];

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'REVIEW_MODERATE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'REVIEW',
      targetId: String(row.id),
      metadata: {
        cafeId: row.cafe_id,
        status: row.status,
        hasRejectionReason: Boolean(row.rejection_reason),
      },
    });

    return NextResponse.json(
      {
        message: `Status ulasan berhasil diubah menjadi ${row.status}`,
        data: {
          id: String(row.id),
          status: row.status,
          rejectionReason: row.rejection_reason,
          moderatedAt: row.moderated_at,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Admin Review PATCH Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memproses moderasi ulasan');
  }
}
