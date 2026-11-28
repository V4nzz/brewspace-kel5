"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!name.trim() || !username.trim() || !email.trim() || !password) {
      setErrorMsg("Semua kolom wajib diisi.");
      return;
    }

    if (/\s/.test(username.trim())) {
      setErrorMsg("Username tidak boleh mengandung spasi.");
      return;
    }

    if (!email.includes("@")) {
      setErrorMsg("Format alamat email tidak valid.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Kata sandi minimal terdiri dari 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const message =
          typeof data?.error === "string"
            ? data.error
            : data?.error?.message ||
              data?.message ||
              "Gagal mendaftar. Coba username atau email lain.";
        setErrorMsg(message);
        return;
      }

      setSuccessMsg("Akun berhasil dibuat! Mengarahkan ke halaman masuk...");
      setTimeout(() => {
        router.push("/login");
      }, 1200);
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
            ← Kembali ke Katalog
          </Link>
        </div>

        <div className={styles.splitGrid}>
          <section className={styles.heroPanel}>
            <span className={styles.passportSticker}>Paspor Anggota</span>

            <div className={styles.heroBody}>
              <div className={styles.contextBanner}>
                → Daftar Gratis dalam 30 Detik
              </div>

              <h1 className={styles.heroTitle}>
                Jadilah Kurator Kafe Lokal di BrewSpace.
              </h1>

              <p className={styles.heroDesc}>
                Buat akun untuk mulai menulis ulasan jujur, melacak status
                moderasi ulasanmu, dan membantu pencinta kopi menemukan spot
                terbaik.
              </p>
            </div>

            <div className={styles.heroStats}>
              <div>✓ 100% Ulasan Terverifikasi</div>
              <div>✓ Kolektif Kafe Lokal</div>
            </div>
          </section>

          <section className={styles.formCard}>
            <div className={styles.tabRow}>
              <Link href="/login" className={styles.tabInactive}>
                Masuk Akun
              </Link>
              <div className={styles.tabActive}>Daftar Akun Baru</div>
            </div>

            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                <div>
                  <div className={styles.alertTitle}>Pendaftaran Gagal</div>
                  <p>{errorMsg}</p>
                </div>
                <button
                  type="button"
                  className={styles.closeAlertBtn}
                  onClick={() => setErrorMsg("")}
                  aria-label="Tutup pesan galat"
                >
                  ×
                </button>
              </div>
            )}

            {successMsg && (
              <div className={styles.successBox} role="status">
                ✓ {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="name" className={styles.label}>
                    Nama Lengkap
                  </label>
                  <span className={styles.requiredNote}>*Wajib diisi</span>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="name"
                    type="text"
                    className={styles.input}
                    placeholder=" Kazu Tokita"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="username" className={styles.label}>
                    Username
                  </label>
                  <span className={styles.requiredNote}>*Tanpa spasi</span>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="username"
                    type="text"
                    className={styles.input}
                    placeholder="tokita"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="email" className={styles.label}>
                    Alamat Email
                  </label>
                  <span className={styles.requiredNote}>*Wajib diisi</span>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="email"
                    type="email"
                    className={styles.input}
                    placeholder="tokita@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="password" className={styles.label}>
                    Kata Sandi
                  </label>
                  <span className={styles.requiredNote}>Min. 8 karakter</span>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={styles.input}
                    placeholder="Buat kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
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

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label htmlFor="confirmPassword" className={styles.label}>
                    Konfirmasi Kata Sandi
                  </label>
                </div>
                <div className={styles.inputWrap}>
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    className={styles.input}
                    placeholder="Ulangi kata sandi"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading}
              >
                {loading ? "Mendaftarkan..." : "Daftar Akun Baru →"}
              </button>
            </form>

            <div className={styles.loginPrompt}>
              Sudah punya akun?{" "}
              <Link href="/login" className={styles.loginLink}>
                Masuk sekarang.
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