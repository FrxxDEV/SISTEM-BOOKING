import { NextRequest, NextResponse } from 'next/server';
import { 
  getNotifications, 
  createNotification, 
  markNotificationAsRead, 
  markAllNotificationsAsRead 
} from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId') || undefined;
    const role = searchParams.get('role') || undefined;

    const notifications = await getNotifications(userId, role);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data notifikasi.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, message, type, targetRole, userId, bookingId } = body;

    if (!title || !message) {
      return NextResponse.json(
        { success: false, message: 'Judul dan pesan notifikasi wajib diisi.' },
        { status: 400 }
      );
    }

    const newNotification = await createNotification({
      title,
      message,
      type: type || 'info',
      targetRole: targetRole || 'customer',
      userId,
      bookingId,
    });

    return NextResponse.json({
      success: true,
      data: newNotification,
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal membuat notifikasi.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, markAll, userId, role } = body;

    if (markAll) {
      await markAllNotificationsAsRead(userId, role);
      return NextResponse.json({
        success: true,
        message: 'Seluruh notifikasi berhasil ditandai telah dibaca.',
      });
    }

    if (id) {
      const updated = await markNotificationAsRead(id);
      return NextResponse.json({
        success: updated,
        message: updated ? 'Notifikasi telah dibaca.' : 'Notifikasi tidak ditemukan.',
      });
    }

    return NextResponse.json(
      { success: false, message: 'ID atau instruksi markAll tidak valid.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status notifikasi.' },
      { status: 500 }
    );
  }
}
