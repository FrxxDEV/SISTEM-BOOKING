import { Booking } from '@/types';

/**
 * Escapes fields for CSV format according to RFC 4180
 */
function escapeCsvValue(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates a clean CSV file from booking objects and triggers immediate browser download.
 */
export function exportBookingsToCsv(bookings: Booking[], filenamePrefix = 'arena_hub_bookings'): boolean {
  if (typeof window === 'undefined') return false;

  const headers = [
    'ID Booking',
    'Tanggal Main',
    'Slot Waktu',
    'Durasi (Jam)',
    'Nama Lapangan',
    'Nama Pelanggan',
    'No. WhatsApp',
    'Email',
    'Nama Tim',
    'Tipe Pembayaran',
    'Total Biaya (Rp)',
    'Jumlah Terbayar (Rp)',
    'Status Booking',
    'Catatan Pelanggan',
    'Catatan Admin',
    'Pengingat H-2 Terkirim',
    'Waktu Dibuat'
  ];

  const rows = bookings.map((b) => [
    escapeCsvValue(b.id),
    escapeCsvValue(b.date),
    escapeCsvValue(b.timeSlots.join('; ')),
    escapeCsvValue(b.durationHours),
    escapeCsvValue(b.fieldName),
    escapeCsvValue(b.customerName),
    escapeCsvValue(b.customerPhone),
    escapeCsvValue(b.customerEmail),
    escapeCsvValue(b.teamName || '-'),
    escapeCsvValue(b.paymentType.toUpperCase()),
    escapeCsvValue(b.totalPrice),
    escapeCsvValue(b.paidAmount),
    escapeCsvValue(b.bookingStatus),
    escapeCsvValue(b.notes || '-'),
    escapeCsvValue(b.adminNotes || '-'),
    escapeCsvValue(b.reminderSent ? 'Ya' : 'Belum'),
    escapeCsvValue(new Date(b.createdAt).toLocaleString('id-ID'))
  ]);

  // UTF-8 BOM for Microsoft Excel compatibility
  const BOM = '\uFEFF';
  const csvContent = BOM + [headers.map(escapeCsvValue).join(','), ...rows.map((row) => row.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');

  const dateStamp = new Date().toISOString().split('T')[0];
  downloadLink.setAttribute('href', url);
  downloadLink.setAttribute('download', `${filenamePrefix}_${dateStamp}.csv`);
  downloadLink.style.visibility = 'hidden';

  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);

  return true;
}
