import { NextRequest, NextResponse } from 'next/server';
import { getBookings, getBookingsByUser, createBooking, getFieldById, createNotification } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const fieldId = searchParams.get('fieldId');
    const status = searchParams.get('status');
    const date = searchParams.get('date');

    let bookings = userId ? await getBookingsByUser(userId) : await getBookings();

    if (fieldId) {
      bookings = bookings.filter((b) => b.fieldId === fieldId);
    }
    if (status && status !== 'all') {
      bookings = bookings.filter((b) => b.bookingStatus === status);
    }
    if (date) {
      bookings = bookings.filter((b) => b.date === date);
    }

    return NextResponse.json({ success: true, data: bookings });
  } catch (error) {
    console.error('Error getting bookings:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat riwayat booking.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      fieldId,
      userId,
      customerName,
      customerEmail,
      customerPhone,
      teamName,
      date,
      timeSlots,
      paymentType,
      paymentProof,
      notes,
    } = body;

    // Validate essential fields
    if (!fieldId || !date || !timeSlots || !timeSlots.length || !customerName || !customerPhone) {
      return NextResponse.json(
        { success: false, message: 'Data formulir tidak lengkap. Harap lengkapi tanggal, lapangan, slot jam, dan kontak Anda.' },
        { status: 400 }
      );
    }

    const field = await getFieldById(fieldId);
    if (!field) {
      return NextResponse.json(
        { success: false, message: 'Lapangan yang dipilih tidak valid.' },
        { status: 404 }
      );
    }

    // Calculate total price based on peak hour or regular hour
    let calculatedTotalPrice = 0;
    for (const slotStr of timeSlots) {
      const startH = parseInt(slotStr.split(':')[0], 10);
      const isPeak = startH >= 18 && startH < 23;
      const slotPrice = (isPeak && field.peakPricePerHour) ? field.peakPricePerHour : field.pricePerHour;
      calculatedTotalPrice += slotPrice;
    }

    const durationHours = timeSlots.length;
    const isDP = paymentType === 'dp';
    const paidAmount = isDP ? Math.round(calculatedTotalPrice / 2) : calculatedTotalPrice;
    const paymentStatus = isDP ? 'partial' : 'paid';

    // Create the booking record
    const newBooking = await createBooking({
      fieldId: field.id,
      fieldName: field.name,
      userId: userId || 'guest-' + Date.now().toString(36),
      customerName,
      customerEmail: customerEmail || 'guest@futsalhub.id',
      customerPhone,
      teamName: teamName || 'Squad Futsal',
      date,
      timeSlots,
      durationHours,
      pricePerHour: field.pricePerHour,
      totalPrice: calculatedTotalPrice,
      paymentType: paymentType || 'full',
      paidAmount,
      paymentStatus,
      bookingStatus: 'pending', // Initially pending until approved by Admin
      paymentProof: paymentProof || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&auto=format&fit=crop&q=80',
      notes: notes || '',
      adminNotes: '',
    });

    // 1. Notify Admin about new incoming booking
    await createNotification({
      userId: 'usr-admin-01',
      targetRole: 'admin',
      title: 'Booking Baru Masuk! ⚽',
      message: `Pesanan #${newBooking.id} dari ${customerName} (${field.name}, ${date} slot ${timeSlots.join(', ')}). Menunggu verifikasi pembayaran.`,
      type: 'booking_created',
      bookingId: newBooking.id,
    });

    // 2. Notify Customer that booking has been submitted
    await createNotification({
      userId: newBooking.userId,
      targetRole: 'customer',
      title: 'Pesanan Booking Diterima 📋',
      message: `Booking #${newBooking.id} (${field.name}, ${date}) berhasil diajukan. Kami sedang memverifikasi pembayaran Anda.`,
      type: 'booking_created',
      bookingId: newBooking.id,
    });

    return NextResponse.json({
      success: true,
      message: 'Booking berhasil diajukan! Menunggu verifikasi admin.',
      data: newBooking,
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error creating booking:', error);
    return NextResponse.json(
      { success: false, message: err.message || 'Terjadi kesalahan saat memproses booking.' },
      { status: 400 }
    );
  }
}
