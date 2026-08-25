import fs from 'fs/promises';
import path from 'path';
import { User, Field, Booking, AppNotification } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const FIELDS_FILE = path.join(DATA_DIR, 'fields.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');

// Default initial data fallbacks (Only core Administrator account)
const DEFAULT_USERS: User[] = [
  {
    id: 'usr-admin-01',
    name: 'Admin Arena Hub',
    email: 'admin@futsalhub.id',
    password: 'admin123',
    phone: '081234567890',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

const DEFAULT_FIELDS: Field[] = [
  {
    id: 'fld-001',
    name: 'Lapangan 1 - Rumput Sintetis Pro',
    slug: 'lapangan-1-rumput-sintetis-pro',
    type: 'Rumput Sintetis Monofilament',
    dimensions: '26 x 16 Meter (Standar Nasional)',
    pricePerHour: 180000,
    peakPricePerHour: 220000,
    description: 'Lapangan rumput sintetis lembut dengan bantalan karet rubber pad ramah lutut. Dilengkapi penerangan 8 titik floodlight LED 400W anti silau, papan skor digital, dan tribun penonton nyaman.',
    amenities: [
      'Rumput Sintetis Premium 50mm',
      'Penerangan LED Pro 400W',
      'Papan Skor Digital',
      'Tribun Penonton 50 Kursi',
      'Ruang Ganti & Shower Panas',
      'Bola & Rompi Gratis (2 Set)',
      'Loker Kunci Pribadi'
    ],
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?w=800&auto=format&fit=crop&q=80'
    ],
    openingHour: '07:00',
    closingHour: '24:00',
    isActive: true,
    rating: 4.9,
    totalReviews: 142
  }
];

// Helper to ensure directory exists
async function ensureDirectoryExists() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Error creating data directory:', error);
  }
}

/**
 * Generic reader for JSON data files
 */
export async function readData<T>(filePath: string, defaultData: T): Promise<T> {
  await ensureDirectoryExists();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (error: unknown) {
    const err = error as NodeJS.ErrnoException;
    if (err && err.code === 'ENOENT') {
      // File does not exist, write default data and return
      await writeData(filePath, defaultData);
      return defaultData;
    }
    console.error(`Error reading data from ${filePath}:`, error);
    return defaultData;
  }
}

/**
 * Generic writer for JSON data files
 */
export async function writeData<T>(filePath: string, data: T): Promise<boolean> {
  await ensureDirectoryExists();
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error(`Error writing data to ${filePath}:`, error);
    return false;
  }
}

