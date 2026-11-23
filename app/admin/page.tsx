"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

interface UserSession {
  id: number;
  name: string;
  role: "user" | "admin";
}

type ModerationStatus = "pending" | "published" | "rejected";

interface ModerationReview {
  id: string;
  cafeName: string;
  areaLabel: string;
  pickBadge: string;
  image: string;
  initials: string;
  author: string;
  handle: string;
  submittedAt: string;
  shortDate: string;
  rating: number;
  verifiedNote: string;
  facilities: string[];
  quoteText: string;
  status: ModerationStatus;
  rejectionReason?: string;
}

const INITIAL_REVIEWS: ModerationReview[] = [
  {
    id: "mod-1",
    cafeName: "Kedai Sela",
    areaLabel: "Kedai Sela, Sukarame",
    pickBadge: "Kafe Pilihan #12",
    image: "/cafe.jpg",
    initials: "DP",
    author: "Dian Pratiwi",
    handle: "@dianprat",
    submittedAt: "14 Mei 2024, 14:20 WIB",
    shortDate: "14 Mei",
    rating: 5.0,
    verifiedNote: "Akun terverifikasi sejak Feb 2024 • Bebas kata kunci terlarang",
    facilities: ["Wi-Fi (85 Mbps)", "Banyak stopkontak", "Ruang AC dingin"],
    quoteText:
      "Kalau mau nugas, pilih meja dekat jendela. Suasananya tenang, playlist-nya asik, dan kopinya nendang! Stopkontak ada di bawah setiap meja kayu.",
    status: "pending",
  },
  {
    id: "mod-2",
    cafeName: "Ruang Seduh",
    areaLabel: "Ruang Seduh, Way Halim",
    pickBadge: "Kafe Pilihan #08",
    image: "/cafe.jpg",
    initials: "BT",
    author: "Bagus Triadi",
    handle: "@bagustri",
    submittedAt: "13 Mei 2024, 19:05 WIB",
    shortDate: "13 Mei",
    rating: 4.2,
    verifiedNote: "Akun terverifikasi sejak Jan 2024 • Bebas kata kunci terlarang",
    facilities: ["Manual brew", "Area tenang", "Wi-Fi"],
    quoteText:
      "Cold brew dan pour over V60-nya salah satu yang terbaik di Lampung. Barista sangat ramah diajak ngobrol soal beans.",
    status: "pending",
  },
  {
    id: "mod-3",
    cafeName: "Kopi Tepi Jalan",
    areaLabel: "Kopi Tepi Jalan, Sukarame",
    pickBadge: "Kafe Pilihan #05",
    image: "/cafe.jpg",
    initials: "SN",
    author: "Siti Nurhaliza",
    handle: "@sitinur",
    submittedAt: "13 Mei 2024, 11:40 WIB",
    shortDate: "13 Mei",
    rating: 5.0,
    verifiedNote: "Akun terverifikasi sejak Mar 2024 • Bebas kata kunci terlarang",
    facilities: ["Parkir luas", "Area outdoor", "Banyak stopkontak"],
    quoteText:
      "Tempat nongkrong sore yang santai banget, harga bersahabat buat mahasiswa, dan kopinya konsisten.",
    status: "pending",
  },
];

