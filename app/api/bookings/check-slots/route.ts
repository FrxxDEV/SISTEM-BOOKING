import { NextRequest, NextResponse } from 'next/server';
import { getFieldById, getBookingsByDateAndField } from '@/lib/db';
import { TimeSlotStatus } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const fieldId = searchParams.get('fieldId');
    const date = searchParams.get('date'); // Format: YYYY-MM-DD

    if (!fieldId || !date) {
      return NextResponse.json(
        { success: false, message: 'Parameter fieldId dan date wajib disertakan.' },
        { status: 400 }
      );
    }

    const field = await getFieldById(fieldId);
    if (!field) {
      return NextResponse.json(
        { success: false, message: 'Lapangan tidak ditemukan.' },
        { status: 404 }
      );
    }

    // Get all bookings on this date for this field that are active (pending or approved)
    const existingBookings = await getBookingsByDateAndField(date, field.id);

    // Parse operating hours (e.g. "07:00" to "24:00")
    const openH = parseInt(field.openingHour.split(':')[0], 10) || 7;
    const closeH = parseInt(field.closingHour.split(':')[0], 10) || 24;

    const slots: TimeSlotStatus[] = [];

    // Map booked slots for quick lookup
    const bookedMap = new Map<string, { status: 'pending' | 'approved'; bookedBy: string; bookingId: string }>();
    
    for (const b of existingBookings) {
      for (const slotStr of b.timeSlots) {
        // Mask customer name for privacy (e.g. "Budi Santoso" -> "Budi S.")
        const names = b.customerName.split(' ');
        const masked = names.length > 1 ? `${names[0]} ${names[1].charAt(0)}.` : names[0];
        bookedMap.set(slotStr, {
          status: b.bookingStatus === 'approved' ? 'approved' : 'pending',
          bookedBy: masked + (b.teamName ? ` (${b.teamName})` : ''),
          bookingId: b.id,
        });
      }
    }

    for (let h = openH; h < closeH; h++) {
      const startStr = `${h.toString().padStart(2, '0')}:00`;
      const endStr = `${(h + 1).toString().padStart(2, '0')}:00`;
      const slotLabel = `${startStr} - ${endStr}`;

      // Peak hour check: 18:00 - 23:00 (Malam hari biasanya tarif peak)
      const isPeak = h >= 18 && h < 23;
      const slotPrice = (isPeak && field.peakPricePerHour) ? field.peakPricePerHour : field.pricePerHour;

      const bookingInfo = bookedMap.get(slotLabel);

      if (bookingInfo) {
        slots.push({
          slot: slotLabel,
          startHour: h,
          endHour: h + 1,
          isAvailable: false,
          status: bookingInfo.status,
          price: slotPrice,
          bookedBy: bookingInfo.bookedBy,
          bookingId: bookingInfo.bookingId,
        });
      } else {
        slots.push({
          slot: slotLabel,
          startHour: h,
          endHour: h + 1,
          isAvailable: true,
          status: 'available',
          price: slotPrice,
        });
      }
    }

    return NextResponse.json({
      success: true,
      field: {
        id: field.id,
        name: field.name,
        type: field.type,
        pricePerHour: field.pricePerHour,
        peakPricePerHour: field.peakPricePerHour,
      },
      date,
      slots,
      totalSlots: slots.length,
      availableSlotsCount: slots.filter((s) => s.isAvailable).length,
      bookedSlotsCount: slots.filter((s) => !s.isAvailable).length,
    });
  } catch (error) {
    console.error('Error checking slots:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengecek ketersediaan slot.' },
      { status: 500 }
    );
  }
}