// ----------------- USER HELPERS -----------------
export async function getUsers(): Promise<User[]> {
  return await readData<User[]>(USERS_FILE, DEFAULT_USERS);
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const users = await getUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export async function getUserById(id: string): Promise<User | undefined> {
  const users = await getUsers();
  return users.find((u) => u.id === id);
}

export async function createUser(userData: Omit<User, 'id' | 'createdAt'>): Promise<User> {
  const users = await getUsers();
  const newUser: User = {
    ...userData,
    id: `usr-cust-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  await writeData(USERS_FILE, users);
  return newUser;
}

// ----------------- FIELD HELPERS -----------------
export async function getFields(): Promise<Field[]> {
  return await readData<Field[]>(FIELDS_FILE, DEFAULT_FIELDS);
}

export async function getFieldById(id: string): Promise<Field | undefined> {
  const fields = await getFields();
  return fields.find((f) => f.id === id || f.slug === id);
}

export async function createField(fieldData: Omit<Field, 'id'>): Promise<Field> {
  const fields = await getFields();
  const newField: Field = {
    ...fieldData,
    id: `fld-${Date.now().toString(36)}`,
  };
  fields.push(newField);
  await writeData(FIELDS_FILE, fields);
  return newField;
}

export async function updateField(id: string, updateData: Partial<Field>): Promise<Field | null> {
  const fields = await getFields();
  const index = fields.findIndex((f) => f.id === id);
  if (index === -1) return null;

  fields[index] = { ...fields[index], ...updateData };
  await writeData(FIELDS_FILE, fields);
  return fields[index];
}

export async function deleteField(id: string): Promise<boolean> {
  const fields = await getFields();
  const filtered = fields.filter((f) => f.id !== id);
  if (filtered.length === fields.length) return false;
  return await writeData(FIELDS_FILE, filtered);
}

// ----------------- BOOKING HELPERS -----------------
export async function getBookings(): Promise<Booking[]> {
  return await readData<Booking[]>(BOOKINGS_FILE, []);
}

export async function getBookingById(id: string): Promise<Booking | undefined> {
  const bookings = await getBookings();
  return bookings.find((b) => b.id === id);
}

export async function getBookingsByUser(userId: string): Promise<Booking[]> {
  const bookings = await getBookings();
  return bookings.filter((b) => b.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getBookingsByDateAndField(date: string, fieldId: string): Promise<Booking[]> {
  const bookings = await getBookings();
  return bookings.filter(
    (b) => b.date === date && b.fieldId === fieldId && (b.bookingStatus === 'approved' || b.bookingStatus === 'pending')
  );
}

export async function createBooking(bookingData: Omit<Booking, 'id' | 'createdAt' | 'qrCode'>): Promise<Booking> {
  const bookings = await getBookings();
  
  // Double-check for slot conflict
  const existingForDate = bookings.filter(
    (b) =>
      b.date === bookingData.date &&
      b.fieldId === bookingData.fieldId &&
      (b.bookingStatus === 'approved' || b.bookingStatus === 'pending')
  );

  for (const existing of existingForDate) {
    const overlapping = existing.timeSlots.some((slot) => bookingData.timeSlots.includes(slot));
    if (overlapping) {
      throw new Error(`Slot waktu yang dipilih sudah dipesan oleh pengguna lain.`);
    }
  }

  const cleanDateStr = bookingData.date.replace(/-/g, '');
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const id = `BKG-${cleanDateStr}-${randomSuffix}`;
  
  const newBooking: Booking = {
    ...bookingData,
    id,
    qrCode: `QR-${id}-${bookingData.bookingStatus.toUpperCase()}`,
    createdAt: new Date().toISOString()
  };

  bookings.unshift(newBooking);
  await writeData(BOOKINGS_FILE, bookings);
  return newBooking;
}

export async function updateBookingStatus(
  id: string,
  status: Booking['bookingStatus'],
  adminNotes?: string
): Promise<Booking | null> {
  const bookings = await getBookings();
  const index = bookings.findIndex((b) => b.id === id);
  if (index === -1) return null;

  const prevBooking = bookings[index];
  bookings[index].bookingStatus = status;
  if (adminNotes !== undefined) {
    bookings[index].adminNotes = adminNotes;
  }
  if (status === 'approved') {
    bookings[index].paymentStatus = bookings[index].paymentType === 'full' ? 'paid' : 'partial';
    bookings[index].qrCode = `QR-${id}-VERIFIED`;

    // Trigger notification for customer
    await createNotification({
      userId: prevBooking.userId,
      targetRole: 'customer',
      title: 'Booking Disetujui! 🎉',
      message: `Pesanan #${id} (${prevBooking.fieldName}, ${prevBooking.date}) telah diverifikasi & disetujui. Tiket QR aktif siap dipakai.`,
      type: 'booking_approved',
      bookingId: id,
    });
  } else if (status === 'rejected') {
    bookings[index].qrCode = `QR-${id}-REJECTED`;

    // Trigger notification for customer
    await createNotification({
      userId: prevBooking.userId,
      targetRole: 'customer',
      title: 'Booking Ditolak ⚠️',
      message: `Pesanan #${id} (${prevBooking.fieldName}) tidak dapat disetujui. ${adminNotes ? 'Alasan: ' + adminNotes : ''}`,
      type: 'booking_rejected',
      bookingId: id,
    });
  } else if (status === 'cancelled') {
    bookings[index].qrCode = `QR-${id}-CANCELLED`;
  }

  await writeData(BOOKINGS_FILE, bookings);
  return bookings[index];
}

/**
 * Cancel a booking with business rules validation:
 * - Pending bookings can be cancelled anytime by the customer.
 * - Approved bookings can only be cancelled if the match is at least H-1 in advance.
 * - Slot time is automatically released when status becomes 'cancelled'.
 */
