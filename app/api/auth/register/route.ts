import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, createUser } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, phone, teamName } = body;

    if (!name || !email || !password || !phone) {
      return NextResponse.json(
        { success: false, message: 'Semua kolom wajib (Nama, Email, Password, WhatsApp) harus diisi.' },
        { status: 400 }
      );
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'Email sudah terdaftar. Silakan login atau gunakan email lain.' },
        { status: 409 }
      );
    }

    const newUser = await createUser({
      name,
      email,
      password,
      phone,
      teamName: teamName || 'Futsal Squad',
      role: 'customer',
      avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
    });

    const { password: _, ...safeUser } = newUser;

    const response = NextResponse.json({
      success: true,
      message: 'Registrasi berhasil! Anda sekarang dapat melakukan booking.',
      user: safeUser,
    });

    response.cookies.set('arena_session', JSON.stringify({ id: newUser.id, role: newUser.role, email: newUser.email }), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal membuat akun baru.' },
      { status: 500 }
    );
  }
}
