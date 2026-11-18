'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        username: '',
        name: '',
        email: '',
        password: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const router = useRouter();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');
        setIsLoading(true);

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setSuccessMsg('Registrasi berhasil! Mengalihkan ke halaman login...');
                setTimeout(() => {
                    router.push('/login');
                }, 1500);
            } else if (response.status === 409) {
                setErrorMsg('Username atau Email sudah terdaftar (HTTP 409).');
            } else if (response.status === 422) {
                setErrorMsg('Format input tidak valid atau password kurang dari 8 karakter (HTTP 422).');
            } else {
                const errorData = await response.json().catch(() => ({}));
                setErrorMsg(errorData.message || 'Terjadi kesalahan saat registrasi.');
            }
        } catch (error) {
            setErrorMsg('Gagal terhubung ke server backend.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#F5F0E6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
        }}>
            <style>{`
                .auth-input {
                    width: 100%;
                    padding: 13px 18px;
                    background-color: #F5F0E6;
                    border: 1.5px solid transparent;
                    border-radius: 14px;
                    font-size: 14.5px;
                    color: #1E3B2F;
                    outline: none;
                    transition: all 0.2s ease;
                    box-sizing: border-box;
                }
                .auth-input::placeholder {
                    color: #7F8C6A;
                }
                .auth-input:focus {
                    border-color: #7F8C6A;
                    background-color: #FFFFFF;
                    box-shadow: 0 0 0 4px rgba(127, 140, 106, 0.15);
                }
                .auth-btn {
                    width: 100%;
                    padding: 14px;
                    background-color: #1E3B2F;
                    color: #F5F0E6;
                    border: none;
                    border-radius: 14px;
                    font-size: 15px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    box-shadow: 0 8px 20px rgba(30, 59, 47, 0.2);
                }
                .auth-btn:hover:not(:disabled) {
                    background-color: #284f3f;
                    transform: translateY(-1px);
                }
                .auth-btn:disabled {
                    opacity: 0.7;
                    cursor: not-allowed;
                }
                .secondary-btn {
                    display: inline-block;
                    width: 100%;
                    padding: 12px;
                    background-color: transparent;
                    color: #1E3B2F;
                    border: 1.5px solid #C8B48A;
                    border-radius: 14px;
                    font-size: 14px;
                    font-weight: 600;
                    text-align: center;
                    text-decoration: none;
                    transition: all 0.2s ease;
                    box-sizing: border-box;
                }
                .secondary-btn:hover {
                    background-color: #F5F0E6;
                    border-color: #7F8C6A;
                }
                @media (max-width: 820px) {
                    .split-card {
                        flex-direction: column !important;
                    }
                    .left-panel {
                        display: none !important;
                    }
                }
            `}</style>

            {/* Main Outer Card */}
            <div className="split-card" style={{
                width: '100%',
                maxWidth: '980px',
                backgroundColor: '#FFFFFF',
                borderRadius: '28px',
                boxShadow: '0 24px 60px rgba(30, 59, 47, 0.08)',
                padding: '20px',
                display: 'flex',
                gap: '20px',
                alignItems: 'stretch'
            }}>
                {/* Left Colored Panel (Disamakan proporsinya dengan Login) */}
                <div className="left-panel" style={{
                    flex: '1',
                    backgroundColor: '#1E3B2F',
                    borderRadius: '22px',
                    padding: '44px 36px',
                    color: '#F5F0E6',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    {/* Dekorasi Latar Halus */}
                    <div style={{
                        position: 'absolute',
                        top: '-50px',
                        right: '-50px',
                        width: '180px',
                        height: '180px',
                        borderRadius: '50%',
                        backgroundColor: '#7F8C6A',
                        opacity: 0.15
                    }} />

                    <div style={{ position: 'relative', zIndex: 1 }}>
                        <span style={{
                            display: 'inline-block',
                            padding: '6px 14px',
                            backgroundColor: 'rgba(200, 180, 138, 0.2)',
                            color: '#C8B48A',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: 600,
                            letterSpacing: '0.5px',
                            marginBottom: '20px'
                        }}>
                            JOIN BREWSPACE
                        </span>
                        <h1 style={{
                            fontSize: '32px',
                            fontWeight: 700,
                            lineHeight: 1.25,
                            margin: '0 0 16px 0',
                            color: '#F5F0E6'
                        }}>
                            Mulai eksplorasi ruang kopi Anda
                        </h1>
                        <p style={{
                            fontSize: '14.5px',
                            lineHeight: 1.6,
                            color: '#C8B48A',
                            margin: 0
                        }}>
                            Buat akun dalam hitungan detik untuk menyimpan kafe favorit dan menulis ulasan dengan aman.
                        </p>
                    </div>

                    {/* Ilustrasi Vektor Kafe & Ulasan di Bawah */}
                    <div style={{ marginTop: '24px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
                        <svg viewBox="0 0 320 200" width="100%" height="180" fill="none" xmlns="http://www.w3.org/2000/svg">
                            {/* Meja */}
                            <rect x="30" y="160" width="260" height="10" rx="5" fill="#C8B48A" />
                            <rect x="65" y="170" width="10" height="25" rx="3" fill="#7F8C6A" />
                            <rect x="245" y="170" width="10" height="25" rx="3" fill="#7F8C6A" />
                            {/* Kartu Katalog / Review */}
                            <rect x="75" y="78" width="115" height="76" rx="10" fill="#F5F0E6" stroke="#C8B48A" strokeWidth="4" />
                            <circle cx="100" cy="102" r="10" fill="#7F8C6A" />
                            <rect x="118" y="95" width="52" height="6" rx="3" fill="#1E3B2F" />
                            <rect x="118" y="105" width="36" height="5" rx="2.5" fill="#C8B48A" />
                            <rect x="90" y="124" width="80" height="6" rx="3" fill="#C8B48A" />
                            <rect x="90" y="136" width="55" height="6" rx="3" fill="#7F8C6A" />
                            {/* Teko / Pour Over & Cangkir Kopi */}
                            <path d="M215 125H247V143C247 151.837 239.837 159 231 159C222.163 159 215 151.837 215 143V125Z" fill="#C8B48A" />
                            <path d="M247 131H252C255.866 131 259 134.134 259 138C259 141.866 255.866 145 252 145H247" stroke="#C8B48A" strokeWidth="4" />
                            {/* Uap Kopi */}
                            <path d="M226 115C226 110 230 108 230 103" stroke="#F5F0E6" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
                            <path d="M236 115C236 110 240 108 240 103" stroke="#F5F0E6" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
                        </svg>
                    </div>
                </div>

                {/* Right Form Panel */}
                <div style={{
                    flex: '1.1',
                    padding: '28px 40px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center'
                }}>
                    <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                        <h2 style={{
                            fontSize: '28px',
                            fontWeight: 700,
                            color: '#1E3B2F',
                            margin: '0 0 6px 0'
                        }}>
                            Create Account
                        </h2>
                        <p style={{
                            fontSize: '14px',
                            color: '#7F8C6A',
                            margin: 0
                        }}>
                            Lengkapi data di bawah untuk mendaftar
                        </p>
                    </div>

                    {errorMsg && (
                        <div style={{
                            backgroundColor: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            color: '#991B1B',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            fontSize: '13px',
                            marginBottom: '14px',
                            fontWeight: 500
                        }}>
                            ⚠️ {errorMsg}
                        </div>
                    )}

                    {successMsg && (
                        <div style={{
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #6EE7B7',
                            color: '#065F46',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            fontSize: '13px',
                            marginBottom: '14px',
                            fontWeight: 500
                        }}>
                            ✓ {successMsg}
                        </div>
                    )}

                    <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <input
                            className="auth-input"
                            type="text"
                            name="username"
                            placeholder="Username"
                            value={formData.username}
                            onChange={handleChange}
                            required
                        />

                        <input
                            className="auth-input"
                            type="text"
                            name="name"
                            placeholder="Nama Lengkap"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <input
                            className="auth-input"
                            type="email"
                            name="email"
                            placeholder="Alamat Email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />

                        <div style={{ position: 'relative' }}>
                            <input
                                className="auth-input"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                placeholder="Password (min. 8 karakter)"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                style={{ paddingRight: '52px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '16px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    color: '#7F8C6A',
                                    cursor: 'pointer',
                                    padding: '4px',
                                    fontSize: '13px',
                                    fontWeight: 600
                                }}
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        <button type="submit" className="auth-btn" disabled={isLoading} style={{ marginTop: '4px' }}>
                            {isLoading ? 'Mendaftarkan...' : 'Register'}
                        </button>
                    </form>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        margin: '18px 0 14px 0',
                        gap: '12px'
                    }}>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E0D5' }} />
                        <span style={{ fontSize: '12.5px', color: '#7F8C6A' }}>Sudah punya akun?</span>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E0D5' }} />
                    </div>

                    <Link href="/login" className="secondary-btn">
                        Masuk ke Akun
                    </Link>
                </div>
            </div>
        </div>
    );
}