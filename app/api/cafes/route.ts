import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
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
      GROUP BY c.id
      ORDER BY c.featured DESC, c.created_at ASC;`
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
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Gagal memuat daftar kafe' } },
      { status: 500 }
    );
  }
}
