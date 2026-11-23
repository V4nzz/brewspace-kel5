"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: number;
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
  areaBadge: string;
  subtitle: string;
  image: string;
  address: string;
  hours: string;
  priceRange: string;
  crowdStatus: string;
  recommendPct: string;
  facilities: string[];
  highlightFacility: string;
  editorialQuote: {
    text: string;
    author: string;
  };
  mapsQuery: string;
  reviews: PublicReview[];
}

const CAFE_DETAILS: Record<string, CafeDetail> = {
  "kedai-sela": {
    id: "kedai-sela",
    name: "Kedai Sela",
    areaBadge: "Sukarame • Est. 2021",
    subtitle: "Sukarame, Bandar Lampung • Kedai Kopi & Ruang Kerja Santai",
    image: "/cafe.jpg",
    address: "Jl. Endro Suratmin No. 45, Sukarame, Bandar Lampung",
    hours: "Setiap Hari (08:00 – 22:00 WIB)",
    priceRange: "Rp18.000 – Rp35.000 / porsi",
    crowdStatus: "Sangat Ramai",
    recommendPct: "98% Rekomendasi",
    facilities: [
      "Wi-Fi Cepat",
      "Colokan Melimpah",
      "Musholla",
      "Parkir Luas",
      "Smoking Area Terpisah",
    ],
    highlightFacility: "Colokan Melimpah",
    editorialQuote: {
      text: "Tempat pelarian terbaik waktu deadline numpuk. Kopi susu pandannya pas, ga bikin deg-degan.",
      author: "ARIS KURNIAWAN (@ariskurnia)",
    },
    mapsQuery: "Sukarame+Bandar+Lampung",
    reviews: [
      {
        id: "rev-1",
        initials: "DP",
        author: "Dian Pratiwi",
        handle: "@dianprat",
        date: "12 Mei 2024",
        rating: 5,
        text: "Kalau mau nugas, pilih meja dekat jendela. Suasananya tenang, playlist-nya asik, dan kopinya nendang! Stopkontak ada di bawah setiap meja kayu.",
        highlightTag: "Rekomendasi Nugas",
        tags: ["Pesan: Kopi Tubruk Robusta"],
      },
      {
        id: "rev-2",
        initials: "BT",
        author: "Bagus Triadi",
        handle: "@bagustri",
        date: "28 April 2024",
        rating: 5,
        text: "Vibes sorenya juara banget kena cahaya matahari senja. Parkiran motor lega, cuma pas weekend agak ramai jadi harus datang sebelum jam 4.",
        tags: ["Pesan: Kopi Susu Sela"],
      },
    ],
  },
  "ruang-seduh": {
    id: "ruang-seduh",
    name: "Ruang Seduh",
    areaBadge: "Way Halim • Est. 2022",
    subtitle: "Way Halim, Bandar Lampung • Slow Bar & Manual Brew",
    image: "/cafe.jpg",
    address: "Jl. Kimeja No. 12, Way Halim, Bandar Lampung",
    hours: "Setiap Hari (09:00 – 23:00 WIB)",
    priceRange: "Rp20.000 – Rp40.000 / porsi",
    crowdStatus: "Cukup Ramai",
    recommendPct: "96% Rekomendasi",
    facilities: [
      "Manual Brew",
      "Area Tenang",
      "Wi-Fi Cepat",
      "Parkir Luas",
    ],
    highlightFacility: "Area Tenang",
    editorialQuote: {
      text: "Slow bar yang bikin betah ngobrol soal profil roasting bareng barista tanpa terburu-buru.",
      author: "REDAKSI BREWSPACE",
    },
    mapsQuery: "Way+Halim+Bandar+Lampung",
    reviews: [
      {
        id: "rev-3",
        initials: "RS",
        author: "Rama S.",
        handle: "@ramabrew",
        date: "04 Mei 2024",
        rating: 5,
        text: "Cold brew dan pour over V60-nya salah satu yang terbaik di Lampung. Barista sangat ramah diajak ngobrol soal beans.",
        highlightTag: "Penikmat Manual Brew",
        tags: ["Pesan: V60 Gayo"],
      },
    ],
  },
};

