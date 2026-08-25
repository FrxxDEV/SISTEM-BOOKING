import { NextRequest, NextResponse } from 'next/server';
import { checkAndSendBookingReminders, getWhatsAppReminderUrl } from '@/lib/reminderService';
import { getBookings } from '@/lib/db';

export async function GET() {
  try {
    const result = await checkAndSendBookingReminders();
    return NextResponse.json({
      success: true,
      data: result,
      message: `Pemeriksaan pengingat H-2 selesai: ${result.remindersSent} notifikasi berhasil diproses.`
    });
  } catch (error: any) {
    console.error('Error running booking reminder check:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal memproses pengingat otomatis.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { bookingId } = body;

    const result = await checkAndSendBookingReminders(bookingId);
    
    // If a specific booking was requested, also return its direct WhatsApp link
    let whatsAppUrl = '';
    if (bookingId) {
      const bookings = await getBookings();
      const booking = bookings.find((b) => b.id === bookingId);
      if (booking) {
        whatsAppUrl = getWhatsAppReminderUrl(booking);
      }
    }

    return NextResponse.json({
      success: true,
      data: result,
      whatsAppUrl,
      message: bookingId
        ? `Pengingat WhatsApp & Email untuk booking #${bookingId} berhasil diproses.`
        : `Pemeriksaan pengingat massal selesai.`
    });
  } catch (error: any) {
    console.error('Error triggering booking reminder:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Gagal mengirim pengingat.' },
      { status: 500 }
    );
  }
}
