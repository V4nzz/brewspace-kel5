// lib/rate-limit.ts

interface RateLimitStore {
  count: number;
  startTime: number;
}

const loginAttempts = new Map<string, RateLimitStore>();

export function checkRateLimit(ip: string): {
  success: boolean;
  remaining: number;
} {
  const now = Date.now();
  const windowMs = 60 * 1000; // Jendela waktu 1 menit
  const maxAttempts = 5; // Batas maksimal percobaan SUKSES/VALID sebelum diblokir (artinya percobaan ke-6 gagal/dibatasi)

  if (!loginAttempts.has(ip)) {
    loginAttempts.set(ip, { count: 1, startTime: now });
    return { success: true, remaining: maxAttempts - 1 };
  }

  const data = loginAttempts.get(ip)!;

  // Reset jika sudah melewati 1 menit
  if (now - data.startTime > windowMs) {
    loginAttempts.set(ip, { count: 1, startTime: now });
    return { success: true, remaining: maxAttempts - 1 };
  }

  // Jika sudah mencapai batas (5 kali, maka ke-6 akan ditolak)
  if (data.count >= maxAttempts) {
    return { success: false, remaining: 0 };
  }

  data.count += 1;
  return { success: true, remaining: maxAttempts - data.count };
}
