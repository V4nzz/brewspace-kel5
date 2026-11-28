import { NextResponse } from 'next/server';
import { apiError, requireAdmin } from '@/lib/auth';

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { user } = auth;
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
    return apiError(500, 'INTERNAL_SERVER_ERROR', 'Internal Server Error');
  }
}
