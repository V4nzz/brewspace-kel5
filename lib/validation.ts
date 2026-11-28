import 'server-only';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LOCAL_IMAGE_PATH_REGEX = /^\/(?!\/)[\w./-]+$/;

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
  areaBadge: string;
  subtitle: string;
  hours: string;
  priceRange: string;
  crowdStatus: string;
  editorialQuoteText: string | null;
  editorialQuoteAuthor: string | null;
  highlightFacility: string | null;
  mapsQuery: string | null;
}

export type ValidatedCafePatchInput = Partial<Omit<ValidatedCafeInput, 'id'>>;

export interface CafeDbRow {
  id: string;
  name: string;
  area: string;
  address: string;
  open_until: string;
  image: string;
  facilities: string[] | null;
  featured: boolean;
  area_badge?: string | null;
  subtitle?: string | null;
  hours?: string | null;
  price_range?: string | null;
  crowd_status?: string | null;
  editorial_quote_text?: string | null;
  editorial_quote_author?: string | null;
  highlight_facility?: string | null;
  maps_query?: string | null;
  created_at?: Date | string;
  updated_at?: Date | string;
}

function hasOwn(obj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function parseRequiredString(
  raw: unknown,
  label: string,
  minLen: number,
  maxLen: number
): { value?: string; error?: string } {
  if (typeof raw !== 'string') {
    return { error: `${label} harus berupa teks` };
  }
  const trimmed = raw.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    return { error: `${label} harus ${minLen} hingga ${maxLen} karakter` };
  }
  return { value: trimmed };
}

function parseOptionalString(
  raw: unknown,
  label: string,
  maxLen: number,
  defaultVal: string | null = null
): { value?: string | null; error?: string } {
  if (raw === undefined) {
    return { value: defaultVal };
  }
  if (raw === null) {
    return { value: null };
  }
  if (typeof raw !== 'string') {
    return { error: `${label} harus berupa teks` };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: defaultVal };
  }
  if (trimmed.length > maxLen) {
    return { error: `${label} maksimal ${maxLen} karakter` };
  }
  return { value: trimmed };
}

/**
 * Validates cafe image paths/URLs strictly (allows safe local '/...' paths or 'https://' URLs).
 */
export function parseCafeImage(
  raw: unknown,
  allowDefaultWhenUndefined = true
): { value?: string; error?: string } {
  if (raw === undefined) {
    return allowDefaultWhenUndefined ? { value: '/cafe.jpg' } : {};
  }
  if (typeof raw !== 'string') {
    return { error: 'Path gambar kafe harus berupa teks' };
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) {
    return { error: 'Path atau URL gambar kafe harus 1 hingga 500 karakter' };
  }
  if (!trimmed.includes('..') && LOCAL_IMAGE_PATH_REGEX.test(trimmed)) {
    return { value: trimmed };
  }
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' && parsed.hostname) {
        return { value: trimmed };
      }
    } catch {
      // fall through to error
    }
  }
  return {
    error: 'Gambar kafe harus berupa path lokal yang valid (contoh: /cafe.jpg) atau URL HTTPS',
  };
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
    return {
      error: 'Daftar fasilitas tidak valid (maksimal 10 item, masing-masing <= 50 karakter)',
    };
  }

  return { data: { rating, text, facilities } };
}

/**
 * Validates full cafe creation payload for Admin POST.
 */
