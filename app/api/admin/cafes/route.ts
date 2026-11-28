import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin, verifySameOrigin } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { getClientIp } from '@/lib/rate-limit';
import { CafeDbRow, serializeAdminCafe, validateCafeInput } from '@/lib/validation';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const result = await query(
      `SELECT
         id,
         name,
         area,
         address,
         open_until,
         image,
         facilities,
         featured,
         area_badge,
         subtitle,
         hours,
         price_range,
         crowd_status,
         editorial_quote_text,
         editorial_quote_author,
         highlight_facility,
         maps_query,
         created_at,
         updated_at
       FROM public.cafes
       ORDER BY featured DESC, created_at ASC;`
    );

    const data = result.rows.map((row) => serializeAdminCafe(row as CafeDbRow));
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[Admin Cafes GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat daftar kafe');
  }
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateCafeInput(body as Record<string, unknown>, true);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Data kafe tidak valid');
    }

    const {
      id,
      name,
      area,
      address,
      openUntil,
      image,
      facilities,
      featured,
      areaBadge,
      subtitle,
      hours,
      priceRange,
      crowdStatus,
      editorialQuoteText,
      editorialQuoteAuthor,
      highlightFacility,
      mapsQuery,
    } = validated.data;

    const existing = await query('SELECT id FROM public.cafes WHERE id = $1 LIMIT 1;', [id]);
    if (existing.rowCount) {
      return apiError(409, 'CONFLICT', 'ID kafe sudah digunakan');
    }

    const inserted = await query(
      `INSERT INTO public.cafes (
         id, name, area, address, open_until, image, facilities, featured,
         area_badge, subtitle, hours, price_range, crowd_status,
         editorial_quote_text, editorial_quote_author, highlight_facility, maps_query,
         created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
       RETURNING *;`,
      [
        id,
        name,
        area,
        address,
        openUntil,
        image,
        facilities,
        featured,
        areaBadge,
        subtitle,
        hours,
        priceRange,
        crowdStatus,
        editorialQuoteText,
        editorialQuoteAuthor,
        highlightFacility,
        mapsQuery,
        auth.user.id,
      ]
    );

    const created = inserted.rows[0] as CafeDbRow;

    await recordAuditLog({
      userId: auth.user.id,
      identifier: auth.user.username,
      action: 'CAFE_CREATE',
      ipAddress: getClientIp(req),
      userAgent: req.headers.get('user-agent') || null,
      targetType: 'CAFE',
      targetId: created.id,
      metadata: { name: created.name, area: created.area },
    });

    return NextResponse.json(
      { message: 'Kafe berhasil ditambahkan', data: serializeAdminCafe(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Admin Cafes POST Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menambahkan kafe');
  }
}
