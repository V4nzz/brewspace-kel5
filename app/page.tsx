'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function DashboardPage() {
    const router = useRouter();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        try {
            // Memanggil API logout sesuai rancangan di proposal
            const response = await fetch('/api/auth/logout', {
                method: 'POST',
            });

            if (response.ok) {
                // Jika berhasil, kembalikan ke halaman login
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

    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', color: '#333', padding: '40px 20px', fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ maxWidth: '700px', margin: '0 auto', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                
                {/* Header ala BrewSpace */}
                <div style={{ backgroundColor: '#6F4E37', color: 'white', padding: '30px', textAlign: 'center' }}>
                    <h1 style={{ margin: '0', fontSize: '28px', fontWeight: 'bold' }}>☕ BrewSpace</h1>
                    <p style={{ margin: '10px 0 0 0', opacity: '0.9', fontSize: '16px' }}>Dashboard Pengguna</p>
                </div>

                {/* Konten Utama */}
                <div style={{ padding: '40px 30px', textAlign: 'center' }}>
                    <h2 style={{ fontSize: '22px', marginBottom: '15px', color: '#1f2937' }}>
                        Status: <span style={{ color: '#10b981' }}>Login Berhasil 🎉</span>
                    </h2>
                    
                    <p style={{ lineHeight: '1.6', color: '#4b5563', marginBottom: '40px', fontSize: '16px' }}>
                        Selamat datang! Ini adalah halaman utama setelah proses autentikasi berhasil. Di sini nantinya akan ditampilkan daftar kafe dan ulasan sesuai dengan arsitektur sistem yang kalian buat.
                    </p>

                    {/* Tombol Logout */}
                    <button 
                        onClick={handleLogout} 
                        disabled={isLoggingOut}
                        style={{ 
                            padding: '12px 24px', 
                            fontSize: '16px',
                            fontWeight: '600',
                            backgroundColor: isLoggingOut ? '#d1d5db' : '#ef4444', 
                            color: 'white', 
                            border: 'none', 
                            borderRadius: '8px',
                            cursor: isLoggingOut ? 'not-allowed' : 'pointer',
                            boxShadow: '0 2px 4px rgba(239, 68, 68, 0.3)',
                            transition: 'all 0.2s ease'
                        }}>
                        {isLoggingOut ? 'Memproses Logout...' : 'Keluar (Logout)'}
                    </button>
                </div>
            </div>
        </div>
    );
}