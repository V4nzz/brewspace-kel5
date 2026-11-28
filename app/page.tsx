"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: string;
  name: string;
  username?: string;
  role: "user" | "admin";
}

interface CafeItem {
  id: string;
  name: string;
  area: string;
  address: string;
  rating: number;
  reviewCount: number;
  openUntil: string;
  image: string;
  facilities: string[];
  featured?: boolean;
  quote?: {
    text: string;
    author: string;
    verified?: boolean;
  };
}

const FILTER_OPTIONS = [
  "Semua",
  "Ada Wi-Fi",
  "Banyak stopkontak",
  "Area tenang",
  "Manual brew",
];

export default function JelajahiKafePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [cafes, setCafes] = useState<CafeItem[]>([]);
  const [isLoadingCafes, setIsLoadingCafes] = useState(true);
  const [cafesError, setCafesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("Semua");
  const [showFiltersMobile, setShowFiltersMobile] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (cancelled) return;

        if (!res.ok) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          setUser(null);
          return;
        }

        const data = await res.json().catch(() => null);
        if (!cancelled && data?.user) {
          const normalized: UserSession = {
            id: String(data.user.id),
            name: data.user.name,
            username: data.user.username,
            role: data.user.role,
          };
          setUser(normalized);
          if (typeof window !== "undefined") {
            localStorage.setItem("brewspace_user", JSON.stringify(normalized));
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } catch {
        // Tetap tampil sebagai Guest jika gagal cek sesi
      }
    };

    verifySession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadCafes = async () => {
      try {
        const res = await fetch("/api/cafes", { credentials: "include" });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (!res.ok) {
          const message =
            json?.error?.message ||
            json?.message ||
            `Gagal memuat daftar kafe (Kode ${res.status}).`;
          setCafesError(message);
          setCafes([]);
          return;
        }

        const list: CafeItem[] = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
            ? json.data
            : [];

        setCafes(list);
        setCafesError(null);
      } catch {
        if (!cancelled) {
          setCafesError(
            "Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi."
          );
          setCafes([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingCafes(false);
        }
      }
    };

    loadCafes();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetryCafes = () => {
    setIsLoadingCafes(true);
    setCafesError(null);
    setReloadKey((prev) => prev + 1);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Abaikan error jaringan saat logout
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("brewspace_user");
      }
      setUser(null);
      router.push("/login");
      router.refresh();
    }
  };

  const featuredCafe = cafes.find((c) => c.featured) ?? cafes[0] ?? null;
  const defaultReviewCafeId = featuredCafe?.id ?? "qalu-coffee";
  const isSearchingOrFiltering =
    searchQuery.trim().length > 0 || selectedFilter !== "Semua";

  const filteredCafes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cafes.filter((cafe) => {
      const matchQuery =
        !q ||
        cafe.name.toLowerCase().includes(q) ||
        cafe.area.toLowerCase().includes(q) ||
        cafe.address.toLowerCase().includes(q);

      const matchFilter =
        selectedFilter === "Semua" ||
        cafe.facilities.some(
          (f) => f.toLowerCase() === selectedFilter.toLowerCase()
        );

      return matchQuery && matchFilter;
    });
  }, [cafes, searchQuery, selectedFilter]);

  const resetFilter = () => {
    setSearchQuery("");
    setSelectedFilter("Semua");
  };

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

          <nav className={styles.desktopNav} aria-label="Navigasi utama">
            {user ? (
              <>
                <Link href="/ulasan-saya" className={styles.navLink}>
                  Ulasan Saya
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin" className={styles.navLink}>
                    Moderasi
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className={styles.btnOutline}
                >
                  Keluar ({user.name})
                </button>
              </>
            ) : (
              <>
                <Link href="/register" className={styles.btnOutline}>
                  Daftar
                </Link>
                <Link href="/login" className={styles.btnPrimary}>
                  Masuk
                </Link>
              </>
            )}
          </nav>

          <div className={styles.mobileAvatarOnly}>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className={styles.avatarBtn}
                title={`Keluar (${user.name})`}
                aria-label="Keluar dari akun"
              >
                {user.name.charAt(0).toUpperCase()}
              </button>
            ) : (
              <Link href="/login" className={styles.btnPrimary}>
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroSection}>
          <div className={styles.kickerRow}>
            <span className={styles.kickerTag}>Koran Kafe Urban</span>
          </div>

          <h1 className={styles.heroTitle}>Ngopi di mana hari ini?</h1>

          <div className={styles.searchRow}>
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Cari nama kafe atau lokasi..."
              aria-label="Cari nama kafe atau lokasi"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className={styles.filterIconBtn}
              onClick={() => setShowFiltersMobile((prev) => !prev)}
              aria-label="Tampilkan atau sembunyikan filter fasilitas"
              title="Filter fasilitas"
            >
              ☰
            </button>
          </div>

          {showFiltersMobile && (
            <div
              className={styles.chipRow}
              role="group"
              aria-label="Filter fasilitas"
            >
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSelectedFilter(option)}
                  className={`${styles.chip} ${
                    selectedFilter === option ? styles.chipActive : ""
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </section>

        {isLoadingCafes ? (
          <section aria-label="Memuat daftar kafe">
            <div className={`zine-card ${styles.emptyState}`}>
              <p>
                <strong>Memuat daftar kafe...</strong>
              </p>
              <p style={{ fontSize: "0.9rem", color: "#4B5563" }}>
                Sedang mengambil data kafe terbaru dari BrewSpace.
              </p>
            </div>
          </section>
        ) : cafesError ? (
          <section aria-label="Gagal memuat daftar kafe">
            <div className={`zine-card ${styles.emptyState}`} role="alert">
              <p>
                <strong>Gagal memuat data kafe</strong>
              </p>
              <p style={{ fontSize: "0.9rem", color: "#4B5563" }}>
                {cafesError}
              </p>
              <button
                type="button"
                onClick={handleRetryCafes}
                className={styles.btnPrimary}
              >
                Coba Lagi
              </button>
            </div>
          </section>
        ) : (
          <>
            {!isSearchingOrFiltering && featuredCafe && (
              <section aria-label="Kafe pilihan hari ini">
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>
                    ★ Kafe Pilihan Hari Ini
                  </h2>
                  <span className={styles.sectionTagBlue}>Kurasi Utama</span>
                </div>

                <article className={`zine-card ${styles.featuredCard}`}>
                  <Link
                    href={`/kafe/${featuredCafe.id}`}
                    className={styles.featuredImgWrap}
                  >
                    <Image
                      src={featuredCafe.image || "/cafe.jpg"}
                      alt={`Suasana interior ${featuredCafe.name}`}
                      fill
                      sizes="(max-width: 860px) 100vw, 520px"
                      className={styles.featuredImg}
                      unoptimized={Boolean(
                        featuredCafe.image?.startsWith("https://")
                      )}
                      priority
                    />
                    <span className={styles.stickerTopLeft}>
                      Pilihan Redaksi
                    </span>
                    <span className={styles.stickerBottomRight}>
                      ● Buka sampai {featuredCafe.openUntil}
                    </span>
                  </Link>

                  <div className={styles.featuredBody}>
                    <div className={styles.featuredHead}>
                      <div>
                        <Link href={`/kafe/${featuredCafe.id}`}>
                          <h3 className={styles.cafeName}>
                            {featuredCafe.name}
                          </h3>
                        </Link>
                        <p className={styles.cafeArea}>
                          {featuredCafe.area}, Bandar Lampung
                        </p>
                      </div>
                      <div className={styles.ratingBox}>
                        ★ {featuredCafe.rating} ({featuredCafe.reviewCount})
                      </div>
                    </div>

                    <div className={styles.stickerGroup}>
                      {featuredCafe.facilities.map((fac) => (
                        <span key={fac} className="zine-sticker">
                          {fac}
                        </span>
                      ))}
                    </div>

                    {featuredCafe.quote && (
                      <div className={`zine-quote ${styles.quoteBox}`}>
                        <span className={styles.quoteLabel}>
                          ❝ Catatan Penjelajah
                        </span>
                        <p className={styles.quoteText}>
                          “{featuredCafe.quote.text}”
                        </p>
                        <div className={styles.quoteFooter}>
                          <span>— {featuredCafe.quote.author}</span>
                          {featuredCafe.quote.verified && (
                            <span className={styles.verifiedTag}>
                              Terverifikasi
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              </section>
            )}

            <section aria-label="Daftar kafe">
              <div className={styles.indexBanner}>
                <div className={styles.indexBannerLeft}>
                  <h2 className={styles.sectionTitle}>
                    {isSearchingOrFiltering
                      ? `Hasil Pencarian (${filteredCafes.length})`
                      : "Daftar Kafe Terbaik"}
                  </h2>
                </div>
                {isSearchingOrFiltering ? (
                  <button
                    type="button"
                    onClick={resetFilter}
                    className={styles.zineLink}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Reset Filter ×
                  </button>
                ) : (
                  <span className={styles.zineLink}>Terbaru</span>
                )}
              </div>

              {cafes.length === 0 ? (
                <div className={`zine-card ${styles.emptyState}`}>
                  <p>
                    <strong>Belum ada kafe yang terdaftar</strong> di katalog
                    BrewSpace saat ini.
                  </p>
                  <button
                    type="button"
                    onClick={handleRetryCafes}
                    className={styles.btnPrimary}
                  >
                    Muat Ulang
                  </button>
                </div>
              ) : filteredCafes.length === 0 ? (
                <div className={`zine-card ${styles.emptyState}`}>
                  <p>
                    <strong>Belum ada kafe yang cocok</strong> dengan pencarian
                    atau filter yang kamu pilih.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilter}
                    className={styles.btnPrimary}
                  >
                    Hapus filter
                  </button>
                </div>
              ) : (
                <div className={styles.catalogGrid}>
                  {filteredCafes.map((cafe) => (
                    <article
                      key={cafe.id}
                      className={`zine-card ${styles.catalogCard}`}
                    >
                      <div className={styles.catalogTop}>
                        <Link
                          href={`/kafe/${cafe.id}`}
                          className={styles.thumbWrap}
                        >
                          <Image
                            src={cafe.image || "/cafe.jpg"}
                            alt={`Foto ${cafe.name}`}
                            fill
                            sizes="96px"
                            className={styles.thumbImg}
                            unoptimized={Boolean(
                              cafe.image?.startsWith("https://")
                            )}
                          />
                          <span className={styles.thumbAreaTag}>
                            {cafe.area}
                          </span>
                        </Link>

                        <div className={styles.catalogInfo}>
                          <div className={styles.catalogTitleRow}>
                            <Link href={`/kafe/${cafe.id}`}>
                              <h3 className={styles.cafeName}>{cafe.name}</h3>
                            </Link>
                            <span className={styles.openBadge}>BUKA</span>
                          </div>
                          <p className={styles.catalogAddress}>
                            {cafe.address}
                          </p>
                          <p className={styles.catalogRating}>
                            ★ {cafe.rating} • {cafe.reviewCount} ulasan
                          </p>
                          <div className={styles.stickerGroup}>
                            {cafe.facilities.slice(0, 2).map((fac) => (
                              <span key={fac} className="zine-sticker">
                                {fac}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {!cafe.featured && cafe.quote && (
                        <div className={`zine-quote ${styles.quoteBox}`}>
                          <p className={styles.quoteText}>
                            “{cafe.quote.text}”
                          </p>
                          <div className={styles.quoteFooter}>
                            <span>— {cafe.quote.author}</span>
                          </div>
                        </div>
                      )}

                      <div className={styles.catalogFooter}>
                        <span>Buka sampai {cafe.openUntil}</span>
                        <Link
                          href={`/kafe/${cafe.id}`}
                          className={styles.zineLink}
                        >
                          Lihat Detail →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <section className={styles.ctaBanner}>
          <span className={styles.ctaKicker}>Ruang Kontributor</span>
          <h2 className={styles.ctaTitle}>Punya Spot Ngopi Tersembunyi?</h2>
          <p className={styles.ctaDesc}>
            Kirimkan rekomendasi dan ulasan Anda untuk membantu komunitas
            menemukan kafe terbaik di Bandar Lampung.
          </p>
          <Link
            href={
              user
                ? `/kafe/${defaultReviewCafeId}/ulas`
                : `/login?next=${encodeURIComponent(`/kafe/${defaultReviewCafeId}/ulas`)}`
            }
            className={styles.ctaBtn}
          >
            Tulis Ulasan Baru ✎
          </Link>
        </section>
      </main>

      <nav className={styles.bottomNav} aria-label="Navigasi bawah">
        <Link
          href="/"
          className={`${styles.bottomNavItem} ${styles.bottomNavActive}`}
        >
          <span>🧭</span>
          <span>Jelajahi</span>
        </Link>
        <Link
          href={user ? "/ulasan-saya" : "/login?next=/ulasan-saya"}
          className={styles.bottomNavItem}
        >
          <span>💬</span>
          <span>Ulasan</span>
        </Link>
        <Link
          href={
            user
              ? `/kafe/${defaultReviewCafeId}/ulas`
              : `/login?next=${encodeURIComponent(`/kafe/${defaultReviewCafeId}/ulas`)}`
          }
          className={styles.bottomNavItem}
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