export function validateCafeInput(
  body: Record<string, unknown>,
  requireId = true
): { data?: ValidatedCafeInput; error?: string } {
  let id = '';
  if (requireId) {
    if (
      typeof body.id !== 'string' ||
      !SLUG_REGEX.test(body.id.trim()) ||
      body.id.trim().length > 80
    ) {
      return {
        error: 'ID kafe harus berupa slug huruf kecil/angka/strip (maks 80 karakter)',
      };
    }
    id = body.id.trim();
  }

  const name = parseRequiredString(body.name, 'Nama kafe', 2, 120);
  if (name.error || !name.value) return { error: name.error };

  const area = parseRequiredString(body.area, 'Area kafe', 2, 80);
  if (area.error || !area.value) return { error: area.error };

  const address = parseRequiredString(body.address, 'Alamat kafe', 5, 255);
  if (address.error || !address.value) return { error: address.error };

  const openUntil = parseOptionalString(body.openUntil, 'Jam tutup', 40, '22:00 WIB');
  if (openUntil.error) return { error: openUntil.error };

  const image = parseCafeImage(body.image, true);
  if (image.error || !image.value) return { error: image.error };

  const facilities = parseFacilities(body.facilities);
  if (facilities === null) {
    return { error: 'Daftar fasilitas tidak valid' };
  }

  if (body.featured !== undefined && typeof body.featured !== 'boolean') {
    return { error: 'Field featured harus berupa boolean' };
  }
  const featured = Boolean(body.featured);

  const areaBadge = parseOptionalString(body.areaBadge, 'Badge area', 80, '');
  if (areaBadge.error) return { error: areaBadge.error };

  const subtitle = parseOptionalString(body.subtitle, 'Subjudul kafe', 160, '');
  if (subtitle.error) return { error: subtitle.error };

  const hours = parseOptionalString(
    body.hours,
    'Jam operasional',
    80,
    'Setiap Hari (08:00 – 22:00 WIB)'
  );
  if (hours.error) return { error: hours.error };

  const priceRange = parseOptionalString(
    body.priceRange,
    'Kisaran harga',
    80,
    'Rp18.000 – Rp40.000 / porsi'
  );
  if (priceRange.error) return { error: priceRange.error };

  const crowdStatus = parseOptionalString(
    body.crowdStatus,
    'Status keramaian',
    60,
    'Cukup Ramai'
  );
  if (crowdStatus.error) return { error: crowdStatus.error };

  const editorialQuoteText = parseOptionalString(
    body.editorialQuoteText,
    'Kutipan redaksi',
    1000,
    null
  );
  if (editorialQuoteText.error) return { error: editorialQuoteText.error };

  const editorialQuoteAuthor = parseOptionalString(
    body.editorialQuoteAuthor,
    'Penulis kutipan redaksi',
    120,
    null
  );
  if (editorialQuoteAuthor.error) return { error: editorialQuoteAuthor.error };

  const highlightFacility = parseOptionalString(
    body.highlightFacility,
    'Fasilitas unggulan',
    80,
    null
  );
  if (highlightFacility.error) return { error: highlightFacility.error };

  const mapsQuery = parseOptionalString(body.mapsQuery, 'Query Maps', 160, null);
  if (mapsQuery.error) return { error: mapsQuery.error };

  return {
    data: {
      id,
      name: name.value,
      area: area.value,
      address: address.value,
      openUntil: openUntil.value ?? '22:00 WIB',
      image: image.value,
      facilities,
      featured,
      areaBadge: areaBadge.value ?? '',
      subtitle: subtitle.value ?? '',
      hours: hours.value ?? 'Setiap Hari (08:00 – 22:00 WIB)',
      priceRange: priceRange.value ?? 'Rp18.000 – Rp40.000 / porsi',
      crowdStatus: crowdStatus.value ?? 'Cukup Ramai',
      editorialQuoteText: editorialQuoteText.value ?? null,
      editorialQuoteAuthor: editorialQuoteAuthor.value ?? null,
      highlightFacility: highlightFacility.value ?? null,
      mapsQuery: mapsQuery.value ?? null,
    },
  };
}

/**
 * Validates partial cafe update payload for Admin PATCH without overwriting omitted fields.
 */
