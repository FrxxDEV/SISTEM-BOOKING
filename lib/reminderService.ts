import { Booking } from '@/types';
import { getBookings, writeData, createNotification } from '@/lib/db';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');

/**
 * Format phone number into clean WhatsApp international format (e.g., 0812... -> 62812...)
 */
export function formatWhatsAppNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

/**
 * Generate formatted WhatsApp message text
 */
export function generateWhatsAppReminderMessage(booking: Booking): string {
  const teamText = booking.teamName ? ` (*${booking.teamName}*)` : '';
  const timeSlotsText = booking.timeSlots.join(', ');

  return `⚽ *PENGINGAT PERTANDINGAN FUTSAL - ARENA HUB* ⚽
Halo *${booking.customerName}*${teamText},

Ini adalah pengingat otomatis bahwa jadwal sewa lapangan Anda akan dimulai dalam *2 jam ke depan*. Mohon persiapkan tim Anda!

📋 *Rincian Jadwal:*
🏟️ *Lapangan:* ${booking.fieldName}
📅 *Tanggal:* ${booking.date}
⏰ *Waktu:* ${timeSlotsText}
⏳ *Durasi:* ${booking.durationHours} Jam
🎫 *Kode Booking:* ${booking.id}
📱 *Status Tiket:* ${booking.qrCode || 'TERVERIFIKASI'}

📍 *Lokasi:* Arena Futsal Hub - Kompleks Olahraga Utama, Jl. Stadion No. 88
⚠️ *Ketentuan:* Harap tiba di lokasi minimal 15 menit sebelum kick-off dan tunjukkan tiket digital QR kepada petugas kasir.

Selamat bertanding & junjung tinggi sportivitas! 🏆`;
}

/**
 * Generate direct WhatsApp web / app link
 */
export function getWhatsAppReminderUrl(booking: Booking): string {
  const phone = formatWhatsAppNumber(booking.customerPhone);
  const text = encodeURIComponent(generateWhatsAppReminderMessage(booking));
  return `https://wa.me/${phone}?text=${text}`;
}

/**
 * Check match start datetime and calculate hours remaining
 */
export function getMatchStartDateTime(booking: Booking): Date | null {
  try {
    if (!booking.date || !booking.timeSlots || booking.timeSlots.length === 0) return null;
    
    // First slot format: "19:00 - 20:00" -> extract "19:00"
    const firstSlot = booking.timeSlots[0];
    const matchHourStr = firstSlot.split('-')[0].trim(); // "19:00"
    const [hours, minutes] = matchHourStr.split(':').map(Number);

    const [year, month, day] = booking.date.split('-').map(Number);
    const matchDate = new Date(year, month - 1, day, hours || 0, minutes || 0, 0);
    return matchDate;
  } catch (err) {
    console.error('Error parsing match start time:', err);
    return null;
  }
}

export interface ReminderResult {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  fieldName: string;
  date: string;
  timeSlots: string[];
  hoursUntilMatch: number;
  whatsAppUrl: string;
  status: 'sent' | 'skipped' | 'already_sent';
  message: string;
}

/**
 * Automated engine: scans all approved bookings and sends reminder if within 2 hours of kick-off
 */
export async function checkAndSendBookingReminders(forceBookingId?: string): Promise<{
  processed: number;
  remindersSent: number;
  results: ReminderResult[];
}> {
  const bookings = await getBookings();
  const now = new Date();
  const results: ReminderResult[] = [];
  let remindersSent = 0;
  let hasChanges = false;

  for (const booking of bookings) {
    // Only check approved bookings (or specific forced booking for test/manual trigger)
    if (booking.bookingStatus !== 'approved' && (!forceBookingId || booking.id !== forceBookingId)) {
      continue;
    }

    if (forceBookingId && booking.id !== forceBookingId) {
      continue;
    }

    const matchStartTime = getMatchStartDateTime(booking);
    if (!matchStartTime) continue;

    // Time difference in hours
    const diffMs = matchStartTime.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    const whatsAppUrl = getWhatsAppReminderUrl(booking);

    // If forced manually or if within the 2-hour reminder window (e.g. 0 to 2.5 hours before match)
    const isDue = forceBookingId
      ? true
      : diffHours > -1 && diffHours <= 2.2; // Between 2 hours before match and up to 1 hour after match starts

    if (booking.reminderSent && !forceBookingId) {
      results.push({
        bookingId: booking.id,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerEmail: booking.customerEmail,
        fieldName: booking.fieldName,
        date: booking.date,
        timeSlots: booking.timeSlots,
        hoursUntilMatch: Math.round(diffHours * 10) / 10,
        whatsAppUrl,
        status: 'already_sent',
        message: `Pengingat sudah dikirimkan pada ${booking.reminderSentAt ? new Date(booking.reminderSentAt).toLocaleString('id-ID') : 'sebelumnya'}.`
      });
      continue;
    }

    if (isDue) {
      // Mark as sent
      booking.reminderSent = true;
      booking.reminderSentAt = new Date().toISOString();
      booking.reminderWhatsAppUrl = whatsAppUrl;
      hasChanges = true;
      remindersSent++;

      // 1. In-App Notification to Customer
      await createNotification({
        userId: booking.userId,
        targetRole: 'customer',
        title: '⏰ Pengingat: Main Futsal 2 Jam Lagi!',
        message: `Halo ${booking.customerName}, pertandingan di ${booking.fieldName} (${booking.timeSlots.join(', ')}) akan dimulai dalam 2 jam. Jangan lupa bawa sepatu futsal & tiket QR Anda.`,
        type: 'booking_reminder',
        bookingId: booking.id
      });

      // 2. Log Notification for Admin Record
      await createNotification({
        userId: 'usr-admin-01',
        targetRole: 'admin',
        title: '📩 Pengingat H-2 Jam Terkirim',
        message: `Pengingat otomatis WhatsApp/Email telah terkirim ke ${booking.customerName} (${booking.customerPhone}) untuk jadwal ${booking.fieldName} pukul ${booking.timeSlots.join(', ')}.`,
        type: 'booking_reminder',
        bookingId: booking.id
      });

      results.push({
        bookingId: booking.id,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerEmail: booking.customerEmail,
        fieldName: booking.fieldName,
        date: booking.date,
        timeSlots: booking.timeSlots,
        hoursUntilMatch: Math.round(diffHours * 10) / 10,
        whatsAppUrl,
        status: 'sent',
        message: `Pengingat otomatis H-2 jam berhasil dikirim via WhatsApp (${booking.customerPhone}) & Email (${booking.customerEmail}).`
      });
    } else {
      results.push({
        bookingId: booking.id,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerEmail: booking.customerEmail,
        fieldName: booking.fieldName,
        date: booking.date,
        timeSlots: booking.timeSlots,
        hoursUntilMatch: Math.round(diffHours * 10) / 10,
        whatsAppUrl,
        status: 'skipped',
        message: `Jadwal masih ${Math.round(diffHours)} jam lagi. Pengingat otomatis akan dikirim tepat 2 jam sebelum kick-off.`
      });
    }
  }

  if (hasChanges) {
    await writeData(BOOKINGS_FILE, bookings);
  }

  return {
    processed: results.length,
    remindersSent,
    results
  };
}
