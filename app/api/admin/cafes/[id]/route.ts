import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin, verifySameOrigin } from '@/lib/auth';
import { validateCafeInput } from '@/lib/validation';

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
    const cafeId = id.trim();
    if (!/^[a-z0-9-]+$/.test(cafeId) || cafeId.length > 80) {
      return apiError(400, 'INVALID_ID', 'ID kafe tidak valid');
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateCafeInput(body as Record<string, unknown>, false);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Data kafe tidak valid');
    }

    const { name, area, address, openUntil, image, facilities, featured } = validated.data;
    const updated = await query(
      `UPDATE public.cafes
       SET name = $1,
           area = $2,
           address = $3,
           open_until = $4,
           image = $5,
           facilities = $6,
           featured = $7,
           updated_at = NOW()
       WHERE id = $8
       RETURNING id, name, area, address, open_until, image, facilities, featured, updated_at;`,
      [name, area, address, openUntil, image, facilities, featured, cafeId]
    );

    if (!updated.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    return NextResponse.json(
      { message: 'Data kafe berhasil diperbarui', data: updated.rows[0] },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Admin Cafe PATCH Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memperbarui kafe');
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const cafeId = id.trim();
    if (!/^[a-z0-9-]+$/.test(cafeId) || cafeId.length > 80) {
      return apiError(400, 'INVALID_ID', 'ID kafe tidak valid');
    }

    const deleted = await query(
      'DELETE FROM public.cafes WHERE id = $1 RETURNING id;',
      [cafeId]
    );

    if (!deleted.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    return NextResponse.json({ message: 'Kafe berhasil dihapus' }, { status: 200 });
  } catch (error) {
    console.error('[Admin Cafe DELETE Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menghapus kafe');
  }
}
