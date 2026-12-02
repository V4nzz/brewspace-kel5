// docs/testing/fuzz-inputs.mjs
// Skrip fuzzing sederhana untuk 2 input: GET /api/cafes?q= dan POST /api/reviews
// Menjalankan pengujian terhadap server lokal (default: http://localhost:3000)
// Hasil disimpan ke docs/testing/evidence/fuzz-results.json dan fuzz-results.md

import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const RUN_ID = Date.now().toString(36);
const FUZZ_USER = {
  username: `fuzz_${RUN_ID}`,
  name: 'Fuzz Tester',
  email: `fuzz_${RUN_ID}@example.com`,
  password: 'FuzzPassword123!',
};

function extractCookie(res) {
  const raw =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : res.headers.get('set-cookie')
        ? [res.headers.get('set-cookie')]
        : [];
  return raw.map((c) => c.split(';')[0]).filter(Boolean).join('; ');
}

async function main() {
  const results = [];

  // 1. Fuzzing GET /api/cafes?q=
  const searchPayloads = [
    { label: 'SQLi klasik', value: "' OR 1=1 --" },
    { label: 'XSS script tag', value: '<script>alert(1)</script>' },
    { label: 'Karakter khusus', value: "!@#$%^&*()_+-=[]{}|;:',.<>?/`~" },
    { label: 'String sangat panjang (5000 char)', value: 'A'.repeat(5000) },
    { label: 'Null byte & newline', value: 'kopi\0\r\n--' },
    { label: 'Unicode / Emoji', value: '☕🔥🚀 café' },
  ];

  console.log('=== [1/2] Fuzzing GET /api/cafes?q= ===');
  for (const p of searchPayloads) {
    const url = `${BASE_URL}/api/cafes?q=${encodeURIComponent(p.value)}`;
    const res = await fetch(url);
    const bodyText = await res.text();
    const entry = {
      endpoint: 'GET /api/cafes?q=',
      case: p.label,
      payloadPreview: p.value.length > 60 ? `${p.value.slice(0, 60)}... (${p.value.length} chars)` : p.value,
      status: res.status,
      crashed5xx: res.status >= 500,
      responsePreview: bodyText.slice(0, 120),
    };
    results.push(entry);
    console.log(`- [${entry.status}] ${entry.case}`);
  }

  // 2. Siapkan sesi user untuk Fuzzing POST /api/reviews
  console.log('\n=== Menyiapkan akun uji fuzzing ===');
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
    body: JSON.stringify(FUZZ_USER),
  });
  if (!regRes.ok) {
    throw new Error(`Gagal registrasi akun fuzz (${regRes.status}): ${await regRes.text()}`);
  }

  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
    body: JSON.stringify({ identifier: FUZZ_USER.username, password: FUZZ_USER.password }),
  });
  if (!loginRes.ok) {
    throw new Error(`Gagal login akun fuzz (${loginRes.status}): ${await loginRes.text()}`);
  }
  const cookie = extractCookie(loginRes);

  // 3. Fuzzing POST /api/reviews
  const reviewPayloads = [
    {
      label: 'Rating negatif (-1)',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: -1,
        text: 'Ini adalah teks ulasan uji fuzzing dengan rating negatif.',
        facilities: ['Ada Wi-Fi'],
      }),
    },
    {
      label: 'Rating di luar batas (999)',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 999,
        text: 'Ini adalah teks ulasan uji fuzzing dengan rating 999.',
        facilities: ['Ada Wi-Fi'],
      }),
    },
    {
      label: 'Rating tipe string ("lima")',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 'lima',
        text: 'Ini adalah teks ulasan uji fuzzing dengan rating bertipe string.',
        facilities: [],
      }),
    },
    {
      label: 'Teks terlalu pendek (< 20 char)',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 4,
        text: 'Terlalu pendek',
        facilities: [],
      }),
    },
    {
      label: 'Teks sangat panjang (3000 char)',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 4,
        text: 'X'.repeat(3000),
        facilities: [],
      }),
    },
    {
      label: 'Path traversal pada cafeId (../admin)',
      rawBody: JSON.stringify({
        cafeId: '../admin',
        rating: 4,
        text: 'Uji path traversal pada field cafeId di endpoint ulasan.',
        facilities: [],
      }),
    },
    {
      label: 'Tipe facilities bukan array',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 4,
        text: 'Uji tipe data salah pada field facilities (string, bukan array).',
        facilities: 'Ada Wi-Fi',
      }),
    },
    {
      label: 'Malformed JSON',
      rawBody: '{"cafeId":"kedai-sela","rating":5,',
    },
    {
      label: 'XSS payload dalam teks ulasan (valid length)',
      rawBody: JSON.stringify({
        cafeId: 'kedai-sela',
        rating: 5,
        text: '<script>alert(1)</script> Ulasan ini menguji penanganan tag HTML oleh server.',
        facilities: ['<b>Wi-Fi</b>'],
      }),
    },
  ];

  console.log('\n=== [2/2] Fuzzing POST /api/reviews ===');
  for (const p of reviewPayloads) {
    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: BASE_URL,
        Cookie: cookie,
      },
      body: p.rawBody,
    });
    const bodyText = await res.text();
    const entry = {
      endpoint: 'POST /api/reviews',
      case: p.label,
      payloadPreview:
        p.rawBody.length > 90 ? `${p.rawBody.slice(0, 90)}... (${p.rawBody.length} chars)` : p.rawBody,
      status: res.status,
      crashed5xx: res.status >= 500,
      responsePreview: bodyText.slice(0, 140),
    };
    results.push(entry);
    console.log(`- [${entry.status}] ${entry.case}`);
  }

  // Logout bersih
  await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { Origin: BASE_URL, Cookie: cookie },
  }).catch(() => {});

  const evidenceDir = resolve(process.cwd(), 'docs/testing/evidence');
  mkdirSync(evidenceDir, { recursive: true });

  const jsonPath = resolve(evidenceDir, 'fuzz-results.json');
  writeFileSync(
    jsonPath,
    JSON.stringify({ executedAt: new Date().toISOString(), baseUrl: BASE_URL, results }, null, 2),
    'utf8'
  );

  const mdLines = [
    '# Hasil Fuzzing Sederhana — BrewSpace',
    '',
    `- Tanggal eksekusi: ${new Date().toISOString()}`,
    `- Target: \`${BASE_URL}\` (mode produksi \`npm run start\`)`,
    `- Total kasus uji: ${results.length}`,
    `- Crash / HTTP 5xx: ${results.filter((r) => r.crashed5xx).length}`,
    '',
    '| Endpoint | Kasus Uji | HTTP Status | Respons Singkat |',
    '|---|---|---|---|',
    ...results.map(
      (r) =>
        `| \`${r.endpoint}\` | ${r.case} | \`${r.status}\` | \`${r.responsePreview.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')}\` |`
    ),
    '',
  ];
  const mdPath = resolve(evidenceDir, 'fuzz-results.md');
  writeFileSync(mdPath, mdLines.join('\n'), 'utf8');

  console.log(`\nSelesai! Laporan disimpan ke:\n- ${jsonPath}\n- ${mdPath}`);
}

main().catch((err) => {
  console.error('[FUZZ ERROR]:', err.message);
  process.exit(1);
});
