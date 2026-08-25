import { Booking } from '@/types';

/**
 * Helper to escape CSV cell content properly
 */
function escapeCsvCell(value: string | number | undefined | null): string {
  if (value === null || value === undefined) {
    return '""';
  }
  const str = String(value);
  // If string contains comma, double quote, or newline, wrap in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates and triggers browser download of a CSV file containing booking records
 * @param bookings Array of Booking objects to export
 * @param filenamePrefix Optional custom filename prefix
 */
export function exportBookingsToCsv(
  bookings: Booking[],
  filenamePrefix = 'laporan-booking-arena-hub'
): boolean {
  if (!bookings || bookings.length === 0) {
    alert('Tidak ada data booking untuk diekspor ke CSV.');
    return false;
  }

  // Define Headers in Indonesian & International standard
  const headers = [
    'Kode Pesanan',
    'Tanggal Main',
    'Nama Pemesan',
    'Email',
    'No. WhatsApp',
    'Nama Tim',
    'Nama Lapangan',
    'Slot Waktu',
    'Durasi (Jam)',
    'Harga per Jam (IDR)',
    'Total Biaya (IDR)',
    'Tipe Pembayaran',
    'Nominal Terbayar (IDR)',
    'Status Pembayaran',
    'Status Booking',
    'Catatan Pemesan',
    'Catatan Admin',
    'Waktu Dibuat'
  ];

  // Map rows
  const rows = bookings.map((b) => {
    return [
      escapeCsvCell(b.id),
      escapeCsvCell(b.date),
      escapeCsvCell(b.customerName),
      escapeCsvCell(b.customerEmail),
      escapeCsvCell(b.customerPhone),
      escapeCsvCell(b.teamName || '-'),
      escapeCsvCell(b.fieldName),
      escapeCsvCell(b.timeSlots.join('; ')),
      escapeCsvCell(b.durationHours),
      escapeCsvCell(b.pricePerHour),
      escapeCsvCell(b.totalPrice),
      escapeCsvCell(b.paymentType.toUpperCase()),
      escapeCsvCell(b.paidAmount),
      escapeCsvCell(b.paymentStatus.toUpperCase()),
      escapeCsvCell(b.bookingStatus.toUpperCase()),
      escapeCsvCell(b.notes || '-'),
      escapeCsvCell(b.adminNotes || '-'),
      escapeCsvCell(new Date(b.createdAt).toLocaleString('id-ID'))
    ].join(',');
  });

  // UTF-8 BOM (\uFEFF) ensures Microsoft Excel properly renders Indonesian characters
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

  // Create blob and trigger download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  const dateStamp = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `${filenamePrefix}-${dateStamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return true;
}
