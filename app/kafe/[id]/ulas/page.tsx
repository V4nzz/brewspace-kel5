"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: number | string;
  name: string;
  role: "user" | "admin";
}

interface CafeDetailApi {
  id: string;
  name: string;
  area: string;
  address: string;
  image: string;
  reviews: Array<{ rating: number }>;
}

interface MyReviewSummary {
  id: string;
  cafeId: string;
}

const RATING_LABELS: Record<number, string> = {
  1: "1.0 / 5.0 — KURANG MEMUASKAN",
  2: "2.0 / 5.0 — BIASA SAJA",
  3: "3.0 / 5.0 — CUKUP NYAMAN",
  4: "4.0 / 5.0 — SANGAT DIREKOMENDASIKAN!",
  5: "5.0 / 5.0 — WAJIB DIKUNJUNGI!",
};

const FACILITY_OPTIONS = [
  "Wi-Fi Kencang",
  "Ada Colokan",
  "Area Outdoor",
  "Parkir Luas",
];

function TulisUlasanContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const cafeId = typeof params?.id === "string" ? params.id.trim() : "";

  const [user, setUser] = useState<UserSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [cafe, setCafe] = useState<CafeDetailApi | null>(null);
  const [isLoadingCafe, setIsLoadingCafe] = useState(true);
  const [cafeError, setCafeError] = useState<string | null>(null);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);

  const [rating, setRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([
    "Wi-Fi Kencang",
    "Ada Colokan",
  ]);
  const [ratingError, setRatingError] = useState("");
  const [textError, setTextError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const initPage = async () => {
      try {
        const authRes = await fetch("/api/auth/me", { credentials: "include" });
        if (!authRes.ok) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          if (!cancelled) {
            router.replace(
              `/login?next=${encodeURIComponent(`/kafe/${cafeId || "kedai-sela"}/ulas`)}`
            );
          }
          return;
        }

        const authJson = await authRes.json().catch(() => null);
        if (!authJson?.user) {
          if (!cancelled) {
            router.replace(
              `/login?next=${encodeURIComponent(`/kafe/${cafeId || "kedai-sela"}/ulas`)}`
            );
          }
          return;
        }

        if (cancelled) return;
        setUser(authJson.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("brewspace_user", JSON.stringify(authJson.user));
        }
        setCheckingAuth(false);

        if (!cafeId) {
          setCafeError("ID kafe tidak ditemukan.");
          setIsLoadingCafe(false);
          return;
        }

        const [cafeRes, myRes] = await Promise.all([
          fetch(`/api/cafes/${encodeURIComponent(cafeId)}`, {
            credentials: "include",
          }),
          fetch("/api/reviews/me", { credentials: "include" }),
        ]);

        if (cancelled) return;

        const cafeJson = await cafeRes.json().catch(() => null);
        if (!cafeRes.ok || !cafeJson?.data) {
          setCafeError(
            cafeJson?.error?.message || "Kafe tidak ditemukan di database."
          );
          setCafe(null);
        } else {
          setCafe(cafeJson.data);
          setCafeError(null);
        }

        if (myRes.ok) {
          const myJson = await myRes.json().catch(() => ({}));
          const list: MyReviewSummary[] = Array.isArray(myJson)
            ? myJson
            : Array.isArray(myJson?.data)
              ? myJson.data
              : [];
          if (list.some((item) => item.cafeId === cafeId)) {
            setAlreadyReviewed(true);
          }
        }
      } catch {
        if (!cancelled) {
          setCheckingAuth(false);
          setCafeError(
            "Tidak dapat terhubung ke server. Periksa koneksi internetmu."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingCafe(false);
        }
      }
    };

    initPage();
    return () => {
      cancelled = true;
    };
  }, [router, cafeId]);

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
    let valid = true;

    if (rating < 1 || rating > 5) {
      setRatingError("Pilih rating 1 sampai 5 bintang terlebih dahulu.");
      valid = false;
    } else {
      setRatingError("");
    }

    const trimmed = reviewText.trim();
    if (trimmed.length < 20) {
      setTextError(
        "Ceritakan pengalamanmu minimal 20 karakter agar membantu pembaca lain."
      );
      valid = false;
    } else {
      setTextError("");
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          cafeId: cafe.id,
          rating,
          text: trimmed,
          facilities: selectedFacilities,
        }),
      });

      if (res.status === 401) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("brewspace_user");
        }
        router.replace(
          `/login?next=${encodeURIComponent(`/kafe/${cafe.id}/ulas`)}&cafe=${encodeURIComponent(cafe.name)}`
        );
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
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

  if (checkingAuth || isLoadingCafe) {
    return (
      <div
        className={styles.page}
        style={{ display: "grid", placeItems: "center", padding: "24px" }}
      >
        <div
          className="zine-card"
          style={{ padding: "24px 32px", textAlign: "center" }}
        >
          <p style={{ fontWeight: 800 }}>
            {checkingAuth ? "Memeriksa sesi..." : "Memuat informasi kafe..."}
          </p>
        </div>
      </div>
    );
  }

  if (cafeError || !cafe) {
    return (
      <div
        className={styles.page}
        style={{ display: "grid", placeItems: "center", padding: "24px" }}
      >
        <div
          className="zine-card"
          style={{
            padding: "28px 32px",
            textAlign: "center",
            maxWidth: "460px",
          }}
        >
          <h1 style={{ fontSize: "1.3rem", marginBottom: "8px" }}>
            Kafe Tidak Tersedia
          </h1>
          <p style={{ marginBottom: "18px", opacity: 0.85 }}>{cafeError}</p>
          <Link href="/" className="zine-sticker">
            ← Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const avgRating =
    cafe.reviews && cafe.reviews.length > 0
      ? (
          cafe.reviews.reduce((sum, r) => sum + r.rating, 0) /
          cafe.reviews.length
        ).toFixed(1)
      : "Belum ada rating";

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
        <Link href={`/kafe/${cafe.id}`} className={styles.subBarLeft}>
          ← Batal &amp; Kembali ke {cafe.name}
        </Link>
        <div className={styles.subBarRight}>Ulasan</div>
      </div>

      <main className={styles.main}>
        <section>
          <div className={styles.kicker}>
            <span className={styles.redDot} aria-hidden="true" />
            <span>Formulir Redaksi Indie</span>
          </div>
          <h1 className={styles.pageTitle}>Gimana Pengalamanmu?</h1>
          <p className={styles.pageDesc}>
            Bagikan catatan jujurmu. Tanpa buzzer, tanpa basa-basi korporat.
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
            />
          </div>
          <div className={styles.cafeMeta}>
            <div className={styles.cafeTopRow}>
              <h2 className={styles.cafeName}>{cafe.name}</h2>
              <span className={styles.cafeTag}>Kafe Pilihan</span>
            </div>
            <p className={styles.cafeLoc}>📍 {cafe.area}, Bandar Lampung</p>
            <span className={styles.cafeRatingPill}>
              Rating Komunitas: {avgRating}
            </span>
          </div>
        </section>

        {alreadyReviewed && !submitted ? (
          <section className={styles.successCard} role="status">
            <div className={styles.successHead}>
              <div className={styles.successIcon}>✓</div>
              <div>
                <h2 className={styles.successTitle}>
                  Kamu Sudah Mengulas Kafe Ini
                </h2>
                <p className={styles.successDesc}>
                  Setiap pengguna hanya dapat mengirimkan 1 ulasan untuk setiap
                  kafe. Kamu dapat memantau status atau mengedit ulasanmu (jika
                  belum terbit) di halaman Ulasan Saya.
                </p>
              </div>
            </div>

            <div className={styles.successFooter}>
              <Link href={`/kafe/${cafe.id}`} className="zine-sticker">
                ← Kembali ke Detail Kafe
              </Link>
              <Link href="/ulasan-saya" className={styles.viewReviewsBtn}>
                Buka Ulasan Saya
              </Link>
            </div>
          </section>
        ) : submitted ? (
          <section className={styles.successCard} role="status">
            <div className={styles.successHead}>
              <div className={styles.successIcon}>✓</div>
              <div>
                <h2 className={styles.successTitle}>Siap Dikurasi!</h2>
                <p className={styles.successDesc}>
                  Ulasanmu sudah dikirim dan menunggu moderasi redaksi BrewSpace.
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
                {submitError}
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
                  <span>✓</span>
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
                  {reviewText.length} / 500 karakter
                </span>
              </div>

              <textarea
                id="reviewText"
                className={styles.textarea}
                maxLength={500}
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
                  ⓘ Isi ulasan minimal 20 karakter untuk membantu kurasi pembaca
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
                {FACILITY_OPTIONS.map((fac) => {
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
                ? "Mengirim ulasan..."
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