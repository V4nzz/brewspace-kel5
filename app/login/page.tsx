'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });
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

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setSuccessMsg('Login berhasil! Mengalihkan ke halaman utama...');
                setTimeout(() => {
                    router.push('/'); // Mengarahkan ke halaman utama/dashboard
                }, 1500);
            } else if (response.status === 401) {
                // Sesuai Ancaman T-10: Gunakan pesan generik untuk mencegah Username Enumeration
                setErrorMsg('Username atau password salah.');
            } else if (response.status === 429) {
                // Menguji hasil kerja Raisya: Rate Limiter
                setErrorMsg('Terlalu banyak percobaan login. Silakan coba lagi nanti.');
            } else {
                 const errorData = await response.json();
                 setErrorMsg(errorData.message || 'Terjadi kesalahan saat login.');
            }
        } catch (error) {
            setErrorMsg('Gagal terhubung ke server backend.');
        }
    };

    return (
        <div style={{ maxWidth: '400px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h2>Login BrewSpace</h2>
            
            {errorMsg && <div style={{ color: 'red', marginBottom: '10px', padding: '10px', border: '1px solid red' }}>{errorMsg}</div>}
            {successMsg && <div style={{ color: 'green', marginBottom: '10px', padding: '10px', border: '1px solid green' }}>{successMsg}</div>}
            
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Username</label>
                    <input type="text" name="username" value={formData.username} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Password</label>
                    <input type="password" name="password" value={formData.password} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <button type="submit" style={{ padding: '10px', backgroundColor: '#0070f3', color: 'white', border: 'none', cursor: 'pointer' }}>
                    Masuk
                </button>
            </form>
        </div>
    );
}