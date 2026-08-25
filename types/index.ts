export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  role: UserRole;
  teamName?: string;
  avatar?: string;
  createdAt: string;
}

export interface Field {
  id: string;
  name: string;
  slug: string;
  type: string;
  dimensions: string;
  pricePerHour: number;
  peakPricePerHour?: number;
  description: string;
  amenities: string[];
  image: string;
  gallery: string[];
  openingHour: string; // e.g. "07:00"
  closingHour: string; // e.g. "24:00"
  isActive: boolean;
  rating: number;
  totalReviews: number;
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled';
export type PaymentType = 'full' | 'dp';
export type PaymentStatus = 'paid' | 'unpaid' | 'partial';

export type NotificationType = 
  | 'booking_created' 
  | 'booking_approved' 
  | 'booking_rejected' 
  | 'booking_cancelled' 
  | 'booking_reminder'
  | 'info';

export interface AppNotification {
  id: string;
  userId?: string;
  targetRole: 'customer' | 'admin' | 'all';
  title: string;
  message: string;
  type: NotificationType;
  bookingId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Booking {
  id: string;
  fieldId: string;
  fieldName: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  teamName?: string;
  date: string; // YYYY-MM-DD
  timeSlots: string[]; // e.g. ["19:00 - 20:00", "20:00 - 21:00"]
  durationHours: number;
  pricePerHour: number;
  totalPrice: number;
  paymentType: PaymentType;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  paymentProof?: string;
  notes?: string;
  adminNotes?: string;
  qrCode?: string;
  reminderSent?: boolean;
  reminderSentAt?: string;
  reminderWhatsAppUrl?: string;
  createdAt: string;
}

export interface TimeSlotStatus {
  slot: string; // "19:00 - 20:00"
  startHour: number;
  endHour: number;
  isAvailable: boolean;
  status: 'available' | 'pending' | 'approved' | 'closed';
  price: number;
  bookedBy?: string;
  bookingId?: string;
}
