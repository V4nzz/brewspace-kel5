import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const qParam = req.nextUrl.searchParams.get('q')?.trim().slice(0, 100) || '';
    const facilityParam =
      req.nextUrl.searchParams.get('facility')?.trim().slice(0, 50) || '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (qParam) {
      params.push(`%${qParam}%`);
      const idx = params.length;
      conditions.push(
        `(c.name ILIKE $${idx} OR c.area ILIKE $${idx} OR c.address ILIKE $${idx})`
      );
    }

    if (facilityParam && facilityParam.toLowerCase() !== 'semua') {
      params.push(facilityParam);
      const idx = params.length;
      conditions.push(
        `EXISTS (SELECT 1 FROM unnest(c.facilities) AS f WHERE LOWER(f) = LOWER($${idx}))`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT
        c.id,
        c.name,
        c.area,
        c.address,
        c.open_until,
        c.image,
        c.facilities,
        c.featured,
        COALESCE(ROUND(AVG(r.rating) FILTER (WHERE r.status = 'published'), 1), 0)::float AS rating,
        COUNT(r.id) FILTER (WHERE r.status = 'published')::int AS review_count,
        (
          SELECT json_build_object(
            'text', lr.text,
            'author', u.name || ' (@' || u.username || ')',
            'verified', true
          )
          FROM public.reviews lr
          JOIN auth_app.users u ON u.id = lr.user_id
          WHERE lr.cafe_id = c.id AND lr.status = 'published'
          ORDER BY lr.created_at DESC
          LIMIT 1
        ) AS quote
      FROM public.cafes c
      LEFT JOIN public.reviews r ON r.cafe_id = c.id
      ${whereClause}
      GROUP BY c.id
      ORDER BY c.featured DESC, c.created_at ASC;`,
      params
    );

    const data = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      area: row.area,
      address: row.address,
      rating: Number(row.rating) || 0,
      reviewCount: Number(row.review_count) || 0,
      openUntil: row.open_until,
      image: row.image,
      facilities: Array.isArray(row.facilities) ? row.facilities : [],
      featured: Boolean(row.featured),
      ...(row.quote ? { quote: row.quote } : {}),
    }));

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[Cafes GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat daftar kafe');
  }
}
