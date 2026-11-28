"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: string;
  name: string;
  role: "user" | "admin";
}

interface PublicReview {
  id: string;
  initials: string;
  author: string;
  handle: string;
  date: string;
  rating: number;
  text: string;
  tags: string[];
  highlightTag?: string;
}

interface CafeDetail {
  id: string;
  name: string;
  area: string;
  areaBadge: string;
  subtitle: string;
  image: string;
  address: string;
  openUntil: string;
  hours: string;
  priceRange: string;
  crowdStatus: string;
  recommendPct: string;
  rating: number;
  reviewCount: number;
  facilities: string[];
  highlightFacility: string;
  editorialQuote: {
    text: string;
    author: string;
  } | null;
  mapsQuery: string;
  featured: boolean;
  reviews: PublicReview[];
}

interface MyReviewSummary {
  id: string;
  cafeId: string;
}

function DetailKafeContent() {
  const params = useParams<{ id: string }>();
  const cafeId = typeof params?.id === "string" ? params.id.trim() : "";

  const [user, setUser] = useState<UserSession | null>(null);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [cafe, setCafe] = useState<CafeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchSessionAndReviewStatus = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (!active) return;

        if (!res.ok) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          setUser(null);
          setAlreadyReviewed(false);
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (!active) return;

        if (data?.user) {
          setUser({
            id: String(data.user.id),
            name: data.user.name,
            role: data.user.role,
          });

          if (cafeId) {
            const myRes = await fetch("/api/reviews/me", {
              credentials: "include",
            });
            if (active && myRes.ok) {
              const myJson = await myRes.json().catch(() => ({}));
              const list: MyReviewSummary[] = Array.isArray(myJson)
                ? myJson
                : Array.isArray(myJson?.data)
                  ? myJson.data
                  : [];
              setAlreadyReviewed(list.some((item) => item.cafeId === cafeId));
            }
          }
        }
      } catch {
        // Tetap tampil sebagai Guest
      }
    };

    fetchSessionAndReviewStatus();
    return () => {
      active = false;
    };
  }, [cafeId]);

  useEffect(() => {
    if (!cafeId) return;

    let cancelled = false;

    const loadCafeDetail = async () => {
      try {
        const res = await fetch(`/api/cafes/${encodeURIComponent(cafeId)}`, {
          credentials: "include",
        });

        if (cancelled) return;

        if (res.status === 404 || res.status === 400) {
          setNotFound(true);
          setCafe(null);
          return;
        }

        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (!res.ok) {
          setErrorMsg(
            json?.error?.message ||
              json?.message ||
              `Gagal memuat detail kafe (Kode ${res.status}).`
          );
          setCafe(null);
          return;
        }

        if (!json?.data) {
          setNotFound(true);
          setCafe(null);
          return;
        }

        setCafe(json.data as CafeDetail);
        setNotFound(false);
        setErrorMsg(null);
      } catch {
        if (!cancelled) {
          setErrorMsg(
            "Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi."
          );
          setCafe(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadCafeDetail();
    return () => {
      cancelled = true;
    };
  }, [cafeId, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setNotFound(false);
    setErrorMsg(null);
    setReloadKey((prev) => prev + 1);
  };

  if (cafeId && isLoading) {
    return (
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <div className={styles.headerLeft}>
              <Link
                href="/"
                className={styles.backIconBtn}
                aria-label="Kembali ke katalog"
              >
                ←
              </Link>
              <span className={styles.headerTitle}>
                BREWSPACE • DETAIL KAFE
              </span>
            </div>
          </div>
        </header>
        <main className={styles.main}>
          <div
            className="zine-card"
            style={{ padding: "28px 24px", textAlign: "center" }}
          >
            <p style={{ fontWeight: 800 }}>Memuat detail kafe...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!cafeId || notFound || !cafe) {
    const isNotFoundState = !cafeId || notFound;

    return (
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <div className={styles.headerLeft}>
              <Link
                href="/"
                className={styles.backIconBtn}
                aria-label="Kembali ke katalog"
              >
                ←
              </Link>
              <span className={styles.headerTitle}>
                BREWSPACE • DETAIL KAFE
              </span>
            </div>
          </div>
        </header>
        <main className={styles.main}>
          <div
            className="zine-card"
            style={{
              padding: "32px 24px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <span className={styles.estTag}>
              {isNotFoundState ? "404 // Kafe Tidak Ditemukan" : "Gagal Memuat"}
            </span>
            <h1 style={{ fontSize: "2rem", lineHeight: 1 }}>
              {isNotFoundState ? "Kafe Tidak Ditemukan" : "Terjadi Kesalahan"}
            </h1>
            <p
              style={{
                fontSize: "0.9rem",
                color: "#4B5563",
                maxWidth: "460px",
              }}
            >
              {errorMsg ||
                "Data kafe yang kamu cari tidak tersedia atau telah dihapus dari katalog BrewSpace."}
            </p>
            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "6px",
                flexWrap: "wrap",
              }}
            >
              {errorMsg && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className={styles.ctaWriteBtn}
                  style={{ width: "auto" }}
                >
                  Coba Lagi
                </button>
              )}
              <Link
                href="/"
                className="zine-sticker"
                style={{ padding: "10px 16px", fontSize: "0.85rem" }}
              >
                ← Kembali ke Katalog
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const hasReviews = cafe.reviews.length > 0;
  const avgRating = hasReviews ? cafe.rating.toFixed(1) : null;

  const writeReviewHref = user
    ? `/kafe/${cafe.id}/ulas`
    : `/login?next=${encodeURIComponent(`/kafe/${cafe.id}/ulas`)}&cafe=${encodeURIComponent(cafe.name)}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLeft}>
            <Link
              href="/"
              className={styles.backIconBtn}
              aria-label="Kembali ke katalog"
            >
              ←
            </Link>
            <span className={styles.headerTitle}>BREWSPACE • DETAIL KAFE</span>
          </div>

          {user ? (
            <Link
              href="/ulasan-saya"
              className={styles.avatarBadge}
              title={`Ulasan Saya (${user.name})`}
            >
              {user.name.charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link href="/login" className="zine-sticker">
              Masuk
            </Link>
          )}
        </div>
      </header>

      <div className={styles.subBar}>
        <Link href="/" className={styles.subBarLeft}>
          ← Kembali ke Katalog
        </Link>
        <div className={styles.subBarRight}>
          {cafe.featured ? "★ Pilihan Redaksi" : `Kafe Lokal • ${cafe.area}`}
        </div>
      </div>

      <main className={styles.main}>
        <section>
          <div className={styles.titleRow}>
            <h1 className={styles.cafeTitle}>{cafe.name}</h1>
            <span className={styles.estTag}>{cafe.areaBadge}</span>
          </div>
          <p className={styles.cafeSub}>📍 {cafe.subtitle}</p>

          <div className={styles.heroImgWrap}>
            <Image
              src={cafe.image || "/cafe.jpg"}
              alt={`Interior ${cafe.name}`}
              fill
              sizes="(max-width: 860px) 100vw, 1000px"
              className={styles.heroImg}
              unoptimized={Boolean(cafe.image?.startsWith("https://"))}
              priority
            />
            <div className={styles.stickerStack}>
              {cafe.facilities[0] && (
                <span className={styles.stickerWhite}>
                  {cafe.facilities[0]}
                </span>
              )}
              {cafe.facilities[1] && (
                <span className={styles.stickerYellow}>
                  {cafe.facilities[1]}
                </span>
              )}
            </div>
            <span className={styles.stickerBlueBottom}>
              ✓ Kurasi Terverifikasi
            </span>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.leftCol}>
            <div className={styles.ratingCard}>
              <div>
                {hasReviews ? (
                  <>
                    <div className={styles.ratingScore}>
                      ★ {avgRating}{" "}
                      <span className={styles.ratingOutOf}>/ 5.0</span>
                    </div>
                    <p className={styles.ratingMeta}>
                      Berdasarkan <strong>{cafe.reviewCount} ulasan publik</strong>{" "}
                      terverifikasi
                    </p>
                  </>
                ) : (
                  <>
                    <div className={styles.ratingScore}>Belum ada rating</div>
                    <p className={styles.ratingMeta}>
                      Jadilah yang pertama menulis ulasan untuk kafe ini.
                    </p>
                  </>
                )}
              </div>

              <div className={styles.crowdBox}>
                <span className={styles.crowdBadge}>{cafe.crowdStatus}</span>
                <span className={styles.recommendText}>
                  {cafe.recommendPct}
                </span>
              </div>
            </div>

            {alreadyReviewed ? (
              <Link
                href="/ulasan-saya"
                className={styles.ctaWriteBtn}
                style={{ opacity: 0.9 }}
              >
                ✓ Kamu Sudah Mengulas Kafe Ini — Lihat di Ulasan Saya
              </Link>
            ) : (
              <Link href={writeReviewHref} className={styles.ctaWriteBtn}>
                ✎ Tulis Ulasan untuk Kafe Ini
              </Link>
            )}

            {cafe.editorialQuote && (
              <article className={styles.editorialCard}>
                <span className={styles.editorialBadge}>Kutipan Redaksi</span>
                <p className={styles.editorialQuote}>
                  “{cafe.editorialQuote.text}”
                </p>
                <p className={styles.editorialAuthor}>
                  — {cafe.editorialQuote.author}
                </p>
              </article>
            )}

            <section className={`zine-card ${styles.specsCard}`}>
              <h2 className={styles.cardHeading}>Fakta &amp; Spesifikasi Kedai</h2>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Alamat Lengkap</span>
                <span className={styles.specValue}>{cafe.address}</span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Jam Operasional</span>
                <span className={styles.specValue}>{cafe.hours}</span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Kisaran Harga</span>
                <span className={styles.specValue}>{cafe.priceRange}</span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Fasilitas Tersedia</span>
                <div className={styles.facilityWrap}>
                  {cafe.facilities.length > 0 ? (
                    cafe.facilities.map((fac) => (
                      <span
                        key={fac}
                        className={`zine-sticker ${
                          fac === cafe.highlightFacility
                            ? styles.facilityHighlight
                            : ""
                        }`}
                      >
                        ✓ {fac}
                      </span>
                    ))
                  ) : (
                    <span className={styles.specValue}>
                      Belum ada data fasilitas
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section>
              <div className={styles.locationHeader}>
                <h2
                  className={styles.cardHeading}
                  style={{ borderBottom: "none", paddingBottom: 0 }}
                >
                  Titik Lokasi
                </h2>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cafe.mapsQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.mapsLink}
                >
                  Buka di Maps →
                </a>
              </div>
              <div className={styles.mapBox}>
                <span className={styles.mapPin}>📍 {cafe.address}</span>
              </div>
            </section>
          </div>

          <div className={styles.rightCol}>
            <section>
              <div className={styles.reviewHeader}>
                <h2
                  className={styles.cardHeading}
                  style={{ borderBottom: "none", paddingBottom: 0 }}
                >
                  Suara Komunitas
                  <span className={styles.reviewCountBadge}>
                    {cafe.reviews.length}
                  </span>
                </h2>
                <span className={styles.reviewerDate}>Terbaru</span>
              </div>

              {cafe.reviews.length === 0 ? (
                <div className={`zine-card ${styles.reviewCard}`}>
                  <p className={styles.reviewBody}>
                    Belum ada ulasan publik yang disetujui untuk kafe ini.
                    Jadilah kontributor pertama!
                  </p>
                </div>
              ) : (
                <div className={styles.reviewList}>
                  {cafe.reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className={`zine-card ${styles.reviewCard}`}
                    >
                      <div className={styles.reviewTop}>
                        <div className={styles.reviewerInfo}>
                          <div className={styles.reviewerAvatar}>
                            {rev.initials}
                          </div>
                          <div>
                            <div className={styles.reviewerName}>
                              {rev.author}{" "}
                              <span className={styles.reviewerDate}>
                                {rev.handle}
                              </span>
                            </div>
                            <div className={styles.reviewerDate}>{rev.date}</div>
                          </div>
                        </div>
                        <div
                          className={styles.stars}
                          aria-label={`Rating ${rev.rating} dari 5`}
                        >
                          {"★".repeat(rev.rating)}
                          {"☆".repeat(5 - rev.rating)}
                        </div>
                      </div>

                      <p className={styles.reviewBody}>“{rev.text}”</p>

                      <div className={styles.reviewTags}>
                        {rev.highlightTag && (
                          <span
                            className={`zine-sticker ${styles.facilityHighlight}`}
                          >
                            {rev.highlightTag}
                          </span>
                        )}
                        {rev.tags.map((tag) => (
                          <span key={tag} className="zine-sticker">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <div className={styles.transparencyBox}>
              <strong>Transparansi BrewSpace:</strong> Semua ulasan telah lolos
              moderasi ketat kurator komunitas untuk menjaga keaslian
              rekomendasi.
            </div>
            <p className={styles.curatorNote}>
              *Catatan kurator: Kafe baru belum memiliki badge bintang sampai
              memiliki minimal 3 ulasan publik terverifikasi.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DetailKafePage() {
  return (
    <Suspense
      fallback={<div style={{ padding: "24px" }}>Memuat detail kafe...</div>}
    >
      <DetailKafeContent />
    </Suspense>
  );
}