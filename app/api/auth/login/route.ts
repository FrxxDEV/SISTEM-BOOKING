import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, expectedRole } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Akun dengan email tersebut tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (user.password !== password) {
      return NextResponse.json(
        { success: false, message: 'Password yang Anda masukkan salah.' },
        { status: 401 }
      );
    }

    // Role check if expectedRole is provided (e.g. logging into admin portal)
    if (expectedRole && user.role !== expectedRole) {
      if (expectedRole === 'admin') {
        return NextResponse.json(
          { success: false, message: 'Akses ditolak. Akun ini tidak memiliki hak akses Administrator.' },
          { status: 403 }
        );
      }
    }

    // Return safe user object (without exposing password)
    const { password: _, ...safeUser } = user;

    const response = NextResponse.json({
      success: true,
      message: 'Login berhasil!',
      user: safeUser,
    });

    // Set simple session cookie
    response.cookies.set('arena_session', JSON.stringify({ id: user.id, role: user.role, email: user.email }), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server saat proses login.' },
      { status: 500 }
    );
  }
}
