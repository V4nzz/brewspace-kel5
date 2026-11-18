'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function DashboardPage() {
    const router = useRouter();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        try {
            const response = await fetch('/api/auth/logout', {
                method: 'POST',
            });

            if (response.ok) {
                router.push('/login');
            } else {
                alert('Gagal melakukan logout. Silakan coba lagi.');
                setIsLoggingOut(false);
            }
        } catch (error) {
            alert('Terjadi kesalahan saat terhubung ke server.');
            setIsLoggingOut(false);
        }
    };

    const featuredCafes = [
        {
            name: 'Foresta Coffee & Roastery',
            location: 'Bandar Lampung',
            rating: '4.9',
            reviews: 128,
            tags: ['High-Speed WiFi', 'Quiet Area', 'Power Outlets'],
            desc: 'Ruang kerja tenang dengan aroma kopi arabika lokal dan pencahayaan alami.'
        },
        {
            name: 'Botanica Brew Space',
            location: 'Jakarta Selatan',
            rating: '4.8',
            reviews: 94,
            tags: ['Meeting Room', 'Specialty Coffee', 'Outdoor'],
            desc: 'Kafe berkonsep terbuka yang cocok untuk diskusi tim maupun kerja fokus.'
        },
        {
            name: 'Senja Work & Sip',
            location: 'Bandung',
            rating: '4.7',
            reviews: 76,
            tags: ['24 Hours', 'Ergonomic Desk', 'Manual Brew'],
            desc: 'Dilengkapi meja kerja ergonomis dan pilihan biji kopi nusantara pilihan.'
        }
    ];

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#F5F0E6',
            color: '#1E3B2F',
            fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
        }}>
            <style>{`
                .logout-btn {
                    padding: 10px 22px;
                    background-color: #1E3B2F;
                    color: #F5F0E6;
                    border: none;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }
                .logout-btn:hover:not(:disabled) {
                    background-color: #991B1B;
                    transform: translateY(-1px);
                }
                .logout-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }
                .cafe-card {
                    background-color: #FFFFFF;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 12px 32px rgba(30, 59, 47, 0.06);
                    border: 1px solid rgba(200, 180, 138, 0.3);
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    transition: transform 0.2s ease;
                }
                .cafe-card:hover {
                    transform: translateY(-3px);
                }
            `}</style>

            <header style={{
                backgroundColor: '#FFFFFF',
                borderBottom: '1px solid rgba(200, 180, 138, 0.35)',
                padding: '16px 32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 10
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#1E3B2F',
                        color: '#C8B48A',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '18px'
                    }}>
                        B
                    </div>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: '18px', color: '#1E3B2F' }}>BrewSpace</div>
                        <div style={{ fontSize: '12px', color: '#7F8C6A' }}>Workspace & Cafe Directory</div>
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="logout-btn"
                >
                    {isLoggingOut ? 'Memproses...' : 'Logout'}
                </button>
            </header>

            <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '36px 24px' }}>
                
                <div style={{
                    backgroundColor: '#1E3B2F',
                    borderRadius: '24px',
                    padding: '36px 40px',
                    color: '#F5F0E6',
                    marginBottom: '36px',
                    boxShadow: '0 20px 45px rgba(30, 59, 47, 0.12)'
                }}>
                    <span style={{
                        display: 'inline-block',
                        padding: '5px 12px',
                        backgroundColor: 'rgba(200, 180, 138, 0.2)',
                        color: '#C8B48A',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 600,
                        marginBottom: '12px'
                    }}>
                        DASHBOARD PENGGUNA
                    </span>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, margin: '0 0 8px 0' }}>
                        Selamat Datang di Katalog BrewSpace
                    </h1>
                    <p style={{ fontSize: '14.5px', color: '#C8B48A', lineHeight: 1.6, margin: 0, maxWidth: '620px' }}>
                        Jelajahi rekomendasi ruang kopi pilihan untuk bekerja dan bersantai.
                    </p>
                </div>

                <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0, color: '#1E3B2F' }}>
                        Rekomendasi Ruang Kopi Pilihan
                    </h2>
                    <span style={{ fontSize: '13.5px', color: '#7F8C6A', fontWeight: 500 }}>
                        3 lokasi populer
                    </span>
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                    gap: '20px'
                }}>
                    {featuredCafes.map((cafe, idx) => (
                        <div key={idx} className="cafe-card">
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                    <div>
                                        <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 4px 0', color: '#1E3B2F' }}>
                                            {cafe.name}
                                        </h3>
                                        <span style={{ fontSize: '12.5px', color: '#7F8C6A' }}>
                                            📍 {cafe.location}
                                        </span>
                                    </div>
                                    <span style={{
                                        backgroundColor: '#F5F0E6',
                                        color: '#1E3B2F',
                                        padding: '4px 10px',
                                        borderRadius: '10px',
                                        fontSize: '12.5px',
                                        fontWeight: 700
                                    }}>
                                        ★ {cafe.rating}
                                    </span>
                                </div>

                                <p style={{ fontSize: '13.5px', color: '#5A655E', lineHeight: 1.55, margin: '0 0 18px 0' }}>
                                    {cafe.desc}
                                </p>
                            </div>

                            <div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                                    {cafe.tags.map((tag, tIdx) => (
                                        <span key={tIdx} style={{
                                            fontSize: '11.5px',
                                            backgroundColor: '#F5F0E6',
                                            color: '#7F8C6A',
                                            padding: '4px 10px',
                                            borderRadius: '8px',
                                            fontWeight: 600
                                        }}>
                                            {tag}
                                        </span>
                                    ))}
                                </div>

                                <div style={{
                                    borderTop: '1px solid #F0EAE1',
                                    paddingTop: '12px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '12.5px',
                                    color: '#7F8C6A'
                                }}>
                                    <span>{cafe.reviews} ulasan</span>
                                    <span style={{ color: '#1E3B2F', fontWeight: 600 }}>Lihat Detail →</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}