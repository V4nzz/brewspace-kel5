import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAuth } from '@/lib/auth';

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const result = await query(
      `SELECT
        r.id,
        r.cafe_id,
        c.name AS cafe_name,
        c.area AS location,
        c.image,
        r.rating,
        r.text,
        r.facilities,
        r.status,
        r.rejection_reason,
        r.created_at
      FROM public.reviews r
      JOIN public.cafes c ON c.id = r.cafe_id
      WHERE r.user_id = $1
      ORDER BY r.created_at DESC;`,
      [auth.user.id]
    );

    const data = result.rows.map((row) => ({
      id: String(row.id),
      cafeId: row.cafe_id,
      cafeName: row.cafe_name,
      location: `${row.location}, B. Lampung`,
      rating: Number(row.rating),
      date: new Date(row.created_at).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
      status: row.status,
      text: row.text,
      facilities: Array.isArray(row.facilities) ? row.facilities : [],
      image: row.image || '/cafe.jpg',
      ...(row.rejection_reason ? { rejectionReason: row.rejection_reason } : {}),
    }));

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[Reviews Me GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat ulasan Anda');
  }
}
