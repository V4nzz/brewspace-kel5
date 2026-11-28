"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: number | string;
  name: string;
  role: "user" | "admin";
}

type ReviewStatus = "pending" | "published" | "rejected";

interface MyReviewItem {
  id: string;
  cafeId: string;
  cafeName: string;
  location: string;
  rating: number;
  date: string;
  status: ReviewStatus;
  text: string;
  image?: string;
  imageCaption?: string;
  readersCount?: number;
  rejectionReason?: string;
}

export default function UlasanSayaPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [reviews, setReviews] = useState<MyReviewItem[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<"all" | ReviewStatus>("all");
  const [reloadKey, setReloadKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editText, setEditText] = useState<string>("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (!res.ok) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          if (!cancelled) {
            router.replace("/login?next=/ulasan-saya");
          }
          return;
        }

        const data = await res.json().catch(() => null);
        if (!data?.user) {
          if (!cancelled) {
            router.replace("/login?next=/ulasan-saya");
          }
          return;
        }

        if (!cancelled) {
          setUser(data.user);
          if (typeof window !== "undefined") {
            localStorage.setItem("brewspace_user", JSON.stringify(data.user));
          }
          setCheckingAuth(false);
        }
      } catch {
        if (!cancelled) {
          router.replace("/login?next=/ulasan-saya");
        }
      }
    };

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (checkingAuth) return;

    let cancelled = false;

    const loadMyReviews = async () => {
      try {
        const res = await fetch("/api/reviews/me", { credentials: "include" });

        if (res.status === 401) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          if (!cancelled) {
            router.replace("/login?next=/ulasan-saya");
          }
          return;
        }

        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (!res.ok) {
          const message =
            json?.error?.message ||
            json?.message ||
            `Gagal memuat ulasan saya (Kode ${res.status}).`;
          setReviewsError(message);
          setReviews([]);
          return;
        }

        const list = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
            ? json.data
            : [];

        setReviews(list);
        setReviewsError(null);
      } catch {
        if (!cancelled) {
          setReviewsError(
            "Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi."
          );
          setReviews([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingReviews(false);
        }
      }
    };

    loadMyReviews();
    return () => {
      cancelled = true;
    };
  }, [checkingAuth, reloadKey, router]);

  const handleRetryLoad = () => {
    setIsLoadingReviews(true);
    setReviewsError(null);
    setReloadKey((prev) => prev + 1);
  };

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

  const startEdit = (item: MyReviewItem) => {
    if (item.status === "published") return;
    setActionNotice(null);
    setEditError(null);
    setEditingId(item.id);
    setEditRating(item.rating);
    setEditText(item.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleSaveEdit = async (reviewId: string) => {
    const trimmed = editText.trim();
    if (trimmed.length < 20) {
      setEditError("Teks ulasan minimal 20 karakter.");
      return;
    }

    setIsSubmittingEdit(true);
    setEditError(null);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          rating: editRating,
          text: trimmed,
          facilities: [],
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setEditError(
          json?.error?.message ||
            json?.message ||
            "Gagal memperbarui ulasan. Coba lagi."
        );
        return;
      }

      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                rating: editRating,
                text: trimmed,
                status: "pending",
                rejectionReason: undefined,
              }
            : r
        )
      );
      setEditingId(null);
      setActionNotice(
        "Ulasan berhasil diperbarui dan diajukan ulang untuk moderasi admin."
      );
    } catch {
      setEditError("Terjadi gangguan jaringan saat menyimpan perubahan.");
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId: string, cafeName: string) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus ulasan untuk "${cafeName}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setDeletingId(reviewId);
    setActionNotice(null);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
        credentials: "include",
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        window.alert(
          json?.error?.message ||
            json?.message ||
            "Gagal menghapus ulasan."
        );
        return;
      }

      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (editingId === reviewId) {
        setEditingId(null);
      }
      setActionNotice(`Ulasan untuk "${cafeName}" berhasil dihapus.`);
    } catch {
      window.alert("Terjadi gangguan jaringan saat menghapus ulasan.");
    } finally {
      setDeletingId(null);
    }
  };

  const counts = useMemo(() => {
    const published = reviews.filter((r) => r.status === "published").length;
    const pending = reviews.filter((r) => r.status === "pending").length;
    const rejected = reviews.filter((r) => r.status === "rejected").length;
    return {
      total: reviews.length,
      published,
      pending,
      rejected,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (activeFilter === "all") return reviews;
    return reviews.filter((r) => r.status === activeFilter);
  }, [reviews, activeFilter]);

  const formatTwoDigits = (n: number) => String(n).padStart(2, "0");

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
          <p style={{ fontWeight: 800 }}>Memeriksa sesi...</p>
        </div>
      </div>
    );
  }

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
            <Link href="/" className={styles.navLink}>
              Jelajahi Kafe
            </Link>
            <Link href="/ulasan-saya" className={styles.navLink}>
              Ulasan Saya
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" className={styles.navLink}>
                Moderasi
              </Link>
            )}
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user ? (
              <>
                <span className={styles.avatarBadge} title={user.name}>
                  {user.name.charAt(0).toUpperCase()}
                </span>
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

      <main className={styles.main}>
        <section>
          <span className={styles.kickerTag}>Dokumen Kurasi Kopi</span>
          <h1 className={styles.pageTitle}>Arsip Ulasan Saya</h1>
          <p className={styles.pageDesc}>
            Daftar ulasan independen yang pernah kamu kirimkan untuk komunitas
            penikmat kopi BrewSpace.
          </p>
        </section>

        {actionNotice && (
          <div
            className="zine-card"
            role="status"
            style={{
              padding: "14px 18px",
              marginBottom: "18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              background: "#FFF8D6",
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "0.92rem" }}>
              ✓ {actionNotice}
            </span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              style={{
                background: "transparent",
                border: "none",
                fontWeight: 800,
                cursor: "pointer",
              }}
              aria-label="Tutup notifikasi"
            >
              ✕
            </button>
          </div>
        )}

        <section
          className={styles.statsGrid}
          aria-label="Ringkasan status ulasan"
        >
          <div className={styles.statCard}>
            <span className={styles.statTop}>Total</span>
            <span className={styles.statNum}>
              {formatTwoDigits(counts.total)}
            </span>
            <span className={styles.statSub}>Ulasan</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statTop}>Tayang</span>
            <span className={`${styles.statNum} ${styles.statNumBlue}`}>
              {formatTwoDigits(counts.published)}
            </span>
            <span className={styles.statSub}>Disetujui</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statTop}>Pending</span>
            <span className={`${styles.statNum} ${styles.statNumYellow}`}>
              {formatTwoDigits(counts.pending)}
            </span>
            <span className={styles.statSub}>Kurasi</span>
          </div>
        </section>

        <div
          className={styles.filterRow}
          role="tablist"
          aria-label="Filter status ulasan"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === "all"}
            onClick={() => setActiveFilter("all")}
            className={`${styles.filterBtn} ${
              activeFilter === "all" ? styles.filterBtnActive : ""
            }`}
          >
            Semua ({counts.total})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === "published"}
            onClick={() => setActiveFilter("published")}
            className={`${styles.filterBtn} ${
              activeFilter === "published" ? styles.filterBtnActive : ""
            }`}
          >
            Terbit ({counts.published})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === "pending"}
            onClick={() => setActiveFilter("pending")}
            className={`${styles.filterBtn} ${
              activeFilter === "pending" ? styles.filterBtnActive : ""
            }`}
          >
            Proses ({counts.pending})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === "rejected"}
            onClick={() => setActiveFilter("rejected")}
            className={`${styles.filterBtn} ${
              activeFilter === "rejected" ? styles.filterBtnActive : ""
            }`}
          >
            Revisi ({counts.rejected})
          </button>
        </div>

        {isLoadingReviews ? (
          <section className={styles.ctaCard} aria-label="Memuat ulasan">
            <div className={styles.ctaIcon}>⏳</div>
            <h2 className={styles.ctaTitle}>Memuat Ulasan Kamu...</h2>
            <p className={styles.ctaDesc}>
              Sedang mengambil arsip ulasan terbaru dari server BrewSpace.
            </p>
          </section>
        ) : reviewsError ? (
          <section className={styles.ctaCard} role="alert">
            <div className={styles.ctaIcon}>⚠</div>
            <h2 className={styles.ctaTitle}>Gagal Memuat Ulasan</h2>
            <p className={styles.ctaDesc}>{reviewsError}</p>
            <button
              type="button"
              onClick={handleRetryLoad}
              className={styles.ctaBtn}
              style={{ cursor: "pointer" }}
            >
              Coba Lagi
            </button>
          </section>
        ) : reviews.length === 0 ? (
          <section className={styles.ctaCard}>
            <div className={styles.ctaIcon}>☕</div>
            <h2 className={styles.ctaTitle}>Belum Ada Ulasan yang Dikirim</h2>
            <p className={styles.ctaDesc}>
              Kamu belum menulis ulasan kafe apa pun. Yuk jelajahi kafe lokal di
              Bandar Lampung dan bagikan pengalaman ngopimu!
            </p>
            <Link href="/" className={styles.ctaBtn}>
              Jelajahi Kafe →
            </Link>
          </section>
        ) : filteredReviews.length === 0 ? (
          <section className={styles.ctaCard}>
            <div className={styles.ctaIcon}>☕</div>
            <h2 className={styles.ctaTitle}>
              Belum Ada Ulasan di Kategori Ini
            </h2>
            <p className={styles.ctaDesc}>
              Coba pilih tab status lain atau mulai tulis ulasan baru untuk kafe
              favoritmu!
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={styles.ctaBtn}
              style={{ cursor: "pointer" }}
            >
              Lihat Semua Ulasan
            </button>
          </section>
        ) : (
          <section className={styles.reviewList}>
            {filteredReviews.map((item) => {
              const isEditing = editingId === item.id;
              const isDeleting = deletingId === item.id;

              return (
                <article
                  key={item.id}
                  className={`zine-card ${styles.reviewCard}`}
                >
                  <div className={styles.cardTop}>
                    <div>
                      <div className={styles.locationText}>
                        📍 {item.location}
                      </div>
                      <h2 className={styles.cafeName}>{item.cafeName}</h2>
                    </div>

                    {item.status === "pending" && (
                      <span
                        className={`${styles.statusBadge} ${styles.statusPending}`}
                      >
                        Menunggu moderasi
                      </span>
                    )}
                    {item.status === "published" && (
                      <span
                        className={`${styles.statusBadge} ${styles.statusPublished}`}
                      >
                        Dipublikasikan
                      </span>
                    )}
                    {item.status === "rejected" && (
                      <span
                        className={`${styles.statusBadge} ${styles.statusRejected}`}
                      >
                        Ditolak
                      </span>
                    )}
                  </div>

                  <div className={styles.metaBar}>
                    <div>
                      <span className={styles.starsPill}>
                        {"★".repeat(item.rating)}
                        {"☆".repeat(5 - item.rating)}
                      </span>
                      <span>{item.rating.toFixed(1)}</span>
                    </div>
                    <span>{item.date}</span>
                  </div>

                  {item.image && (
                    <div className={styles.photoWrap}>
                      <Image
                        src={item.image}
                        alt={`Foto ulasan ${item.cafeName}`}
                        fill
                        sizes="(max-width: 820px) 100vw, 760px"
                        className={styles.photoImg}
                      />
                      {item.imageCaption && (
                        <span
                          className={
                            item.status === "published"
                              ? styles.photoBadgeBlue
                              : styles.photoCaption
                          }
                        >
                          {item.imageCaption}
                        </span>
                      )}
                    </div>
                  )}

                  {isEditing ? (
                    <div
                      style={{
                        border: "2px solid #111",
                        padding: "16px",
                        background: "#FFFDF7",
                        marginTop: "10px",
                      }}
                    >
                      <div style={{ marginBottom: "12px" }}>
                        <label
                          style={{
                            display: "block",
                            fontWeight: 800,
                            fontSize: "0.85rem",
                            marginBottom: "6px",
                          }}
                        >
                          Rating Baru:
                        </label>
                        <div style={{ display: "flex", gap: "6px" }}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditRating(star)}
                              style={{
                                border: "2px solid #111",
                                padding: "4px 10px",
                                fontWeight: 800,
                                cursor: "pointer",
                                background:
                                  star <= editRating ? "#FFE34D" : "#FFF",
                              }}
                            >
                              ★ {star}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom: "12px" }}>
                        <label
                          htmlFor={`edit-text-${item.id}`}
                          style={{
                            display: "block",
                            fontWeight: 800,
                            fontSize: "0.85rem",
                            marginBottom: "6px",
                          }}
                        >
                          Isi Ulasan (minimal 20 karakter):
                        </label>
                        <textarea
                          id={`edit-text-${item.id}`}
                          rows={4}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "10px",
                            border: "2px solid #111",
                            fontFamily: "inherit",
                            fontSize: "0.95rem",
                          }}
                        />
                      </div>

                      {editError && (
                        <p
                          role="alert"
                          style={{
                            color: "#C62828",
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            marginBottom: "10px",
                          }}
                        >
                          ⚠ {editError}
                        </p>
                      )}

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          disabled={isSubmittingEdit}
                          className="zine-sticker"
                          style={{
                            cursor: isSubmittingEdit ? "wait" : "pointer",
                            background: "#2448E8",
                            color: "#FFF",
                          }}
                        >
                          {isSubmittingEdit
                            ? "Menyimpan..."
                            : "Simpan & Ajukan Ulang"}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={isSubmittingEdit}
                          className="zine-sticker"
                          style={{ cursor: "pointer" }}
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {item.status === "published" ? (
                        <>
                          <div
                            className={`zine-quote ${styles.publishedQuote}`}
                          >
                            “{item.text}”
                          </div>
                          <div className={styles.cardFooter}>
                            <span>👁 {item.readersCount ?? 0} Pembaca</span>
                            <Link
                              href={`/kafe/${item.cafeId}`}
                              className={styles.publicLink}
                            >
                              Lihat di Halaman Kafe →
                            </Link>
                          </div>
                        </>
                      ) : item.status === "pending" ? (
                        <>
                          <p className={styles.reviewText}>“{item.text}”</p>
                          <div className={styles.editorialNote}>
                            <div className={styles.editorialNoteTitle}>
                              ⏳ Catatan Meja Redaksi
                            </div>
                            <p>
                              Sedang dalam antrian kurator redaksi. Estimasi
                              verifikasi &lt; 24 jam.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className={styles.reviewTextRejected}>
                            “{item.text}”
                          </p>
                          {item.rejectionReason && (
                            <div className={styles.rejectBox}>
                              <div className={styles.rejectTitle}>
                                ⚠ Stempel Kurator: Alasan Penolakan
                              </div>
                              <p>{item.rejectionReason}</p>
                            </div>
                          )}
                        </>
                      )}

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          marginTop: "14px",
                          paddingTop: "12px",
                          borderTop: "1.5px dashed #111",
                          flexWrap: "wrap",
                        }}
                      >
                        {item.status !== "published" && (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            disabled={isDeleting}
                            className="zine-sticker"
                            style={{ cursor: "pointer" }}
                          >
                            ✎{" "}
                            {item.status === "rejected"
                              ? "Edit & Ajukan Ulang"
                              : "Edit Ulasan"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteReview(item.id, item.cafeName)
                          }
                          disabled={isDeleting}
                          className="zine-sticker"
                          style={{
                            cursor: isDeleting ? "wait" : "pointer",
                            background: "#FFE5E5",
                            color: "#9B1C1C",
                          }}
                        >
                          {isDeleting ? "Menghapus..." : "🗑 Hapus"}
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </section>
        )}

        <section className={styles.ctaCard}>
          <div className={styles.ctaIcon}>☕</div>
          <h2 className={styles.ctaTitle}>Punya Tempat Ngopi Rahasia?</h2>
          <p className={styles.ctaDesc}>
            Belum pernah menulis ulasan baru minggu ini? Bagikan rekomendasi
            kafe favoritmu kepada komunitas penikmat kopi!
          </p>
          <Link href="/" className={styles.ctaBtn}>
            Jelajahi Kafe Sekarang →
          </Link>
        </section>
      </main>

      <nav className={styles.bottomNav} aria-label="Navigasi bawah">
        <Link href="/" className={styles.bottomNavItem}>
          <span>🧭</span>
          <span>Jelajahi</span>
        </Link>
        <Link
          href="/ulasan-saya"
          className={`${styles.bottomNavItem} ${styles.bottomNavActive}`}
        >
          <span>💬</span>
          <span>Ulasan</span>
        </Link>
        <Link href="/kafe/kedai-sela/ulas" className={styles.bottomNavItem}>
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