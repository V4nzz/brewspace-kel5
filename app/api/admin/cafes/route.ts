import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin, verifySameOrigin } from '@/lib/auth';
import { validateCafeInput } from '@/lib/validation';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const result = await query(
      `SELECT id, name, area, address, open_until, image, facilities, featured, created_at, updated_at
       FROM public.cafes
       ORDER BY featured DESC, created_at ASC;`
    );

    return NextResponse.json({ data: result.rows }, { status: 200 });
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
    if (!body || typeof body !== 'object') {
      return apiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid');
    }

    const validated = validateCafeInput(body as Record<string, unknown>, true);
    if (validated.error || !validated.data) {
      return apiError(400, 'VALIDATION_ERROR', validated.error || 'Data kafe tidak valid');
    }

    const { id, name, area, address, openUntil, image, facilities, featured } = validated.data;

    const existing = await query('SELECT id FROM public.cafes WHERE id = $1 LIMIT 1;', [id]);
    if (existing.rowCount) {
      return apiError(409, 'CONFLICT', 'ID kafe sudah digunakan');
    }

    const inserted = await query(
      `INSERT INTO public.cafes (id, name, area, address, open_until, image, facilities, featured, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, name, area, address, open_until, image, facilities, featured, created_at;`,
      [id, name, area, address, openUntil, image, facilities, featured, auth.user.id]
    );

    return NextResponse.json(
      { message: 'Kafe berhasil ditambahkan', data: inserted.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Admin Cafes POST Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal menambahkan kafe');
  }
}
