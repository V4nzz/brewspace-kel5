import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError, requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const result = await query(
      `SELECT
        r.id,
        c.name AS cafe_name,
        c.area,
        c.image,
        u.name AS author,
        u.username,
        u.created_at AS user_created_at,
        r.rating,
        r.facilities,
        r.text AS quote_text,
        r.status,
        r.rejection_reason,
        r.created_at
      FROM public.reviews r
      JOIN public.cafes c ON c.id = r.cafe_id
      JOIN auth_app.users u ON u.id = r.user_id
      ORDER BY
        CASE r.status WHEN 'pending' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
        r.created_at ASC;`
    );

    const data = result.rows.map((row) => {
      const authorName = String(row.author || 'User');
      const initials = authorName
        .split(' ')
        .map((p: string) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      return {
        id: String(row.id),
        cafeName: row.cafe_name,
        areaLabel: `${row.cafe_name}, ${row.area}`,
        pickBadge: 'Kafe Lokal',
        image: row.image || '/cafe.jpg',
        initials,
        author: authorName,
        handle: `@${row.username}`,
        submittedAt: new Date(row.created_at).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        shortDate: new Date(row.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
        }),
        rating: Number(row.rating),
        verifiedNote: 'Akun terdaftar & terautentikasi',
        facilities: Array.isArray(row.facilities) ? row.facilities : [],
        quoteText: row.quote_text,
        status: row.status,
        ...(row.rejection_reason ? { rejectionReason: row.rejection_reason } : {}),
      };
    });

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[Admin Reviews GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat antrean moderasi');
  }
}
