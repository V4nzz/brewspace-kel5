import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import {
  CafeDbRow,
  serializeAdminCafe,
  validateCafePatchInput,
} from '@/lib/validation';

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
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateCafePatchInput(body as Record<string, unknown>);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Data kafe tidak valid');
    }

    const existingRes = await query(
      `SELECT
         id, name, area, address, open_until, image, facilities, featured,
         area_badge, subtitle, hours, price_range, crowd_status,
         editorial_quote_text, editorial_quote_author, highlight_facility, maps_query
       FROM public.cafes
       WHERE id = $1
       LIMIT 1;`,
      [cafeId]
    );

    if (!existingRes.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    const cur = existingRes.rows[0] as CafeDbRow;
    const p = validated.data;

    const updated = await query(
      `UPDATE public.cafes
       SET name = $1,
           area = $2,
           address = $3,
           open_until = $4,
           image = $5,
           facilities = $6,
           featured = $7,
           area_badge = $8,
           subtitle = $9,
           hours = $10,
           price_range = $11,
           crowd_status = $12,
           editorial_quote_text = $13,
           editorial_quote_author = $14,
           highlight_facility = $15,
           maps_query = $16,
           updated_at = NOW()
       WHERE id = $17
       RETURNING *;`,
      [
        p.name !== undefined ? p.name : cur.name,
        p.area !== undefined ? p.area : cur.area,
        p.address !== undefined ? p.address : cur.address,
        p.openUntil !== undefined ? p.openUntil : cur.open_until,
        p.image !== undefined ? p.image : cur.image,
        p.facilities !== undefined ? p.facilities : cur.facilities ?? [],
        p.featured !== undefined ? p.featured : cur.featured,
        p.areaBadge !== undefined ? p.areaBadge : cur.area_badge ?? '',
        p.subtitle !== undefined ? p.subtitle : cur.subtitle ?? '',
        p.hours !== undefined ? p.hours : cur.hours ?? 'Setiap Hari (08:00 – 22:00 WIB)',
        p.priceRange !== undefined
          ? p.priceRange
          : cur.price_range ?? 'Rp18.000 – Rp40.000 / porsi',
        p.crowdStatus !== undefined ? p.crowdStatus : cur.crowd_status ?? 'Cukup Ramai',
        p.editorialQuoteText !== undefined
          ? p.editorialQuoteText
          : cur.editorial_quote_text ?? null,
        p.editorialQuoteAuthor !== undefined
          ? p.editorialQuoteAuthor
          : cur.editorial_quote_author ?? null,
        p.highlightFacility !== undefined
          ? p.highlightFacility
          : cur.highlight_facility ?? null,
        p.mapsQuery !== undefined ? p.mapsQuery : cur.maps_query ?? null,
        cafeId,
      ]
    );

    const updatedRow = updated.rows[0] as CafeDbRow;

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'CAFE_UPDATE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'CAFE',
      targetId: cafeId,
      metadata: { updatedFields: Object.keys(p) },
    });

    return NextResponse.json(
      {
        message: 'Data kafe berhasil diperbarui',
        data: serializeAdminCafe(updatedRow),
      },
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
      'DELETE FROM public.cafes WHERE id = $1 RETURNING id, name;',
      [cafeId]
    );

    if (!deleted.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'CAFE_DELETE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'CAFE',
      targetId: cafeId,
      metadata: { name: deleted.rows[0].name },
    });

    return NextResponse.json({ message: 'Kafe berhasil dihapus' }, { status: 200 });
  } catch (error) {
    console.error('[Admin Cafe DELETE Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menghapus kafe');
  }
}
