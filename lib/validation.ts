import 'server-only';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ValidatedReviewInput {
  rating: number;
  text: string;
  facilities: string[];
}

export interface ValidatedCafeInput {
  id: string;
  name: string;
  area: string;
  address: string;
  openUntil: string;
  image: string;
  facilities: string[];
  featured: boolean;
}

/**
 * Validates and sanitizes string array inputs (e.g. facilities).
 */
export function parseFacilities(raw: unknown): string[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > 10) return null;

  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') return null;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 50) return null;
    if (!cleaned.includes(trimmed)) {
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

/**
 * Validates review payload (rating 1-5, text 20-1000 chars, facilities array).
 */
export function validateReviewInput(
  body: Record<string, unknown>
): { data?: ValidatedReviewInput; error?: string } {
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Rating harus berupa bilangan bulat antara 1 sampai 5' };
  }

  if (typeof body.text !== 'string') {
    return { error: 'Teks ulasan wajib diisi' };
  }
  const text = body.text.trim();
  if (text.length < 20 || text.length > 1000) {
    return { error: 'Ulasan harus terdiri dari 20 hingga 1000 karakter' };
  }

  const facilities = parseFacilities(body.facilities);
  if (facilities === null) {
    return { error: 'Daftar fasilitas tidak valid (maksimal 10 item, masing-masing <= 50 karakter)' };
  }

  return { data: { rating, text, facilities } };
}

/**
 * Validates cafe creation/update payload for Admin CRUD.
 */
export function validateCafeInput(
  body: Record<string, unknown>,
  requireId = true
): { data?: ValidatedCafeInput; error?: string } {
  let id = '';
  if (requireId) {
    if (typeof body.id !== 'string' || !SLUG_REGEX.test(body.id.trim()) || body.id.trim().length > 80) {
      return { error: 'ID kafe harus berupa slug huruf kecil/angka/strip (maks 80 karakter)' };
    }
    id = body.id.trim();
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 120) {
    return { error: 'Nama kafe harus 2 hingga 120 karakter' };
  }

  const area = typeof body.area === 'string' ? body.area.trim() : '';
  if (area.length < 2 || area.length > 80) {
    return { error: 'Area kafe harus 2 hingga 80 karakter' };
  }

  const address = typeof body.address === 'string' ? body.address.trim() : '';
  if (address.length < 5 || address.length > 255) {
    return { error: 'Alamat kafe harus 5 hingga 255 karakter' };
  }

  const openUntil =
    typeof body.openUntil === 'string' && body.openUntil.trim()
      ? body.openUntil.trim().slice(0, 40)
      : '22:00 WIB';

  const image =
    typeof body.image === 'string' && body.image.trim().startsWith('/')
      ? body.image.trim().slice(0, 255)
      : '/cafe.jpg';

  const facilities = parseFacilities(body.facilities);
  if (facilities === null) {
    return { error: 'Daftar fasilitas tidak valid' };
  }

  const featured = Boolean(body.featured);

  return {
    data: { id, name, area, address, openUntil, image, facilities, featured },
  };
}

/**
 * Parses a positive integer route parameter safely.
 */
export function parsePositiveIntId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}