function DetailKafeContent() {
  const params = useParams<{ id: string }>();
  const [user, setUser] = useState<UserSession | null>(null);

  const cafeId = typeof params?.id === "string" ? params.id : "kedai-sela";
  const cafe = CAFE_DETAILS[cafeId] ?? CAFE_DETAILS["kedai-sela"];

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) setUser(data.user);
        }
      } catch {
        // Tetap tampil sebagai Guest
      }
    };
    fetchSession();
  }, []);

  const hasReviews = cafe.reviews.length > 0;
  const avgRating = hasReviews
    ? (
        cafe.reviews.reduce((sum, r) => sum + r.rating, 0) / cafe.reviews.length
      ).toFixed(1)
    : null;

  const writeReviewHref = user
    ? `/kafe/${cafe.id}/ulas`
    : `/login?next=${encodeURIComponent(`/kafe/${cafe.id}/ulas`)}&cafe=${encodeURIComponent(cafe.name)}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLeft}>
            <Link href="/" className={styles.backIconBtn} aria-label="Kembali ke katalog">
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
        <div className={styles.subBarRight}>★ Pilihan Redaksi</div>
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
              src={cafe.image}
              alt={`Interior ${cafe.name}`}
              fill
              sizes="(max-width: 860px) 100vw, 1000px"
              className={styles.heroImg}
              priority
            />
            <div className={styles.stickerStack}>
              <span className={styles.stickerWhite}>Ada Wi-Fi Cepat (85 Mbps)</span>
              <span className={styles.stickerYellow}>Stopkontak di Tiap Meja</span>
            </div>
            <span className={styles.stickerBlueBottom}>✓ Kurasi Terverifikasi</span>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.leftCol}>
            <div className={styles.ratingCard}>
              <div>
                {hasReviews ? (
                  <>
                    <div className={styles.ratingScore}>
                      ★ {avgRating} <span className={styles.ratingOutOf}>/ 5.0</span>
                    </div>
                    <p className={styles.ratingMeta}>
                      Berdasarkan <strong>{cafe.reviews.length} ulasan publik</strong> terverifikasi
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
                <span className={styles.recommendText}>{cafe.recommendPct}</span>
              </div>
            </div>

            <Link href={writeReviewHref} className={styles.ctaWriteBtn}>
              ✎ Tulis Ulasan untuk Kafe Ini
            </Link>

            <article className={styles.editorialCard}>
              <span className={styles.editorialBadge}>Kutipan Redaksi</span>
              <p className={styles.editorialQuote}>“{cafe.editorialQuote.text}”</p>
              <p className={styles.editorialAuthor}>— {cafe.editorialQuote.author}</p>
            </article>

            <section className={`zine-card ${styles.specsCard}`}>
              <h2 className={styles.cardHeading}>Fakta & Spesifikasi Kedai</h2>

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
                  {cafe.facilities.map((fac) => (
                    <span
                      key={fac}
                      className={`zine-sticker ${
                        fac === cafe.highlightFacility ? styles.facilityHighlight : ""
                      }`}
                    >
                      ✓ {fac}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section>
              <div className={styles.locationHeader}>
                <h2 className={styles.cardHeading} style={{ borderBottom: "none", paddingBottom: 0 }}>
                  Titik Lokasi
                </h2>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${cafe.mapsQuery}`}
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
                <h2 className={styles.cardHeading} style={{ borderBottom: "none", paddingBottom: 0 }}>
                  Suara Komunitas
                  <span className={styles.reviewCountBadge}>{cafe.reviews.length}</span>
                </h2>
                <span className={styles.reviewerDate}>Terbaru</span>
              </div>

              <div className={styles.reviewList}>
                {cafe.reviews.map((rev) => (
                  <article key={rev.id} className={`zine-card ${styles.reviewCard}`}>
                    <div className={styles.reviewTop}>
                      <div className={styles.reviewerInfo}>
                        <div className={styles.reviewerAvatar}>{rev.initials}</div>
                        <div>
                          <div className={styles.reviewerName}>
                            {rev.author} <span className={styles.reviewerDate}>{rev.handle}</span>
                          </div>
                          <div className={styles.reviewerDate}>{rev.date}</div>
                        </div>
                      </div>
                      <div className={styles.stars} aria-label={`Rating ${rev.rating} dari 5`}>
                        {"★".repeat(rev.rating)}
                        {"☆".repeat(5 - rev.rating)}
                      </div>
                    </div>

                    <p className={styles.reviewBody}>“{rev.text}”</p>

                    <div className={styles.reviewTags}>
                      {rev.highlightTag && (
                        <span className={`zine-sticker ${styles.facilityHighlight}`}>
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
            </section>

            <div className={styles.transparencyBox}>
              <strong>Transparansi BrewSpace:</strong> Semua ulasan telah lolos
              moderasi ketat kurator komunitas untuk menjaga keaslian rekomendasi.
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
    <Suspense fallback={<div style={{ padding: "24px" }}>Memuat detail kafe...</div>}>
      <DetailKafeContent />
    </Suspense>
  );
}