export async function cancelBooking(
  id: string,
  reason?: string,
  cancelledByUserId?: string
): Promise<{ success: boolean; message: string; booking?: Booking }> {
  const bookings = await getBookings();
  const index = bookings.findIndex((b) => b.id === id);
  if (index === -1) {
    return { success: false, message: 'Data booking tidak ditemukan.' };
  }

  const booking = bookings[index];

  // Check if already cancelled or completed
  if (booking.bookingStatus === 'cancelled') {
    return { success: false, message: 'Pesanan ini sudah dibatalkan sebelumnya.' };
  }
  if (booking.bookingStatus === 'completed') {
    return { success: false, message: 'Pesanan yang sudah selesai dimainkan tidak dapat dibatalkan.' };
  }
  if (booking.bookingStatus === 'rejected') {
    return { success: false, message: 'Pesanan yang ditolak tidak perlu dibatalkan.' };
  }

  // Check H-1 rule for approved bookings
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const matchDate = new Date(booking.date);
  matchDate.setHours(0, 0, 0, 0);

  const diffTime = matchDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // If approved and less than 1 day before the match (H-0 or past)
  if (booking.bookingStatus === 'approved' && diffDays < 1) {
    return {
      success: false,
      message: 'Pembatalan mandiri untuk booking yang sudah disetujui hanya dapat dilakukan maksimal H-1 sebelum tanggal main. Untuk bantuan darurat hari H, hubungi Customer Service.',
    };
  }

  // Update status
  booking.bookingStatus = 'cancelled';
  booking.qrCode = `QR-${id}-CANCELLED`;
  const cancelNote = reason ? `[Dibatalkan Pelanggan: ${reason}]` : `[Dibatalkan oleh Pelanggan]`;
  booking.adminNotes = booking.adminNotes ? `${booking.adminNotes} ${cancelNote}` : cancelNote;

  bookings[index] = booking;
  await writeData(BOOKINGS_FILE, bookings);

  // Trigger Notifications:
  // 1. To Customer
  await createNotification({
    userId: booking.userId,
    targetRole: 'customer',
    title: 'Booking Dibatalkan 🚫',
    message: `Pesanan #${id} (${booking.fieldName}, tanggal ${booking.date}) telah berhasil dibatalkan. Slot jam telah dibebaskan.`,
    type: 'booking_cancelled',
    bookingId: id,
  });

  // 2. To Admin
  await createNotification({
    userId: 'usr-admin-01',
    targetRole: 'admin',
    title: 'Pesanan Dibatalkan Pelanggan 📢',
    message: `Booking #${id} (${booking.customerName} - ${booking.fieldName}, ${booking.date} slot ${booking.timeSlots.join(', ')}) telah dibatalkan. ${reason ? 'Alasan: ' + reason : ''}`,
    type: 'booking_cancelled',
    bookingId: id,
  });

  return {
    success: true,
    message: `Booking #${id} berhasil dibatalkan. Jadwal slot telah kembali tersedia.`,
    booking,
  };
}

export async function deleteBooking(id: string): Promise<boolean> {
  const bookings = await getBookings();
  const filtered = bookings.filter((b) => b.id !== id);
  if (filtered.length === bookings.length) return false;
  return await writeData(BOOKINGS_FILE, filtered);
}

// ----------------- NOTIFICATION HELPERS -----------------
export async function getNotifications(userId?: string, role?: string): Promise<AppNotification[]> {
  const list = await readData<AppNotification[]>(NOTIFICATIONS_FILE, []);
  
  return list.filter((n) => {
    if (role === 'admin') {
      return n.targetRole === 'admin' || n.targetRole === 'all';
    }
    if (userId) {
      return n.userId === userId || n.targetRole === 'customer' || n.targetRole === 'all';
    }
    return true;
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createNotification(
  data: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>
): Promise<AppNotification> {
  const list = await readData<AppNotification[]>(NOTIFICATIONS_FILE, []);
  
  const newNotif: AppNotification = {
    ...data,
    id: `notif-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  list.unshift(newNotif);
  // Keep last 100 notifications to prevent unbounded growth
  if (list.length > 100) {
    list.length = 100;
  }
  
  await writeData(NOTIFICATIONS_FILE, list);
  return newNotif;
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  const list = await readData<AppNotification[]>(NOTIFICATIONS_FILE, []);
  const index = list.findIndex((n) => n.id === id);
  if (index === -1) return false;

  list[index].isRead = true;
  return await writeData(NOTIFICATIONS_FILE, list);
}

export async function markAllNotificationsAsRead(userId?: string, role?: string): Promise<boolean> {
  const list = await readData<AppNotification[]>(NOTIFICATIONS_FILE, []);
  
  for (const item of list) {
    if (role === 'admin') {
      if (item.targetRole === 'admin' || item.targetRole === 'all') {
        item.isRead = true;
      }
    } else if (userId) {
      if (item.userId === userId || item.targetRole === 'customer' || item.targetRole === 'all') {
        item.isRead = true;
      }
    } else {
      item.isRead = true;
    }
  }

  return await writeData(NOTIFICATIONS_FILE, list);
}

export async function deleteNotification(id: string): Promise<boolean> {
  const list = await readData<AppNotification[]>(NOTIFICATIONS_FILE, []);
  const filtered = list.filter((n) => n.id !== id);
  if (filtered.length === list.length) return false;
  return await writeData(NOTIFICATIONS_FILE, filtered);
}
