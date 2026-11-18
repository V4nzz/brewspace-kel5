'use client'; // Wajib ditambahkan di Next.js jika menggunakan state (useState) dan interaksi tombol

import { useState } from 'react';
import { useRouter } from 'next/navigation'; // Menggunakan bawaan Next.js, bukan react-router-dom

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        username: '',
        name: '',
        email: '',
        password: ''
    });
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

        try {
            // Memanggil API endpoint buatan Aditya yang sudah disepakati di Attack Surface
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setSuccessMsg('Registrasi berhasil! Mengalihkan ke halaman login...');
                // Otomatis pindah ke halaman login setelah 2 detik
                setTimeout(() => {
                    router.push('/login'); 
                }, 2000);
            } else if (response.status === 409) {
                setErrorMsg('Gagal: Username atau Email sudah terdaftar.');
            } else if (response.status === 422) {
                setErrorMsg('Gagal: Format data yang dimasukkan tidak valid.');
            } else {
                 const errorData = await response.json();
                 setErrorMsg(errorData.message || 'Terjadi kesalahan saat registrasi.');
            }
        } catch (error) {
            setErrorMsg('Gagal terhubung ke server backend.');
        }
    };

    return (
        <div style={{ maxWidth: '400px', margin: '50px auto', fontFamily: 'sans-serif' }}>
            <h2>Daftar Akun BrewSpace</h2>
            
            {errorMsg && <div style={{ color: 'red', marginBottom: '10px', padding: '10px', border: '1px solid red' }}>{errorMsg}</div>}
            {successMsg && <div style={{ color: 'green', marginBottom: '10px', padding: '10px', border: '1px solid green' }}>{successMsg}</div>}
            
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Username</label>
                    <input type="text" name="username" value={formData.username} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Nama Lengkap</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Password</label>
                    <input type="password" name="password" value={formData.password} onChange={handleChange} required style={{ width: '100%', padding: '8px' }} />
                </div>
                <button type="submit" style={{ padding: '10px', backgroundColor: '#0070f3', color: 'white', border: 'none', cursor: 'pointer' }}>
                    Daftar Sekarang
                </button>
            </form>
        </div>
    );
}