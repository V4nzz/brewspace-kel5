import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError } from '@/lib/auth';
import { RANKED_CAFES_CTE_SQL } from '@/lib/cafes';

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
        `(rc.name ILIKE $${idx} OR rc.area ILIKE $${idx} OR rc.address ILIKE $${idx})`
      );
    }

    if (facilityParam && facilityParam.toLowerCase() !== 'semua') {
      params.push(facilityParam);
      const idx = params.length;
      conditions.push(
        `EXISTS (SELECT 1 FROM unnest(rc.facilities) AS f WHERE LOWER(f) = LOWER($${idx}))`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `${RANKED_CAFES_CTE_SQL}
      SELECT
        rc.id,
        rc.name,
        rc.area,
        rc.address,
        rc.open_until,
        rc.image,
        rc.facilities,
        rc.rating,
        rc.review_count,
        (rc.id = (SELECT id FROM top_cafe)) AS is_featured,
        (
          SELECT json_build_object(
            'text', lr.text,
            'author', u.name || ' (@' || u.username || ')',
            'verified', true
          )
          FROM public.reviews lr
          JOIN auth_app.users u ON u.id = lr.user_id
          WHERE lr.cafe_id = rc.id AND lr.status = 'published'
          ORDER BY lr.created_at DESC
          LIMIT 1
        ) AS quote
      FROM ranked_cafes rc
      ${whereClause}
      ORDER BY
        is_featured DESC,
        (rc.review_count > 0) DESC,
        rc.bayesian_score DESC,
        rc.review_count DESC,
        rc.manual_featured DESC,
        rc.created_at ASC;`,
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
      featured: Boolean(row.is_featured),
      ...(row.quote ? { quote: row.quote } : {}),
    }));

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[Cafes GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat daftar kafe');
  }
}
