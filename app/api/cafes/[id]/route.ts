import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { apiError } from '@/lib/auth';
import { RANKED_CAFES_CTE_SQL } from '@/lib/cafes';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const cafeId = id.trim();
    if (!/^[a-z0-9-]+$/.test(cafeId) || cafeId.length > 80) {
      return apiError(400, 'INVALID_ID', 'ID kafe tidak valid');
    }

    const cafeResult = await query(
      `${RANKED_CAFES_CTE_SQL}
       SELECT
         rc.id,
         rc.name,
         rc.area,
         rc.address,
         rc.open_until,
         rc.image,
         rc.facilities,
         (rc.id = (SELECT id FROM top_cafe)) AS is_featured,
         rc.area_badge,
         rc.subtitle,
         rc.hours,
         rc.price_range,
         rc.crowd_status,
         rc.editorial_quote_text,
         rc.editorial_quote_author,
         rc.highlight_facility,
         rc.maps_query
       FROM ranked_cafes rc
       WHERE rc.id = $1
       LIMIT 1;`,
      [cafeId]
    );

    if (!cafeResult.rowCount) {
      return apiError(404, 'NOT_FOUND', 'Kafe tidak ditemukan');
    }

    const cafe = cafeResult.rows[0];

    const reviewsResult = await query(
      `SELECT r.id, r.rating, r.text, r.facilities, r.created_at, u.name, u.username
       FROM public.reviews r
       JOIN auth_app.users u ON u.id = r.user_id
       WHERE r.cafe_id = $1 AND r.status = 'published'
       ORDER BY r.created_at DESC;`,
      [cafeId]
    );

    const reviews = reviewsResult.rows.map((r) => {
      const tags = Array.isArray(r.facilities) ? r.facilities : [];
      return {
        id: String(r.id),
        initials: String(r.name || 'U')
          .split(' ')
          .filter(Boolean)
          .map((p: string) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        author: r.name,
        handle: `@${r.username}`,
        date: new Date(r.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }),
        rating: Number(r.rating),
        text: r.text,
        tags,
      };
    });

    const reviewCount = reviews.length;
    const rating =
      reviewCount > 0
        ? Number(
            (reviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount).toFixed(1)
          )
        : 0;
    const positiveCount = reviews.filter((item) => item.rating >= 4).length;
    const recommendPct =
      reviewCount > 0
        ? `${Math.round((positiveCount / reviewCount) * 100)}% Rekomendasi`
        : 'Belum ada ulasan';

    const facilities = Array.isArray(cafe.facilities) ? cafe.facilities : [];
    const editorialQuote = cafe.editorial_quote_text
      ? {
          text: cafe.editorial_quote_text,
          author: cafe.editorial_quote_author || 'REDAKSI BREWSPACE',
        }
      : null;

    return NextResponse.json(
      {
        data: {
          id: cafe.id,
          name: cafe.name,
          area: cafe.area,
          areaBadge: cafe.area_badge || `${cafe.area} • Kafe Lokal`,
          subtitle: cafe.subtitle || `${cafe.area}, Bandar Lampung`,
          address: cafe.address,
          openUntil: cafe.open_until,
          hours: cafe.hours || `Setiap Hari (08:00 – ${cafe.open_until})`,
          priceRange: cafe.price_range || 'Rp18.000 – Rp40.000 / porsi',
          crowdStatus: cafe.crowd_status || 'Cukup Ramai',
          recommendPct,
          rating,
          reviewCount,
          image: cafe.image,
          facilities,
          highlightFacility: cafe.highlight_facility || facilities[0] || '',
          editorialQuote,
          mapsQuery:
            cafe.maps_query ||
            encodeURIComponent(`${cafe.name} ${cafe.area} Bandar Lampung`),
          featured: Boolean(cafe.is_featured),
          reviews,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Cafe Detail GET Error]:', error);
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Gagal memuat detail kafe');
  }
}
