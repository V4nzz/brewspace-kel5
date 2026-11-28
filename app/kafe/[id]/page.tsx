"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: number | string;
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
}

interface CafeDetailApi {
  id: string;
  name: string;
  area: string;
  address: string;
  openUntil: string;
  image: string;
  facilities: string[];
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
  const [hasReviewedCafe, setHasReviewedCafe] = useState<boolean>(false);
  const [cafe, setCafe] = useState<CafeDetailApi | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(cafeId));
  const [errorMsg, setErrorMsg] = useState<string | null>(
    cafeId ? null : "ID kafe tidak ditemukan."
  );
  const [isNotFound, setIsNotFound] = useState<boolean>(!cafeId);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;

    const fetchSessionAndReviewStatus = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (!res.ok || cancelled) return;

        const data = await res.json().catch(() => null);
        if (!data?.user || cancelled) return;

        setUser(data.user);

        if (!cafeId) return;

        const myRes = await fetch("/api/reviews/me", {
          credentials: "include",
        });
        if (!myRes.ok || cancelled) return;

        const myJson = await myRes.json().catch(() => ({}));
        const list: MyReviewSummary[] = Array.isArray(myJson)
          ? myJson
          : Array.isArray(myJson?.data)
            ? myJson.data
            : [];

        const alreadyReviewed = list.some((r) => r.cafeId === cafeId);
        if (!cancelled) {
          setHasReviewedCafe(alreadyReviewed);
        }
      } catch {
      }
    };

    fetchSessionAndReviewStatus();
    return () => {
      cancelled = true;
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

        const json = await res.json().catch(() => null);
        if (cancelled) return;

        if (!res.ok) {
          if (res.status === 404 || res.status === 400) {
            setIsNotFound(true);
          }
          setErrorMsg(
            json?.error?.message || "Gagal memuat detail kafe dari server."
          );
          setCafe(null);
          return;
        }

        const detail: CafeDetailApi | null = json?.data ?? null;
        if (!detail) {
          setIsNotFound(true);
          setErrorMsg("Data kafe tidak ditemukan.");
          setCafe(null);
          return;
        }

        setCafe(detail);
      } catch {
        if (!cancelled) {
          setErrorMsg(
            "Terjadi gangguan jaringan. Periksa koneksi lalu coba lagi."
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
    setErrorMsg(null);
    setIsNotFound(false);
    setReloadKey((prev) => prev + 1);
  };

  if (isLoading) {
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
          </div>
        </header>
        <main className={styles.main}>
          <div
            className="zine-card"
            style={{ padding: "32px", textAlign: "center" }}
          >
            <p style={{ fontWeight: 700, marginBottom: "8px" }}>
              Memuat detail kafe...
            </p>
            <p style={{ fontSize: "0.9rem", opacity: 0.75 }}>
              Mengambil informasi kedai dan ulasan terverifikasi dari server.
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (errorMsg || !cafe) {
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
          </div>
        </header>
        <main className={styles.main}>
          <div
            className="zine-card"
            style={{ padding: "32px", textAlign: "center" }}
          >
            <h1 style={{ fontSize: "1.4rem", marginBottom: "8px" }}>
              {isNotFound ? "Kafe Tidak Ditemukan" : "Gagal Memuat Kafe"}
            </h1>
            <p style={{ marginBottom: "20px", opacity: 0.85 }}>{errorMsg}</p>
            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              {!isNotFound && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="zine-sticker"
                  style={{ cursor: "pointer" }}
                >
                  Coba Lagi
                </button>
              )}
              <Link href="/" className="zine-sticker">
                ← Kembali ke Katalog
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const hasReviews = cafe.reviews.length > 0;
  const avgRating = hasReviews
    ? (
        cafe.reviews.reduce((sum, r) => sum + r.rating, 0) / cafe.reviews.length
      ).toFixed(1)
    : null;

  const latestQuote = hasReviews
    ? {
        text: cafe.reviews[0].text,
        author: `${cafe.reviews[0].author.toUpperCase()} (${cafe.reviews[0].handle})`,
      }
    : {
        text: "Kafe pilihan komunitas di Bandar Lampung. Tulis ulasan pertamamu untuk membantu pengunjung lain!",
        author: "REDAKSI BREWSPACE",
      };

  const mapsQuery = encodeURIComponent(`${cafe.name} ${cafe.address}`);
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
          {cafe.featured ? "★ Pilihan Redaksi" : "✓ Kurasi BrewSpace"}
        </div>
      </div>

      <main className={styles.main}>
        <section>
          <div className={styles.titleRow}>
            <h1 className={styles.cafeTitle}>{cafe.name}</h1>
            <span className={styles.estTag}>{cafe.area}</span>
          </div>
          <p className={styles.cafeSub}>
            📍 {cafe.area}, Bandar Lampung • Kedai Kopi Lokal
          </p>

          <div className={styles.heroImgWrap}>
            <Image
              src={cafe.image || "/cafe.jpg"}
              alt={`Interior ${cafe.name}`}
              fill
              sizes="(max-width: 860px) 100vw, 1000px"
              className={styles.heroImg}
              priority
            />
            {cafe.facilities.length > 0 && (
              <div className={styles.stickerStack}>
                {cafe.facilities.slice(0, 2).map((fac, idx) => (
                  <span
                    key={fac}
                    className={
                      idx === 0 ? styles.stickerWhite : styles.stickerYellow
                    }
                  >
                    {fac}
                  </span>
                ))}
              </div>
            )}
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
                      Berdasarkan{" "}
                      <strong>{cafe.reviews.length} ulasan publik</strong>{" "}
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
                <span className={styles.crowdBadge}>
                  {cafe.featured ? "Favorit Lokal" : "Terverifikasi"}
                </span>
                <span className={styles.recommendText}>
                  {hasReviews
                    ? `${cafe.reviews.length} Ulasan`
                    : "Baru Ditambahkan"}
                </span>
              </div>
            </div>

            {hasReviewedCafe ? (
              <Link
                href="/ulasan-saya"
                className={styles.ctaWriteBtn}
                style={{ background: "#FFE34D", color: "#111" }}
              >
                ✓ Kamu Sudah Mengulas Kafe Ini (Lihat di Ulasan Saya)
              </Link>
            ) : (
              <Link href={writeReviewHref} className={styles.ctaWriteBtn}>
                ✎ Tulis Ulasan untuk Kafe Ini
              </Link>
            )}

            <article className={styles.editorialCard}>
              <span className={styles.editorialBadge}>
                {hasReviews ? "Kutipan Komunitas" : "Catatan Redaksi"}
              </span>
              <p className={styles.editorialQuote}>“{latestQuote.text}”</p>
              <p className={styles.editorialAuthor}>— {latestQuote.author}</p>
            </article>

            <section className={`zine-card ${styles.specsCard}`}>
              <h2 className={styles.cardHeading}>Fakta & Spesifikasi Kedai</h2>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Alamat Lengkap</span>
                <span className={styles.specValue}>{cafe.address}</span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Jam Operasional</span>
                <span className={styles.specValue}>
                  {cafe.openUntil
                    ? `Buka hingga ${cafe.openUntil}`
                    : "Cek langsung di lokasi"}
                </span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Fasilitas Tersedia</span>
                <div className={styles.facilityWrap}>
                  {cafe.facilities.length > 0 ? (
                    cafe.facilities.map((fac, idx) => (
                      <span
                        key={fac}
                        className={`zine-sticker ${idx === 0 ? styles.facilityHighlight : ""}`}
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
                  href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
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

              {hasReviews ? (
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

                      {rev.tags.length > 0 && (
                        <div className={styles.reviewTags}>
                          {rev.tags.map((tag) => (
                            <span key={tag} className="zine-sticker">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div
                  className="zine-card"
                  style={{ padding: "24px", textAlign: "center" }}
                >
                  <p style={{ fontWeight: 700, marginBottom: "6px" }}>
                    Belum ada ulasan publik untuk kafe ini
                  </p>
                  <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                    Ulasan yang baru dikirim akan tampil di sini setelah
                    disetujui oleh admin.
                  </p>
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
              memiliki ulasan publik terverifikasi.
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