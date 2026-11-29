"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: string;
  name: string;
  role: "user" | "admin";
}

interface CafeSummary {
  id: string;
  name: string;
  location: string;
  rating: number;
  reviewCount: number;
  image: string;
}

const RATING_LABELS: Record<number, string> = {
  1: "1.0 / 5.0 — KURANG MEMUASKAN",
  2: "2.0 / 5.0 — BIASA SAJA",
  3: "3.0 / 5.0 — CUKUP NYAMAN",
  4: "4.0 / 5.0 — SANGAT DIREKOMENDASIKAN!",
  5: "5.0 / 5.0 — WAJIB DIKUNJUNGI!",
};

const FACILITY_OPTIONS = [
  "Ada Wi-Fi",
  "Banyak stopkontak",
  "Area tenang",
  "Area santai luas",
  "Manual brew",
  "Parkir luas",
];

function TulisUlasanContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const cafeId = typeof params?.id === "string" ? params.id : "";
  const editReviewId = searchParams.get("edit")?.trim() || "";
  const isEditMode = Boolean(editReviewId);

  const [user, setUser] = useState<UserSession | null>(null);
  const [cafe, setCafe] = useState<CafeSummary | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [ratingError, setRatingError] = useState("");
  const [textError, setTextError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [conflictReview, setConflictReview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;

    const initPage = async () => {
      if (!cafeId) {
        if (active) {
          setPageError("Kafe tidak ditemukan.");
          setCheckingAuth(false);
        }
        return;
      }

      try {
        const meRes = await fetch("/api/auth/me", { credentials: "include" });
        if (!active) return;

        if (meRes.status === 401 || !meRes.ok) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          const nextPath = editReviewId
            ? `/kafe/${cafeId}/ulas?edit=${encodeURIComponent(editReviewId)}`
            : `/kafe/${cafeId}/ulas`;
          router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
          return;
        }

        const meJson = await meRes.json().catch(() => ({}));
        if (!meJson?.user) {
          router.replace(
            `/login?next=${encodeURIComponent(`/kafe/${cafeId}/ulas`)}`
          );
          return;
        }

        const sessionUser: UserSession = {
          id: String(meJson.user.id),
          name: meJson.user.name,
          role: meJson.user.role,
        };
        setUser(sessionUser);
        if (typeof window !== "undefined") {
          localStorage.setItem("brewspace_user", JSON.stringify(sessionUser));
        }

        const cafeRes = await fetch(`/api/cafes/${encodeURIComponent(cafeId)}`, {
          credentials: "include",
        });
        if (!active) return;

        if (!cafeRes.ok) {
          const errJson = await cafeRes.json().catch(() => ({}));
          setPageError(
            errJson?.error?.message ||
              (cafeRes.status === 404
                ? "Kafe tidak ditemukan di katalog BrewSpace."
                : "Gagal memuat informasi kafe.")
          );
          setCheckingAuth(false);
          return;
        }

        const cafeJson = await cafeRes.json().catch(() => ({}));
        const c = cafeJson?.data;
        if (!c) {
          setPageError("Data kafe tidak valid.");
          setCheckingAuth(false);
          return;
        }

        setCafe({
          id: c.id,
          name: c.name,
          location: c.subtitle || `${c.area}, Bandar Lampung`,
          rating: Number(c.rating) || 0,
          reviewCount: Number(c.reviewCount) || 0,
          image: c.image || "/cafe.jpg",
        });

        if (editReviewId) {
          const revRes = await fetch(
            `/api/reviews/${encodeURIComponent(editReviewId)}`,
            {
              credentials: "include",
            }
          );
          if (!active) return;

          if (revRes.status === 401) {
            router.replace(
              `/login?next=${encodeURIComponent(
                `/kafe/${cafeId}/ulas?edit=${encodeURIComponent(editReviewId)}`
              )}`
            );
            return;
          }

          if (!revRes.ok) {
            const errJson = await revRes.json().catch(() => ({}));
            setPageError(
              errJson?.error?.message ||
                "Ulasan tidak ditemukan atau Anda tidak berhak mengubah ulasan ini."
            );
            setCheckingAuth(false);
            return;
          }

          const revJson = await revRes.json().catch(() => ({}));
          const revData = revJson?.data;
          if (!revData || revData.cafeId !== c.id) {
            setPageError("Data ulasan tidak sesuai dengan kafe ini.");
            setCheckingAuth(false);
            return;
          }

          if (revData.status === "published") {
            setPageError(
              "Ulasan yang sudah dipublikasikan tidak dapat diubah lagi."
            );
            setCheckingAuth(false);
            return;
          }

          setRating(Number(revData.rating) || 0);
          setReviewText(typeof revData.text === "string" ? revData.text : "");
          setSelectedFacilities(
            Array.isArray(revData.facilities) ? revData.facilities : []
          );
        }

        setCheckingAuth(false);
      } catch {
        if (active) {
          setPageError(
            "Tidak dapat terhubung ke server. Periksa koneksi internetmu."
          );
          setCheckingAuth(false);
        }
      }
    };

    initPage();
    return () => {
      active = false;
    };
  }, [router, cafeId, editReviewId]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("brewspace_user");
      }
      setUser(null);
      router.push("/login");
      router.refresh();
    }
  };

  const toggleFacility = (fac: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cafe) return;

    setSubmitError("");
    setConflictReview(false);
    let valid = true;

    if (rating < 1 || rating > 5) {
      setRatingError("Pilih rating 1 sampai 5 bintang terlebih dahulu.");
      valid = false;
    } else {
      setRatingError("");
    }

    const trimmed = reviewText.trim();
    if (trimmed.length < 20 || trimmed.length > 1000) {
      setTextError(
        "Ulasan harus terdiri dari 20 hingga 1000 karakter agar membantu pembaca lain."
      );
      valid = false;
    } else {
      setTextError("");
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      const endpoint = isEditMode
        ? `/api/reviews/${encodeURIComponent(editReviewId)}`
        : "/api/reviews";
      const method = isEditMode ? "PATCH" : "POST";
      const payload = isEditMode
        ? {
            rating,
            text: trimmed,
            facilities: selectedFacilities,
          }
        : {
            cafeId: cafe.id,
            rating,
            text: trimmed,
            facilities: selectedFacilities,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("brewspace_user");
        }
        router.replace(
          `/login?next=/kafe/${cafeId}/ulas&cafe=${encodeURIComponent(cafe.name)}`
        );
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        if (res.status === 409) {
          setConflictReview(true);
        }
        setSubmitError(
          errJson?.error?.message ||
            errJson?.message ||
            `Gagal mengirim ulasan (Kode ${res.status}). Silakan coba lagi.`
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setSubmitError(
        "Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkingAuth) {
    return (
      <div
        className={styles.page}
        style={{ display: "grid", placeItems: "center", padding: "24px" }}
      >
        <div
          className="zine-card"
          style={{ padding: "24px 32px", textAlign: "center" }}
        >
          <p style={{ fontWeight: 800 }}>Memeriksa sesi &amp; memuat formulir...</p>
        </div>
      </div>
    );
  }

  if (pageError || !cafe) {
    return (
      <div
        className={styles.page}
        style={{ display: "grid", placeItems: "center", padding: "24px" }}
      >
        <div
          className="zine-card"
          style={{
            maxWidth: "460px",
            width: "100%",
            padding: "28px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            alignItems: "center",
          }}
        >
          <span className={styles.cafeTag}>Tidak Dapat Memuat</span>
          <h1 style={{ fontSize: "1.8rem", lineHeight: 1.05 }}>
            Formulir Tidak Tersedia
          </h1>
          <p style={{ fontSize: "0.9rem", color: "#4B5563" }}>
            {pageError || "Kafe tidak ditemukan."}
          </p>
          <Link
            href={isEditMode ? "/ulasan-saya" : "/"}
            className={styles.viewReviewsBtn}
          >
            ← Kembali ke {isEditMode ? "Ulasan Saya" : "Katalog"}
          </Link>
        </div>
      </div>
    );
  }

  const allFacilityOptions = Array.from(
    new Set([...FACILITY_OPTIONS, ...selectedFacilities])
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            <Image
              src="/logobs.png"
              alt="Logo BrewSpace"
              width={40}
              height={40}
            />
            <div>
              <div className={styles.brandName}>BrewSpace</div>
              <div className={styles.brandSub}>Jelajahi</div>
            </div>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user ? (
              <>
                <Link
                  href="/ulasan-saya"
                  className={styles.avatarBadge}
                  title={user.name}
                >
                  {user.name.charAt(0).toUpperCase()}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="zine-sticker"
                  style={{ cursor: "pointer" }}
                >
                  Keluar
                </button>
              </>
            ) : (
              <Link href="/login" className="zine-sticker">
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className={styles.subBar}>
        <Link
          href={isEditMode ? "/ulasan-saya" : `/kafe/${cafe.id}`}
          className={styles.subBarLeft}
        >
          ← Batal &amp; Kembali ke {isEditMode ? "Ulasan Saya" : cafe.name}
        </Link>
        <div className={styles.subBarRight}>
          {isEditMode ? "Edit Ulasan" : "Ulasan Baru"}
        </div>
      </div>

      <main className={styles.main}>
        <section>
          <div className={styles.kicker}>
            <span className={styles.redDot} aria-hidden="true" />
            <span>
              {isEditMode
                ? "Pembaruan Ulasan Anggota"
                : "Formulir Redaksi Indie"}
            </span>
          </div>
          <h1 className={styles.pageTitle}>
            {isEditMode ? "Perbarui Ulasanmu" : "Gimana Pengalamanmu?"}
          </h1>
          <p className={styles.pageDesc}>
            {isEditMode
              ? "Setelah diperbarui, ulasan akan berstatus menunggu moderasi ulang sebelum tampil ke publik."
              : "Bagikan catatan jujurmu. Tanpa buzzer, tanpa basa-basi korporat."}
          </p>
        </section>

        <section className={`zine-card ${styles.cafeCard}`}>
          <div className={styles.cafeThumb}>
            <Image
              src={cafe.image || "/cafe.jpg"}
              alt={cafe.name}
              fill
              sizes="72px"
              className={styles.cafeImg}
              unoptimized={Boolean(cafe.image?.startsWith("https://"))}
            />
          </div>
          <div className={styles.cafeMeta}>
            <div className={styles.cafeTopRow}>
              <h2 className={styles.cafeName}>{cafe.name}</h2>
              <span className={styles.cafeTag}>Kafe Lokal</span>
            </div>
            <p className={styles.cafeLoc}>📍 {cafe.location}</p>
            <span className={styles.cafeRatingPill}>
              {cafe.reviewCount > 0
                ? `Rating Komunitas: ${cafe.rating.toFixed(1)} (${cafe.reviewCount} ulasan)`
                : "Belum ada rating publik"}
            </span>
          </div>
        </section>

        {submitted ? (
          <section className={styles.successCard} role="status">
            <div className={styles.successHead}>
              <div className={styles.successIcon}>✓</div>
              <div>
                <h2 className={styles.successTitle}>
                  {isEditMode ? "Perubahan Disimpan!" : "Siap Dikurasi!"}
                </h2>
                <p className={styles.successDesc}>
                  {isEditMode
                    ? "Ulasanmu berhasil diperbarui dan diajukan ulang ke antrean moderasi admin."
                    : "Ulasanmu sudah dikirim dan menunggu moderasi redaksi BrewSpace."}
                </p>
              </div>
            </div>

            <div className={styles.successQuote}>
              “Kurator kami memeriksa setiap ulasan agar rekomendasi tetap
              autentik, independen, dan bebas dari promosi terselubung.”
            </div>

            <div className={styles.successFooter}>
              <span className={styles.statusLabel}>
                Status: Menunggu Moderasi
              </span>
              <Link href="/ulasan-saya" className={styles.viewReviewsBtn}>
                Lihat Ulasan Saya
              </Link>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            {submitError && (
              <div className={styles.inlineError} role="alert">
                <p>{submitError}</p>
                {conflictReview && (
                  <p style={{ marginTop: "6px" }}>
                    <Link
                      href="/ulasan-saya"
                      style={{ textDecoration: "underline", color: "#1D4ED8" }}
                    >
                      Buka Ulasan Saya untuk Edit →
                    </Link>
                  </p>
                )}
              </div>
            )}

            <div className={styles.ratingBox}>
              <div className={styles.sectionLabelRow}>
                <span className={styles.sectionLabel}>
                  Beri Bintang Pengalamanmu (1–5)
                </span>
                <span className={styles.importantBadge}>Penting</span>
              </div>

              <div
                className={styles.starGrid}
                role="radiogroup"
                aria-label="Rating bintang"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setRating(star);
                      setRatingError("");
                    }}
                    className={`${styles.starBtn} ${
                      star <= rating ? styles.starBtnActive : ""
                    }`}
                    aria-label={`${star} bintang`}
                    aria-pressed={star <= rating}
                  >
                    {star <= rating ? "★" : "☆"}
                  </button>
                ))}
              </div>

              {rating > 0 && (
                <div className={styles.ratingFeedback}>
                  <span>★</span>
                  <span>{RATING_LABELS[rating]}</span>
                </div>
              )}

              {ratingError && (
                <div className={styles.inlineError} role="alert">
                  {ratingError}
                </div>
              )}
            </div>

            <div>
              <div className={styles.sectionLabelRow}>
                <label htmlFor="reviewText" className={styles.sectionLabel}>
                  Ceritakan Pengalamanmu
                </label>
                <span className={styles.charCount}>
                  {reviewText.length} / 1000 karakter
                </span>
              </div>

              <textarea
                id="reviewText"
                className={styles.textarea}
                maxLength={1000}
                disabled={isSubmitting}
                placeholder="Ceritakan rasa kopi, suasana tempat, kenyamanan nugas, atau keramahan baristanya..."
                value={reviewText}
                onChange={(e) => {
                  setReviewText(e.target.value);
                  if (e.target.value.trim().length >= 20) setTextError("");
                }}
              />

              {textError ? (
                <div className={styles.inlineError} role="alert">
                  {textError}
                </div>
              ) : (
                <div className={styles.helperBox}>
                  ℹ Isi ulasan 20–1000 karakter untuk membantu kurasi pembaca
                  lain.
                </div>
              )}
            </div>

            <div>
              <div className={styles.sectionLabelRow}>
                <span className={styles.sectionLabel}>
                  Fasilitas yang Dinikmati
                </span>
                <span className={styles.charCount}>Pilih semua yg ada</span>
              </div>

              <div className={styles.facilityGrid}>
                {allFacilityOptions.map((fac) => {
                  const checked = selectedFacilities.includes(fac);
                  return (
                    <label
                      key={fac}
                      className={`${styles.facilityOption} ${
                        checked ? styles.facilityOptionActive : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isSubmitting}
                        onChange={() => toggleFacility(fac)}
                      />
                      <span>{fac}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Menyimpan ulasan..."
                : isEditMode
                  ? "Simpan Perubahan & Ajukan Moderasi →"
                  : "Kirim Ulasan untuk Moderasi →"}
            </button>
          </form>
        )}
      </main>

      <nav className={styles.bottomNav} aria-label="Navigasi bawah">
        <Link href="/" className={styles.bottomNavItem}>
          <span>🧭</span>
          <span>Jelajahi</span>
        </Link>
        <Link href="/ulasan-saya" className={styles.bottomNavItem}>
          <span>💬</span>
          <span>Ulasan</span>
        </Link>
        <Link
          href={`/kafe/${cafe.id}/ulas`}
          className={`${styles.bottomNavItem} ${styles.bottomNavActive}`}
        >
          <span>✎</span>
          <span>Tulis</span>
        </Link>
        {user?.role === "admin" && (
          <Link href="/admin" className={styles.bottomNavItem}>
            <span>🛡</span>
            <span>Moderasi</span>
          </Link>
        )}
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className={styles.bottomNavItem}
          >
            <span>👤</span>
            <span>Keluar</span>
          </button>
        ) : (
          <Link href="/login" className={styles.bottomNavItem}>
            <span>👤</span>
            <span>Akun</span>
          </Link>
        )}
      </nav>
    </div>
  );
}

export default function TulisUlasanPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "24px" }}>Memuat formulir ulasan...</div>
      }
    >
      <TulisUlasanContent />
    </Suspense>
  );
}