export default function ModerasiAdminPage() {
  const router = useRouter();
  const [authStatus, setAuthStatus] = useState<
    "loading" | "authorized" | "forbidden"
  >("loading");
  const [user, setUser] = useState<UserSession | null>(null);
  const [reviews, setReviews] = useState<ModerationReview[]>(INITIAL_REVIEWS);
  const [activeTab, setActiveTab] = useState<ModerationStatus>("pending");
  const [selectedId, setSelectedId] = useState<string>(INITIAL_REVIEWS[0].id);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        const res = await fetch("/api/admin", { credentials: "include" });
        if (res.status === 401) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("brewspace_user");
          }
          router.replace("/login?next=/admin");
          return;
        }

        const json = await res.json().catch(() => ({}));

        if (res.status === 403 || !res.ok) {
          if (typeof window !== "undefined") {
            try {
              const raw = localStorage.getItem("brewspace_user");
              if (raw) setUser(JSON.parse(raw));
            } catch {
            }
          }
          setAuthStatus("forbidden");
          return;
        }

        if (json?.data) {
          setUser(json.data);
          if (typeof window !== "undefined") {
            localStorage.setItem("brewspace_user", JSON.stringify(json.data));
          }
        }
        setAuthStatus("authorized");
      } catch {
        router.replace("/login?next=/admin");
      }
    };

    checkAdminAccess();
  }, [router]);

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

  const counts = useMemo(() => {
    return {
      pending: reviews.filter((r) => r.status === "pending").length,
      published: 42 + reviews.filter((r) => r.status === "published").length,
      rejected: reviews.filter((r) => r.status === "rejected").length,
    };
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    return reviews.filter((r) => r.status === activeTab);
  }, [reviews, activeTab]);

  const selectedReview = useMemo(() => {
    return (
      visibleReviews.find((r) => r.id === selectedId) ??
      visibleReviews[0] ??
      null
    );
  }, [visibleReviews, selectedId]);

  const otherQueueReviews = useMemo(() => {
    if (!selectedReview) return [];
    return visibleReviews.filter((r) => r.id !== selectedReview.id);
  }, [visibleReviews, selectedReview]);

  const handleSelectTab = (tab: ModerationStatus) => {
    setActiveTab(tab);
    setRejectingId(null);
    setRejectError("");
    const firstInTab = reviews.find((r) => r.status === tab);
    if (firstInTab) setSelectedId(firstInTab.id);
  };

  const handlePublish = (id: string) => {
    setReviews((prev) => {
      const updated = prev.map((item) =>
        item.id === id
          ? { ...item, status: "published" as const, rejectionReason: undefined }
          : item
      );
      const nextPending = updated.find((item) => item.status === "pending");
      if (nextPending) setSelectedId(nextPending.id);
      return updated;
    });
    setRejectingId(null);
    setRejectError("");
  };

  const handleConfirmReject = (id: string) => {
    if (!rejectReason.trim()) {
      setRejectError("Alasan penolakan wajib diisi sebelum menyimpan.");
      return;
    }

    setReviews((prev) => {
      const updated = prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "rejected" as const,
              rejectionReason: rejectReason.trim(),
            }
          : item
      );
      const nextPending = updated.find((item) => item.status === "pending");
      if (nextPending) setSelectedId(nextPending.id);
      return updated;
    });

    setRejectingId(null);
    setRejectReason("");
    setRejectError("");
  };

  const currentPendingIndex =
    selectedReview && selectedReview.status === "pending"
      ? reviews
          .filter((r) => r.status === "pending")
          .findIndex((r) => r.id === selectedReview.id) + 1
      : 1;

  if (authStatus === "loading") {
    return (
      <div
        className={styles.page}
        style={{ display: "grid", placeItems: "center", padding: "24px" }}
      >
        <div
          className="zine-card"
          style={{ padding: "24px 32px", textAlign: "center" }}
        >
          <p style={{ fontWeight: 800 }}>Memeriksa akses admin...</p>
        </div>
      </div>
    );
  }

  if (authStatus === "forbidden") {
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
          <span className={styles.kickerTag}>403 // Akses Ditolak</span>
          <h1 style={{ fontSize: "2rem", lineHeight: 1 }}>Khusus Admin</h1>
          <p style={{ fontSize: "0.9rem", color: "#4B5563", lineHeight: 1.5 }}>
            Akun <strong>{user?.name || "Anda"}</strong> tidak memiliki izin
            untuk mengakses panel moderasi ulasan.
          </p>
          <Link
            href="/"
            style={{
              marginTop: "8px",
              background: "var(--cobalt-blue)",
              color: "#FFFFFF",
              border: "2px solid var(--ink-black)",
              boxShadow: "var(--shadow-hard-sm)",
              padding: "10px 18px",
              fontWeight: 800,
              textTransform: "uppercase",
              fontSize: "0.85rem",
            }}
          >
            ← Kembali ke Katalog
          </Link>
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

          <div className={styles.headerRight}>
            <Link href="/" className={styles.desktopLink}>
              Jelajahi Kafe
            </Link>
            <Link href="/ulasan-saya" className={styles.desktopLink}>
              Ulasan Saya
            </Link>
            <span className={styles.avatarBadge} title={user?.name || "Admin"}>
              {user ? user.name.charAt(0).toUpperCase() : "AD"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="zine-sticker"
              style={{ cursor: "pointer" }}
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section>
          <span className={styles.kickerTag}>🛡 Panel Admin // BrewSpace</span>
          <h1 className={styles.pageTitle}>Moderasi Ulasan Kafe</h1>
          <p className={styles.pageDesc}>
            Hanya ulasan yang disetujui admin yang akan tampil di halaman publik
            dan dihitung ke dalam skor rating kafe.
          </p>
        </section>

        <div className={styles.tabRow} role="tablist" aria-label="Status moderasi">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pending"}
            onClick={() => handleSelectTab("pending")}
            className={`${styles.tabBtn} ${
              activeTab === "pending" ? styles.tabBtnActive : ""
            }`}
          >
            <span>Menunggu Moderasi</span>
            <span className={styles.tabCountYellow}>[{counts.pending}]</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "published"}
            onClick={() => handleSelectTab("published")}
            className={`${styles.tabBtn} ${
              activeTab === "published" ? styles.tabBtnActive : ""
            }`}
          >
            <span>Dipublikasikan</span>
            <span className={styles.tabCountMuted}>[{counts.published}]</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rejected"}
            onClick={() => handleSelectTab("rejected")}
            className={`${styles.tabBtn} ${
              activeTab === "rejected" ? styles.tabBtnActive : ""
            }`}
          >
            <span>Ditolak</span>
            <span className={styles.tabCountMuted}>[{counts.rejected}]</span>
          </button>
        </div>

        <div className={styles.workspaceGrid}>
          <section aria-label="Detail ulasan terpilih">
            {!selectedReview ? (
              <div className={`zine-card ${styles.emptyQueueCard}`}>
                Tidak ada ulasan pada tab ini.
              </div>
            ) : (
              <article className={`zine-card ${styles.detailCard}`}>
                <div className={styles.heroImgWrap}>
                  <Image
                    src={selectedReview.image}
                    alt={`Foto ${selectedReview.areaLabel}`}
                    fill
                    sizes="(max-width: 860px) 100vw, 600px"
                    className={styles.heroImg}
                    priority
                  />
                  {selectedReview.status === "pending" && (
                    <span className={styles.queueSticker}>
                      Antrean #0{currentPendingIndex} dari 0
                      {Math.max(counts.pending, 1)}
                    </span>
                  )}
                  <span className={styles.cafePickBadge}>
                    {selectedReview.pickBadge}
                  </span>
                  <div className={styles.cafeTitleOverlay}>
                    {selectedReview.areaLabel}
                  </div>
                </div>

                <div className={styles.authorRow}>
                  <div className={styles.authorLeft}>
                    <div className={styles.authorAvatar}>
                      {selectedReview.initials}
                    </div>
                    <div>
                      <div className={styles.authorName}>
                        {selectedReview.author}
                      </div>
                      <div className={styles.authorMeta}>
                        {selectedReview.handle} • {selectedReview.submittedAt}
                      </div>
                    </div>
                  </div>
                  <div className={styles.scoreBox}>
                    ★ {selectedReview.rating.toFixed(1)}
                  </div>
                </div>

                <div className={styles.verifiedStrip}>
                  ✓ {selectedReview.verifiedNote}
                </div>

                <div>
                  <div className={styles.facilitySectionLabel}>
                    Fasilitas yang Dilaporkan Kontributor:
                  </div>
                  <div className={styles.facilityList}>
                    {selectedReview.facilities.map((fac) => (
                      <span key={fac} className="zine-sticker">
                        {fac}
                      </span>
                    ))}
                  </div>
                </div>

                <div className={`zine-quote ${styles.quoteBox}`}>
                  <div className={styles.quoteHeading}>
                    ❝ Kutipan Ulasan Kontributor
                  </div>
                  <p className={styles.quoteBody}>
                    “{selectedReview.quoteText}”
                  </p>
                </div>

                {selectedReview.rejectionReason && (
                  <div
                    className={`${styles.decisionBanner} ${styles.decisionRejected}`}
                  >
                    Alasan Penolakan: {selectedReview.rejectionReason}
                  </div>
                )}

                {selectedReview.status === "published" && (
                  <div
                    className={`${styles.decisionBanner} ${styles.decisionPublished}`}
                  >
                    ✓ Ulasan ini sudah dipublikasikan ke halaman publik dan
                    masuk perhitungan rating kafe.
                  </div>
                )}

                {rejectingId === selectedReview.id && (
                  <div className={styles.rejectFormBox}>
                    <label
                      htmlFor="rejectReasonInput"
                      className={styles.rejectLabel}
                    >
                      Alasan Penolakan (Wajib Diisi):
                    </label>
                    <textarea
                      id="rejectReasonInput"
                      className={styles.rejectTextarea}
                      placeholder="Tuliskan alasan penolakan ulasan secara jelas..."
                      value={rejectReason}
                      onChange={(e) => {
                        setRejectReason(e.target.value);
                        if (e.target.value.trim()) setRejectError("");
                      }}
                    />
                    {rejectError && (
                      <span className={styles.errorMsg} role="alert">
                        {rejectError}
                      </span>
                    )}
                    <div className={styles.rejectActions}>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason("");
                          setRejectError("");
                        }}
                        className={styles.btnSecondary}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmReject(selectedReview.id)}
                        className={styles.btnConfirmReject}
                      >
                        Simpan Penolakan
                      </button>
                    </div>
                  </div>
                )}

                {selectedReview.status === "pending" && (
                  <div>
                    <div className={styles.actionSectionLabel}>
                      Tindakan Admin:
                    </div>
                    <div className={styles.actionRow}>
                      <button
                        type="button"
                        onClick={() => handlePublish(selectedReview.id)}
                        className={styles.btnPublish}
                      >
                        ✓ Publikasikan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(selectedReview.id);
                          setRejectError("");
                        }}
                        className={styles.btnReject}
                      >
                        ⊗ Tolak Ulasan
                      </button>
                    </div>
                  </div>
                )}
              </article>
            )}
          </section>

          <section aria-label="Antrean moderasi">
            <div className={styles.queueHeader}>
              <div className={styles.queueTitleRow}>
                <h2 className={styles.queueTitle}>Berikutnya dalam Antrean</h2>
                <span className={styles.queueRemainingBadge}>
                  [{otherQueueReviews.length} Kafe Lagi]
                </span>
              </div>
              <span className={styles.priorityHint}>Prioritas Waktu</span>
            </div>

            {otherQueueReviews.length === 0 ? (
              <div className={`zine-card ${styles.emptyQueueCard}`}>
                Tidak ada ulasan lain pada daftar ini.
              </div>
            ) : (
              <div className={styles.queueList}>
                {otherQueueReviews.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setRejectingId(null);
                      setRejectError("");
                    }}
                    className={`${styles.queueItem} ${
                      selectedReview?.id === item.id
                        ? styles.queueItemActive
                        : ""
                    }`}
                  >
                    <div className={styles.queueItemLeft}>
                      <div className={styles.queueThumbWrap}>
                        <Image
                          src={item.image}
                          alt={item.cafeName}
                          fill
                          sizes="46px"
                          className={styles.queueThumb}
                        />
                      </div>
                      <div>
                        <div>
                          <span className={styles.queueCafeName}>
                            {item.cafeName}
                          </span>
                          <span className={styles.queueDatePill}>
                            {item.shortDate}
                          </span>
                        </div>
                        <div className={styles.queueAuthorLine}>
                          oleh {item.author} •{" "}
                          {"★".repeat(Math.round(item.rating))}
                          {"☆".repeat(5 - Math.round(item.rating))} (
                          {item.rating.toFixed(1)})
                        </div>
                      </div>
                    </div>

                    <div className={styles.queueRight}>
                      <span
                        className={
                          idx === 0 ? styles.reviewPill : styles.queuedPill
                        }
                      >
                        {idx === 0 ? "Tinjau" : "Antri"}
                      </span>
                      <span>›</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className={styles.infoFooterBox}>
              ⇄ Setelah keputusan disimpan, status langsung diperbarui secara
              realtime dan jumlah antrean berkurang otomatis di dashboard admin.
            </div>
          </section>
        </div>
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
        <Link href="/kafe/kedai-sela/ulas" className={styles.bottomNavItem}>
          <span>✎</span>
          <span>Tulis</span>
        </Link>
        <Link
          href="/admin"
          className={`${styles.bottomNavItem} ${styles.bottomNavActive}`}
        >
          <span>🛡</span>
          <span>Moderasi</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={styles.bottomNavItem}
        >
          <span>👤</span>
          <span>Keluar</span>
        </button>
      </nav>
    </div>
  );
}