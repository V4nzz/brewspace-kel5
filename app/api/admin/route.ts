
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    // 1. Periksa sesi pengguna
    const user = await getSessionUser();

    // 2. Jika belum login
    if (!user) {
      return NextResponse.json(
        {
          message: 'Unauthorized: Silakan login terlebih dahulu',
        },
        { status: 401 }
      );
    }

    // 3. Jika bukan Admin
    if (user.role !== 'admin') {
      return NextResponse.json(
        {
          message: 'Forbidden: Akses hanya untuk Admin',
        },
        { status: 403 }
      );
    }

    // 4. Jika pengguna adalah Admin
    return NextResponse.json(
      {
        message: 'Akses Admin berhasil',
        data: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Admin API Error]:', error);

    return NextResponse.json(
      {
        message: 'Internal Server Error',
      },
      { status: 500 }
    );
  }
}