export function validateCafePatchInput(
  body: Record<string, unknown>
): { data?: ValidatedCafePatchInput; error?: string } {
  const data: ValidatedCafePatchInput = {};

  if (hasOwn(body, 'name')) {
    const res = parseRequiredString(body.name, 'Nama kafe', 2, 120);
    if (res.error) return { error: res.error };
    data.name = res.value;
  }

  if (hasOwn(body, 'area')) {
    const res = parseRequiredString(body.area, 'Area kafe', 2, 80);
    if (res.error) return { error: res.error };
    data.area = res.value;
  }

  if (hasOwn(body, 'address')) {
    const res = parseRequiredString(body.address, 'Alamat kafe', 5, 255);
    if (res.error) return { error: res.error };
    data.address = res.value;
  }

  if (hasOwn(body, 'openUntil')) {
    const res = parseRequiredString(body.openUntil, 'Jam tutup', 1, 40);
    if (res.error) return { error: res.error };
    data.openUntil = res.value;
  }

  if (hasOwn(body, 'image')) {
    const res = parseCafeImage(body.image, false);
    if (res.error) return { error: res.error };
    data.image = res.value;
  }

  if (hasOwn(body, 'facilities')) {
    const facilities = parseFacilities(body.facilities);
    if (facilities === null) return { error: 'Daftar fasilitas tidak valid' };
    data.facilities = facilities;
  }

  if (hasOwn(body, 'featured')) {
    if (typeof body.featured !== 'boolean') {
      return { error: 'Field featured harus berupa boolean' };
    }
    data.featured = body.featured;
  }

  if (hasOwn(body, 'areaBadge')) {
    const res = parseOptionalString(body.areaBadge, 'Badge area', 80, '');
    if (res.error) return { error: res.error };
    data.areaBadge = res.value ?? '';
  }

  if (hasOwn(body, 'subtitle')) {
    const res = parseOptionalString(body.subtitle, 'Subjudul kafe', 160, '');
    if (res.error) return { error: res.error };
    data.subtitle = res.value ?? '';
  }

  if (hasOwn(body, 'hours')) {
    const res = parseRequiredString(body.hours, 'Jam operasional', 2, 80);
    if (res.error) return { error: res.error };
    data.hours = res.value;
  }

  if (hasOwn(body, 'priceRange')) {
    const res = parseRequiredString(body.priceRange, 'Kisaran harga', 2, 80);
    if (res.error) return { error: res.error };
    data.priceRange = res.value;
  }

  if (hasOwn(body, 'crowdStatus')) {
    const res = parseRequiredString(body.crowdStatus, 'Status keramaian', 2, 60);
    if (res.error) return { error: res.error };
    data.crowdStatus = res.value;
  }

  if (hasOwn(body, 'editorialQuoteText')) {
    const res = parseOptionalString(body.editorialQuoteText, 'Kutipan redaksi', 1000, null);
    if (res.error) return { error: res.error };
    data.editorialQuoteText = res.value ?? null;
  }

  if (hasOwn(body, 'editorialQuoteAuthor')) {
    const res = parseOptionalString(
      body.editorialQuoteAuthor,
      'Penulis kutipan redaksi',
      120,
      null
    );
    if (res.error) return { error: res.error };
    data.editorialQuoteAuthor = res.value ?? null;
  }

  if (hasOwn(body, 'highlightFacility')) {
    const res = parseOptionalString(body.highlightFacility, 'Fasilitas unggulan', 80, null);
    if (res.error) return { error: res.error };
    data.highlightFacility = res.value ?? null;
  }

  if (hasOwn(body, 'mapsQuery')) {
    const res = parseOptionalString(body.mapsQuery, 'Query Maps', 160, null);
    if (res.error) return { error: res.error };
    data.mapsQuery = res.value ?? null;
  }

  if (Object.keys(data).length === 0) {
    return { error: 'Minimal satu field yang valid harus dikirim untuk pembaruan' };
  }

  return { data };
}

/**
 * Serializes a database row from public.cafes into camelCase API output.
 */
export function serializeAdminCafe(row: CafeDbRow) {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    address: row.address,
    openUntil: row.open_until,
    image: row.image,
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    featured: Boolean(row.featured),
    areaBadge: row.area_badge || '',
    subtitle: row.subtitle || '',
    hours: row.hours || 'Setiap Hari (08:00 – 22:00 WIB)',
    priceRange: row.price_range || 'Rp18.000 – Rp40.000 / porsi',
    crowdStatus: row.crowd_status || 'Cukup Ramai',
    editorialQuoteText: row.editorial_quote_text ?? null,
    editorialQuoteAuthor: row.editorial_quote_author ?? null,
    highlightFacility: row.highlight_facility ?? null,
    mapsQuery: row.maps_query ?? null,
    ...(row.created_at ? { createdAt: row.created_at } : {}),
    ...(row.updated_at ? { updatedAt: row.updated_at } : {}),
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
