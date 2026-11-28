import 'server-only';

/**
 * Bayesian weighted rating formula (m = 3, C = 3.5) so cafes with many
 * strong published reviews rank higher than cafes with only a single 5-star review,
 * while preventing low-rated high-volume cafes from winning.
 */
export const BAYESIAN_SCORE_EXPR = `
  CASE
    WHEN COUNT(r.id) FILTER (WHERE r.status = 'published') > 0
      THEN (
        (SUM(r.rating) FILTER (WHERE r.status = 'published'))::float + (3.0 * 3.5)
      ) / (
        (COUNT(r.id) FILTER (WHERE r.status = 'published'))::float + 3.0
      )
    ELSE 0::float
  END
`;

/**
 * Shared SQL CTE that ranks all cafes and selects the #1 organic featured cafe.
 */
export const RANKED_CAFES_CTE_SQL = `
  WITH ranked_cafes AS (
    SELECT
      c.id,
      c.name,
      c.area,
      c.address,
      c.open_until,
      c.image,
      c.facilities,
      c.featured AS manual_featured,
      c.area_badge,
      c.subtitle,
      c.hours,
      c.price_range,
      c.crowd_status,
      c.editorial_quote_text,
      c.editorial_quote_author,
      c.highlight_facility,
      c.maps_query,
      c.created_at,
      COALESCE(ROUND(AVG(r.rating) FILTER (WHERE r.status = 'published'), 1), 0)::float AS rating,
      COUNT(r.id) FILTER (WHERE r.status = 'published')::int AS review_count,
      (${BAYESIAN_SCORE_EXPR}) AS bayesian_score
    FROM public.cafes c
    LEFT JOIN public.reviews r ON r.cafe_id = c.id
    GROUP BY c.id
  ),
  top_cafe AS (
    SELECT id
    FROM ranked_cafes
    ORDER BY
      (review_count > 0) DESC,
      bayesian_score DESC,
      review_count DESC,
      manual_featured DESC,
      created_at ASC
    LIMIT 1
  )
`;

