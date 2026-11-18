'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
    const [formData, setFormData] = useState({
        username: '',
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

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');
        setIsLoading(true);

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setSuccessMsg('Login berhasil! Mengalihkan ke dashboard...');
                setTimeout(() => {
                    router.push('/');
                }, 1200);
            } else if (response.status === 401) {
                setErrorMsg('Username atau password salah.');
            } else if (response.status === 429) {
                setErrorMsg('Terlalu banyak percobaan login (HTTP 429). Silakan tunggu 1 menit.');
            } else {
                const errorData = await response.json().catch(() => ({}));
                setErrorMsg(errorData.message || 'Terjadi kesalahan saat login.');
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
                    padding: 16px 20px;
                    background-color: #F5F0E6;
                    border: 1.5px solid transparent;
                    border-radius: 14px;
                    font-size: 15px;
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
                    padding: 16px;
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
                    padding: 13px;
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
                            BREWSPACE DIRECTORY
                        </span>
                        <h1 style={{
                            fontSize: '32px',
                            fontWeight: 700,
                            lineHeight: 1.25,
                            margin: '0 0 16px 0',
                            color: '#F5F0E6'
                        }}>
                            Temukan ruang kopi terbaik dengan aman
                        </h1>
                        <p style={{
                            fontSize: '14.5px',
                            lineHeight: 1.6,
                            color: '#C8B48A',
                            margin: 0
                        }}>
                            Jelajahi katalog kafe pilihan dan bagikan ulasan jujur Anda dalam ekosistem yang terlindungi.
                        </p>
                    </div>

                    <div style={{ marginTop: '36px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
                        <svg viewBox="0 0 320 200" width="100%" height="190" fill="none" xmlns="http://www.w3.org/2000/svg">
                           
                            <rect x="30" y="160" width="260" height="10" rx="5" fill="#C8B48A" />
                            <rect x="65" y="170" width="10" height="25" rx="3" fill="#7F8C6A" />
                            <rect x="245" y="170" width="10" height="25" rx="3" fill="#7F8C6A" />
                            
                            <rect x="85" y="85" width="110" height="70" rx="8" fill="#F5F0E6" stroke="#C8B48A" strokeWidth="4" />
                            <rect x="100" y="102" width="50" height="6" rx="3" fill="#7F8C6A" />
                            <rect x="100" y="115" width="80" height="6" rx="3" fill="#C8B48A" />
                            <rect x="100" y="128" width="65" height="6" rx="3" fill="#C8B48A" />
                            <rect x="132" y="155" width="16" height="6" fill="#C8B48A" />
                            
                            <path d="M220 125H252V143C252 151.837 244.837 159 236 159C227.163 159 220 151.837 220 143V125Z" fill="#C8B48A" />
                            <path d="M252 131H257C260.866 131 264 134.134 264 138C264 141.866 260.866 145 257 145H252" stroke="#C8B48A" strokeWidth="4" />
                            
                            <path d="M231 115C231 110 235 108 235 103" stroke="#F5F0E6" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
                            <path d="M241 115C241 110 245 108 245 103" stroke="#F5F0E6" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
                         
                            <rect x="48" y="138" width="22" height="22" rx="4" fill="#7F8C6A" />
                            <circle cx="59" cy="128" r="12" fill="#C8B48A" opacity="0.85" />
                        </svg>
                    </div>
                </div>

                <div style={{
                    flex: '1.1',
                    padding: '44px 40px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center'
                }}>
                    <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                        <h2 style={{
                            fontSize: '28px',
                            fontWeight: 700,
                            color: '#1E3B2F',
                            margin: '0 0 8px 0'
                        }}>
                            Welcome Back
                        </h2>
                        <p style={{
                            fontSize: '14px',
                            color: '#7F8C6A',
                            margin: 0
                        }}>
                            Silakan masuk ke akun BrewSpace Anda
                        </p>
                    </div>

                    {errorMsg && (
                        <div style={{
                            backgroundColor: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            color: '#991B1B',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            fontSize: '13.5px',
                            marginBottom: '20px',
                            fontWeight: 500
                        }}>
                             {errorMsg}
                        </div>
                    )}

                    {successMsg && (
                        <div style={{
                            backgroundColor: '#ECFDF5',
                            border: '1px solid #6EE7B7',
                            color: '#065F46',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            fontSize: '13.5px',
                            marginBottom: '20px',
                            fontWeight: 500
                        }}>
                            ✓ {successMsg}
                        </div>
                    )}

                    <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div>
                            <input
                                className="auth-input"
                                type="text"
                                name="username"
                                placeholder="Username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                autoComplete="username"
                            />
                        </div>

                        <div style={{ position: 'relative' }}>
                            <input
                                className="auth-input"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                placeholder="Password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                autoComplete="current-password"
                                style={{ paddingRight: '48px' }}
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

                        <button type="submit" className="auth-btn" disabled={isLoading} style={{ marginTop: '8px' }}>
                            {isLoading ? 'Memverifikasi...' : 'Login'}
                        </button>
                    </form>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        margin: '28px 0 20px 0',
                        gap: '12px'
                    }}>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E0D5' }} />
                        <span style={{ fontSize: '12.5px', color: '#7F8C6A' }}>Belum punya akun?</span>
                        <div style={{ flex: 1, height: '1px', backgroundColor: '#E5E0D5' }} />
                    </div>

                    <Link href="/register" className="secondary-btn">
                        Daftar Akun Baru
                    </Link>
                </div>
            </div>
        </div>
    );
}