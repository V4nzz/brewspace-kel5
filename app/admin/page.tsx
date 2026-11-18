'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface AdminData {
    id: number | string;
    username: string;
    name: string;
    role: string;
}

export default function AdminDashboardPage() {
    const [status, setStatus] = useState<'loading' | 'authorized' | 'forbidden' | 'unauthorized' | 'error'>('loading');
    const [message, setMessage] = useState('');
    const [adminData, setAdminData] = useState<AdminData | null>(null);

    useEffect(() => {
        const verifyAdminAccess = async () => {
            try {
                const response = await fetch('/api/admin', {
                    method: 'GET',
                    cache: 'no-store'
                });
                const result = await response.json().catch(() => ({}));

                if (response.status === 200) {
                    setStatus('authorized');
                    setMessage(result.message || 'Akses Admin berhasil');
                    setAdminData(result.data);
                } else if (response.status === 403) {
                    setStatus('forbidden');
                    setMessage(result.message || 'Forbidden: Akses hanya untuk Admin');
                } else if (response.status === 401) {
                    setStatus('unauthorized');
                    setMessage(result.message || 'Unauthorized: Silakan login terlebih dahulu');
                } else {
                    setStatus('error');
                    setMessage(result.message || 'Terjadi kesalahan pada server');
                }
            } catch (error) {
                setStatus('error');
                setMessage('Gagal menghubungi server backend.');
            }
        };

        verifyAdminAccess();
    }, []);

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#F5F0E6',
            color: '#1E3B2F',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
        }}>
            <div style={{
                width: '100%',
                maxWidth: '580px',
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                padding: '40px',
                boxShadow: '0 24px 60px rgba(30, 59, 47, 0.08)',
                border: '1px solid rgba(200, 180, 138, 0.35)',
                textAlign: 'center'
            }}>
                {status === 'loading' && (
                    <div style={{ padding: '20px 0' }}>
                        <div style={{ fontSize: '16px', fontWeight: 600, color: '#7F8C6A' }}>
                            Memverifikasi hak akses sesi ke server...
                        </div>
                    </div>
                )}

                {status === 'forbidden' && (
                    <div>
                        <div style={{
                            display: 'inline-block',
                            padding: '6px 14px',
                            backgroundColor: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            color: '#991B1B',
                            borderRadius: '20px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            marginBottom: '16px'
                        }}>
                            HTTP 403 FORBIDDEN
                        </div>
                        <h1 style={{ fontSize: '26px', fontWeight: 700, color: '#991B1B', margin: '0 0 12px 0' }}>
                            Akses Ditolak!
                        </h1>
                        <p style={{
                            fontSize: '15px',
                            color: '#1E3B2F',
                            backgroundColor: '#FEF2F2',
                            padding: '14px 18px',
                            borderRadius: '12px',
                            fontWeight: 600,
                            margin: '0 0 16px 0'
                        }}>
                            {message}
                        </p>
                        <p style={{ fontSize: '14px', color: '#7F8C6A', lineHeight: 1.6, margin: '0 0 28px 0' }}>
                            Sistem mendeteksi Anda login sebagai <strong>User Biasa</strong>. Halaman manajemen ini dilindungi oleh <em>Role-Based Access Control (RBAC)</em> dan hanya mengizinkan sesi dengan role <strong>admin</strong>.
                        </p>
                        <Link href="/" style={{
                            display: 'inline-block',
                            padding: '13px 24px',
                            backgroundColor: '#1E3B2F',
                            color: '#F5F0E6',
                            borderRadius: '12px',
                            fontSize: '14px',
                            fontWeight: 600,
                            textDecoration: 'none'
                        }}>
                            ← Kembali ke Katalog Kafe
                        </Link>
                    </div>
                )}

                {status === 'unauthorized' && (
                    <div>
                        <div style={{
                            display: 'inline-block',
                            padding: '6px 14px',
                            backgroundColor: '#FFFBEB',
                            border: '1px solid #FCD34D',
                            color: '#92400E',
                            borderRadius: '20px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            marginBottom: '16px'
                        }}>
                            HTTP 401 UNAUTHORIZED
                        </div>
                        <h1 style={{ fontSize: '26px', fontWeight: 700, color: '#1E3B2F', margin: '0 0 12px 0' }}>
                            Sesi Tidak Ditemukan
                        </h1>
                        <p style={{
                            fontSize: '15px',
                            color: '#92400E',
                            backgroundColor: '#FFFBEB',
                            padding: '14px 18px',
                            borderRadius: '12px',
                            fontWeight: 600,
                            margin: '0 0 24px 0'
                        }}>
                            {message}
                        </p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <Link href="/login" style={{
                                padding: '13px 24px',
                                backgroundColor: '#1E3B2F',
                                color: '#F5F0E6',
                                borderRadius: '12px',
                                fontSize: '14px',
                                fontWeight: 600,
                                textDecoration: 'none'
                            }}>
                                Login Sekarang
                            </Link>
                            <Link href="/" style={{
                                padding: '13px 24px',
                                border: '1.5px solid #C8B48A',
                                color: '#1E3B2F',
                                borderRadius: '12px',
                                fontSize: '14px',
                                fontWeight: 600,
                                textDecoration: 'none'
                            }}>
                                Ke Beranda
                            </Link>
                        </div>
                    </div>
                )}

                {status === 'authorized' && adminData && (
                    <div>
                        <div style={{
                            display: 'inline-block',
                            padding: '6px 14px',
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #6EE7B7',
                            color: '#065F46',
                            borderRadius: '20px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            marginBottom: '16px'
                        }}>
                            HTTP 200 OK • ADMIN VERIFIED
                        </div>
                        <h1 style={{ fontSize: '26px', fontWeight: 700, color: '#1E3B2F', margin: '0 0 8px 0' }}>
                            Panel Kontrol Admin
                        </h1>
                        <p style={{ fontSize: '14px', color: '#7F8C6A', margin: '0 0 24px 0' }}>
                            {message}
                        </p>

                        <div style={{
                            backgroundColor: '#F5F0E6',
                            borderRadius: '16px',
                            padding: '20px',
                            textAlign: 'left',
                            marginBottom: '28px',
                            fontSize: '14px',
                            lineHeight: 1.8
                        }}>
                            <div><strong>Nama:</strong> {adminData.name}</div>
                            <div>
                                <strong>Role Otorisasi:</strong>{' '}
                                <span style={{
                                    backgroundColor: '#1E3B2F',
                                    color: '#C8B48A',
                                    padding: '2px 10px',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    textTransform: 'uppercase'
                                }}>
                                    {adminData.role}
                                </span>
                            </div>
                        </div>

                        <Link href="/" style={{
                            display: 'inline-block',
                            padding: '13px 24px',
                            backgroundColor: '#1E3B2F',
                            color: '#F5F0E6',
                            borderRadius: '12px',
                            fontSize: '14px',
                            fontWeight: 600,
                            textDecoration: 'none'
                        }}>
                            ← Kembali ke Katalog Utama
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}