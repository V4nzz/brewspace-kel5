"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.css";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextUrl = searchParams.get("next") || "/";
  const cafeName = searchParams.get("cafe") || "";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !password) {
      setErrorMsg("Email atau kata sandi salah.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: identifier.trim(),
          username: identifier.trim(),
          password,
        }),
      });

      if (!res.ok) {
        if (res.status === 429) {
          setErrorMsg("Terlalu banyak percobaan masuk. Coba lagi dalam 1 menit.");
        } else {
          setErrorMsg("Email atau kata sandi salah.");
        }
        return;
      }

      const json = await res.json().catch(() => ({}));
      const loggedInUser = json?.data ?? json?.user ?? null;

      if (loggedInUser && typeof window !== "undefined") {
        localStorage.setItem("brewspace_user", JSON.stringify(loggedInUser));
      }

      const safeNext =
        nextUrl.startsWith("/") && !nextUrl.startsWith("//") ? nextUrl : "/";
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backLink}>
            ← {cafeName ? `Kembali ke ${cafeName}` : "Kembali ke Katalog"}
          </Link>
        </div>

        <div className={styles.splitGrid}>
          <section className={styles.heroPanel}>
            <span className={styles.passportSticker}>Paspor Anggota</span>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {cafeName && (
                <div className={styles.contextBanner}>
                  → Masuk untuk mengulas {cafeName}
                </div>
              )}

              <h1 className={styles.heroTitle}>
                Gabung &amp; Beri Suaramu di BrewSpace.
              </h1>

              <p className={styles.heroDesc}>
                Komunitas independen pencinta kopi lokal. Masuk untuk menulis
                ulasan, membagikan rekomendasi, dan kurasi tempat ngopi favorit.
              </p>
            </div>

            <div className={styles.heroStats}>
              <div>✓ 100% Ulasan Terverifikasi</div>
              <div>✓ Kolektif Kafe Lokal</div>
            </div>
          </section>

          <section className={styles.formCard}>
            <div className={styles.tabRow}>
              <div className={styles.tabActive}>Masuk Akun</div>
              <Link href="/register" className={styles.tabInactive}>
                Daftar Akun Baru
              </Link>
            </div>

            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                <div>
                  <div className={styles.errorTitle}>Kredensial Tidak Cocok</div>
                  <p>{errorMsg}</p>
                </div>
                <button
                  type="button"
                  className={styles.closeErrorBtn}
                  onClick={() => setErrorMsg("")}
                  aria-label="Tutup pesan galat"
                >
                  ×
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="email" className={styles.label}>
                    Alamat Email / Username Anggota
                  </label>
                  <span className={styles.requiredNote}>*Wajib diisi</span>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="email"
                    type="text"
                    className={styles.input}
                    placeholder="tokita@email.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoComplete="username"
                    required
                  />
                  <span className={styles.inputIcon} aria-hidden="true">
                    @
                  </span>
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="password" className={styles.label}>
                    Kata Sandi
                  </label>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={styles.input}
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className={styles.togglePwBtn}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Tutup" : "Lihat"}
                  </button>
                </div>
              </div>

              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Ingat sesi peninjau saya di perangkat ini</span>
              </label>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
              >
                {loading
                  ? "Memverifikasi..."
                  : cafeName
                    ? `Masuk & Lanjut Mengulas ${cafeName} →`
                    : "Masuk →"}
              </button>
            </form>

            <div className={styles.registerPrompt}>
              Belum punya akun?{" "}
              <Link href="/register" className={styles.registerLink}>
                Daftar gratis dalam 30 detik.
              </Link>
            </div>
          </section>
        </div>

        <div className={`zine-quote ${styles.footerQuote}`}>
          <p>
            “Ulasan di BrewSpace ditulis oleh pelanggan jujur dan barista lokal
            tanpa endorse komersial terselubung.”
          </p>
          <p className={styles.footerQuoteAuthor}>— Redaksi Komunitas Kopi</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div style={{ padding: "24px" }}>Memuat halaman masuk...</div>}
    >
      <LoginContent />
    </Suspense>
  );
}