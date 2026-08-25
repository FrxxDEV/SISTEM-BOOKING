'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Booking } from '@/types';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { 
  Ticket, 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  Clock3, 
  XCircle, 
  Plus, 
  QrCode, 
  Sparkles, 
  Download, 
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  Printer,
  Ban,
  AlertTriangle,
  RefreshCw,
  Info,
  Check,
  MessageCircle,
  BellRing,
  LogIn,
  UserPlus
} from 'lucide-react';

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Modal for digital ticket view
  const [selectedTicket, setSelectedTicket] = useState<Booking | null>(null);
  const [showSuccessBanner, setShowSuccessBanner] = useState(searchParams.get('booked') === 'success');

  // Cancellation Modal State
  const [cancelModalBooking, setCancelModalBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('Pemain berhalangan hadir');
  const [customReason, setCustomReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelErrorMessage, setCancelErrorMessage] = useState<string | null>(null);
  const [toastNotification, setToastNotification] = useState<{ title: string; message: string; type: 'success' | 'error' } | null>(null);

  const fetchUserBookings = async (showLoadingState = true) => {
    try {
      if (showLoadingState) setLoadingBookings(true);
      const url = user ? `/api/bookings?userId=${user.id}` : '/api/bookings';
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setBookings(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching customer bookings:', err);
    } finally {
      if (showLoadingState) setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (isLoading) return;

    let active = true;
    const load = async () => {
      try {
        // Run automated reminder check in background
        fetch('/api/notifications/reminders').catch(() => {});

        const url = user ? `/api/bookings?userId=${user.id}` : '/api/bookings';
        const res = await fetch(url);
        const data = await res.json();
        if (active && data.success) {
          setBookings(data.data || []);
        }
      } catch (err) {
        console.error('Error fetching customer bookings:', err);
      } finally {
        if (active) setLoadingBookings(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [user, isLoading]);

  const handleCancelBookingSubmit = async () => {
    if (!cancelModalBooking) return;
    setIsCancelling(true);
    setCancelErrorMessage(null);

    const finalReason = cancelReason === 'Lainnya' ? customReason : cancelReason;

    try {
      const res = await fetch(`/api/bookings/${cancelModalBooking.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: finalReason || 'Dibatalkan oleh pelanggan',
          userId: user?.id,
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        setCancelErrorMessage(result.message || 'Gagal membatalkan pesanan.');
        setIsCancelling(false);
        return;
      }

      // Optimistic update local state
      setBookings((prev) =>
        prev.map((b) =>
          b.id === cancelModalBooking.id
            ? { ...b, bookingStatus: 'cancelled', adminNotes: `[Dibatalkan Pelanggan: ${finalReason}]` }
            : b
        )
      );

      setCancelModalBooking(null);
      setToastNotification({
        title: 'Booking Dibatalkan',
        message: `Pesanan #${cancelModalBooking.id} berhasil dibatalkan. Slot jam telah dibebaskan kembali.`,
        type: 'success',
      });

      // Refresh data
      fetchUserBookings(false);
    } catch (err) {
      console.error('Error during cancellation:', err);
      setCancelErrorMessage('Terjadi kesalahan koneksi saat memproses pembatalan.');
    } finally {
      setIsCancelling(false);
    }
  };

  const isEligibleForCancellation = (booking: Booking): { eligible: boolean; note?: string } => {
    if (booking.bookingStatus === 'cancelled') {
      return { eligible: false, note: 'Sudah dibatalkan' };
    }
    if (booking.bookingStatus === 'completed') {
      return { eligible: false, note: 'Sudah selesai' };
    }
    if (booking.bookingStatus === 'rejected') {
      return { eligible: false, note: 'Pesanan ditolak' };
    }
    if (booking.bookingStatus === 'pending') {
      return { eligible: true, note: 'Menunggu review - dapat dibatalkan langsung' };
    }

    // Approved booking check H-1
    if (booking.bookingStatus === 'approved') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const matchDate = new Date(booking.date);
      matchDate.setHours(0, 0, 0, 0);

      const diffDays = Math.ceil((matchDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 1) {
        return { eligible: true, note: 'Bisa dibatalkan (H-1 sebelum main)' };
      }
      return { eligible: false, note: 'Batas pembatalan mandiri telah lewat (Hari H)' };
    }

    return { eligible: false };
  };

  const filteredBookings = bookings.filter((b) => {
    if (filterStatus === 'all') return true;
    return b.bookingStatus === filterStatus;
  });

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const getStatusBadge = (status: Booking['bookingStatus']) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Disetujui (Aktif)
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock3 className="w-3.5 h-3.5 text-amber-600" />
            Menunggu Verifikasi
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Ditolak
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300">
            <Ban className="w-3.5 h-3.5 text-slate-500" />
            Dibatalkan
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
            Selesai Main
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        
        {/* Toast / Alert Notification */}
        {toastNotification && (
          <div className="p-4 rounded-2xl bg-emerald-700 text-white shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-bold">
                <Check className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm">{toastNotification.title}</h4>
                <p className="text-xs text-emerald-100">{toastNotification.message}</p>
              </div>
            </div>
            <button
              onClick={() => setToastNotification(null)}
              className="text-xs text-white/80 hover:text-white px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Success Banner if redirected after booking */}
        {showSuccessBanner && !toastNotification && (
          <div className="p-4 rounded-2xl bg-emerald-600 text-white shadow-md flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Pesanan Booking Berhasil Diajukan!</h4>
                <p className="text-xs text-emerald-100">
                  Data booking Anda sudah tersimpan di sistem. Admin akan memverifikasi pembayaran Anda segera.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowSuccessBanner(false)}
              className="text-xs text-white/80 hover:text-white px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Unauthenticated Alert if not logged in */}
        {!isLoading && !user && (
          <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0 mt-0.5">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950">Anda Belum Masuk Akun Pelanggan</h3>
                <p className="text-xs text-amber-800 mt-0.5 max-w-2xl leading-relaxed">
                  Silakan masuk dengan akun Anda untuk melihat tiket resmi QR, riwayat booking pribadi, dan status notifikasi pengingat otomatis pertandingan futsal.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/auth/login?redirect=/dashboard"
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk (Login)</span>
              </Link>
              <Link
                href="/auth/register"
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Akun</span>
              </Link>
            </div>
          </div>
        )}

        {/* Dashboard Header & Profile Strip */}
        {user ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-extrabold text-xl flex items-center justify-center shadow-xs border-2 border-emerald-400">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 uppercase tracking-wider border border-emerald-200">
                    {user.role === 'admin' ? 'Admin' : 'Customer'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {user.email} {user.phone && `• ${user.phone}`} {user.teamName && `• Tim: ${user.teamName}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => fetchUserBookings(true)}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Perbarui Data"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <Link
                href="/"
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Booking Lapangan Baru
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center font-bold">
                <Ticket className="w-6 h-6 text-slate-600" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">Riwayat Booking Lapangan</h1>
                <p className="text-xs text-slate-500">
                  Daftar transaksi dan tiket QR sewa lapangan futsal Arena Hub
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Booking Lapangan</span>
            </Link>
          </div>
        )}

        {/* Overview Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Total Booking</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{bookings.length}</p>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Semua riwayat pesanan</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Disetujui (Aktif)</span>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {bookings.filter((b) => b.bookingStatus === 'approved').length}
            </p>
            <span className="text-[11px] text-emerald-700 mt-0.5 block">Tiket QR siap main</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Menunggu Verifikasi</span>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {bookings.filter((b) => b.bookingStatus === 'pending').length}
            </p>
            <span className="text-[11px] text-amber-700 mt-0.5 block">Dalam antrean admin</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Dibatalkan</span>
            <p className="text-2xl font-extrabold text-slate-600 mt-1">
              {bookings.filter((b) => b.bookingStatus === 'cancelled').length}
            </p>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Slot dibebaskan</span>
          </div>
        </div>

        {/* Bookings List Section */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-emerald-600" />
                Daftar Riwayat & Tiket Booking
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola status reservasi, cek tiket digital QR, atau batalkan pesanan Anda jika berhalangan.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Menunggu' },
                { id: 'approved', label: 'Disetujui' },
                { id: 'cancelled', label: 'Dibatalkan' },
                { id: 'rejected', label: 'Ditolak' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterStatus === tab.id
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings Grid / Table */}
          {loadingBookings ? (
            <div className="space-y-3 py-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl p-8">
              <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-700">Tidak ada riwayat booking</h3>
              <p className="text-xs text-slate-500 mt-1">Belum ada booking lapangan pada kategori ini.</p>
              <Link
                href="/"
                className="mt-4 inline-block px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-emerald-700 transition-colors"
              >
                Pilih Lapangan Sekarang
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => {
                const cancelCheck = isEligibleForCancellation(b);

                return (
                  <div
                    key={b.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-emerald-300 transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    {/* Left info */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-md">
                          #{b.id}
                        </span>
                        {getStatusBadge(b.bookingStatus)}
                        <span className="text-xs text-slate-400">
                          Dibuat: {new Date(b.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-slate-900">
                        {b.fieldName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{b.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Slot: {b.timeSlots.join(', ')} ({b.durationHours} Jam)</span>
                        </div>
                        {b.teamName && (
                          <span className="text-slate-500">
                            Tim: <strong>{b.teamName}</strong>
                          </span>
                        )}
                      </div>

                      {b.adminNotes && (
                        <p className={`text-xs px-3 py-1.5 rounded-lg border inline-block ${
                          b.bookingStatus === 'cancelled'
                            ? 'bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        }`}>
                          <strong>Catatan:</strong> {b.adminNotes}
                        </p>
                      )}
                    </div>

                    {/* Right Price & Actions */}
                    <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                      <div className="text-left md:text-right">
                        <p className="text-xs text-slate-500">Total Biaya ({b.paymentType.toUpperCase()}):</p>
                        <p className="text-base font-extrabold text-emerald-700">
                          {formatRupiah(b.totalPrice)}
                        </p>
                        {b.paymentType === 'dp' && (
                          <p className="text-[10px] text-amber-700">
                            Terbayar DP: {formatRupiah(b.paidAmount)}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Batalkan Button (Eligible: Pending anytime, or Approved H-1) */}
                        {cancelCheck.eligible && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelModalBooking(b);
                              setCancelErrorMessage(null);
                              setCancelReason('Pemain berhalangan hadir');
                              setCustomReason('');
                            }}
                            className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors flex items-center gap-1.5"
                            title="Batalkan Booking ini"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Batalkan</span>
                          </button>
                        )}

                        {/* View Ticket QR Button */}
                        {b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => setSelectedTicket(b)}
                            className="px-4 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors flex items-center gap-1.5"
                          >
                            <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Lihat Tiket QR</span>
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>

      </main>

      {/* CANCELLATION CONFIRMATION MODAL */}
      {cancelModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative">
            
            {/* Header */}
            <div className="bg-rose-50 border-b border-rose-100 p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-rose-900">Batalkan Pesanan Booking</h3>
                  <p className="text-xs text-rose-700 font-medium">Konfirmasi pembatalan reservasi lapangan</p>
                </div>
              </div>
              <button
                onClick={() => setCancelModalBooking(null)}
                disabled={isCancelling}
                className="w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-300 flex items-center justify-center text-slate-700 text-xs"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4 text-slate-800 text-xs">
              
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-semibold text-slate-900 text-sm">
                  #{cancelModalBooking.id} • {cancelModalBooking.fieldName}
                </p>
                <p className="text-slate-600">
                  Tanggal: <strong>{cancelModalBooking.date}</strong> | Slot Jam: <strong>{cancelModalBooking.timeSlots.join(', ')}</strong>
                </p>
                <p className="text-slate-500 text-[11px]">
                  Total Biaya: {formatRupiah(cancelModalBooking.totalPrice)} ({cancelModalBooking.paymentType.toUpperCase()})
                </p>
              </div>

              {/* Policy note */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 flex items-start gap-2.5 leading-relaxed">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[11px]">Aturan Pembatalan:</p>
                  <p className="text-[11px] text-amber-800">
                    Setelah dibatalkan, slot jam lapangan akan otomatis dibebaskan dan dapat dipesan oleh tim lain. Notifikasi pembatalan akan dikirim ke pengelola arena.
                  </p>
                </div>
              </div>

              {/* Reason Selection */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 text-xs">
                  Pilih Alasan Pembatalan:
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="Pemain berhalangan hadir">Pemain atau anggota tim berhalangan hadir</option>
                  <option value="Jadwal bentrok / ganti tanggal">Jadwal bentrok / Ingin ganti tanggal lain</option>
                  <option value="Kondisi cuaca atau darurat">Kondisi cuaca atau keadaan darurat</option>
                  <option value="Salah pilih jam / lapangan">Salah memilih jam / lapangan saat booking</option>
                  <option value="Lainnya">Alasan Lainnya</option>
                </select>

                {cancelReason === 'Lainnya' && (
                  <textarea
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    placeholder="Tuliskan alasan pembatalan Anda..."
                    rows={2}
                    className="w-full p-2.5 mt-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                )}
              </div>

              {cancelErrorMessage && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold">
                  {cancelErrorMessage}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCancelModalBooking(null)}
                  disabled={isCancelling}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleCancelBookingSubmit}
                  disabled={isCancelling}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  {isCancelling ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4" />
                      <span>Ya, Batalkan</span>
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* DIGITAL TICKET MODAL & OFFICIAL PDF PRINTABLE RECEIPT */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          
          {/* VISIBLE INTERACTIVE MODAL */}
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative max-h-[92vh] flex flex-col no-print">
            
            {/* Ticket Header */}
            <div className="bg-emerald-700 text-white p-5 relative overflow-hidden shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                      <Ticket className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-xs tracking-wider uppercase">E-Tiket &amp; Bukti Reservasi</span>
                  </div>
                  <h3 className="text-base font-extrabold mt-1.5 text-white leading-tight">
                    {selectedTicket.fieldName}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Ticket Body (Scrollable if needed) */}
            <div className="p-5 space-y-4 bg-white overflow-y-auto">
              
              {/* QR Code Presentation Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                <div className="inline-block p-3 bg-white rounded-xl shadow-xs border border-slate-200">
                  {/* Clean SVG Mock QR Code */}
                  <svg className="w-32 h-32 mx-auto text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                    <rect x="10" y="10" width="25" height="25" fill="#0f172a" />
                    <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="18" width="9" height="9" fill="#0f172a" />

                    <rect x="65" y="10" width="25" height="25" fill="#0f172a" />
                    <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="73" y="18" width="9" height="9" fill="#0f172a" />

                    <rect x="10" y="65" width="25" height="25" fill="#0f172a" />
                    <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="73" width="9" height="9" fill="#0f172a" />

                    <rect x="42" y="15" width="16" height="8" fill="#0f172a" />
                    <rect x="42" y="30" width="8" height="16" fill="#059669" />
                    <rect x="55" y="35" width="10" height="10" fill="#0f172a" />
                    <rect x="42" y="55" width="12" height="12" fill="#0f172a" />
                    <rect x="60" y="60" width="25" height="8" fill="#059669" />
                    <rect x="75" y="75" width="15" height="15" fill="#0f172a" />
                  </svg>
                </div>
                <p className="font-mono text-xs font-extrabold text-slate-900 tracking-wider">
                  {selectedTicket.qrCode || selectedTicket.id}
                </p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>TIKET RESMI TERVERIFIKASI</span>
                </div>
              </div>

              {/* Booking Specifications */}
              <div className="grid grid-cols-2 gap-2.5 text-xs border-y border-slate-100 py-3 bg-slate-50/50 rounded-xl px-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Kode Pesanan</span>
                  <span className="font-mono font-bold text-slate-900">{selectedTicket.id}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Status Booking</span>
                  <span className="capitalize font-bold text-emerald-700">{selectedTicket.bookingStatus}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Tanggal Main</span>
                  <span className="font-semibold text-slate-800">{selectedTicket.date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Slot Jam</span>
                  <span className="font-semibold text-slate-800">{selectedTicket.timeSlots.join(', ')}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Tim / Pemesan</span>
                  <span className="font-semibold text-slate-800">{selectedTicket.teamName || selectedTicket.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Biaya</span>
                  <span className="font-semibold text-slate-800">{formatRupiah(selectedTicket.totalPrice)}</span>
                </div>
              </div>

              {/* Automated Reminder Status & Info */}
              <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200 text-xs text-emerald-950 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-emerald-900">
                    <BellRing className="w-4 h-4 text-emerald-700" />
                    <span>Pengingat Otomatis H-2 Jam</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200/80 text-emerald-900">
                    {selectedTicket.reminderSent ? 'Terkirim' : 'Otomatis Aktif'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Sistem otomatis mengirimkan pesan pengingat ke WhatsApp <strong>{selectedTicket.customerPhone}</strong> &amp; Email <strong>{selectedTicket.customerEmail}</strong> tepat 2 jam sebelum kick-off.
                </p>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `⚽ *JADWAL MAIN FUTSAL - ARENA HUB* ⚽\n` +
                    `Halo Rekan Tim,\n` +
                    `Pengingat jadwal main futsal kita di *${selectedTicket.fieldName}*:\n` +
                    `📅 *Tanggal:* ${selectedTicket.date}\n` +
                    `⏰ *Pukul:* ${selectedTicket.timeSlots.join(', ')}\n` +
                    `📍 *Lokasi:* Arena Futsal Hub\n` +
                    `🎫 *Kode Tiket:* ${selectedTicket.id}\n\n` +
                    `Mohon datang 15 menit sebelum kick-off!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Bagikan Jadwal / Tiket ke Grup WhatsApp Tim</span>
                </a>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Tutup
                </button>
              </div>

            </div>

          </div>

          {/* DEDICATED OFFICIAL PRINTABLE RECEIPT / PDF LAYOUT */}
          <div id="printable-receipt" className="hidden print:block bg-white text-slate-900 font-sans p-8 max-w-3xl mx-auto">
            {/* Header */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-sm">
                    AF
                  </div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-900">
                    ARENA FUTSAL HUB
                  </h1>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Kompleks Olahraga Futsal Modern • Jl. Stadion Utama No. 88, Jakarta Selatan
                </p>
                <p className="text-xs text-slate-600">
                  WhatsApp: +62 812-3456-7890 • Email: info@futsalhub.id
                </p>
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-lg border border-emerald-300 uppercase tracking-wider mb-1">
                  E-TIKET &amp; KUITANSI RESMI
                </span>
                <p className="font-mono text-sm font-bold text-slate-800">
                  NO: {selectedTicket.id}
                </p>
                <p className="text-[11px] text-slate-500">
                  Diterbitkan: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Status Stamp & Customer Grid */}
            <div className="grid grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-200 mb-6">
              <div>
                <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Informasi Pemesan</h2>
                <div className="space-y-1 text-xs">
                  <p className="text-slate-600">Nama Pelanggan: <strong className="text-slate-900 font-bold">{selectedTicket.customerName}</strong></p>
                  <p className="text-slate-600">Nama Tim: <strong className="text-slate-900 font-bold">{selectedTicket.teamName || '-'}</strong></p>
                  <p className="text-slate-600">No. WhatsApp: <strong className="text-slate-900">{selectedTicket.customerPhone}</strong></p>
                  <p className="text-slate-600">Email: <strong className="text-slate-900">{selectedTicket.customerEmail}</strong></p>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Jadwal &amp; Lapangan</h2>
                <div className="space-y-1 text-xs">
                  <p className="text-slate-600">Lapangan: <strong className="text-slate-900 font-bold">{selectedTicket.fieldName}</strong></p>
                  <p className="text-slate-600">Tanggal Pertandingan: <strong className="text-slate-900 font-bold">{selectedTicket.date}</strong></p>
                  <p className="text-slate-600">Slot Jam: <strong className="text-slate-900 font-bold">{selectedTicket.timeSlots.join(', ')}</strong></p>
                  <p className="text-slate-600">Total Durasi: <strong className="text-slate-900">{selectedTicket.durationHours} Jam</strong></p>
                </div>
              </div>
            </div>

            {/* Financial Breakdown Table */}
            <div className="mb-6">
              <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Rincian Pembayaran</h2>
              <table className="w-full text-xs text-left border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="p-2.5 font-bold text-slate-700">Deskripsi</th>
                    <th className="p-2.5 font-bold text-slate-700 text-center">Durasi</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Tarif / Jam</th>
                    <th className="p-2.5 font-bold text-slate-700 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 text-slate-800">
                      Sewa {selectedTicket.fieldName} ({selectedTicket.timeSlots.join(', ')})
                    </td>
                    <td className="p-2.5 text-slate-800 text-center">{selectedTicket.durationHours} Jam</td>
                    <td className="p-2.5 text-slate-800 text-right">{formatRupiah(selectedTicket.pricePerHour)}</td>
                    <td className="p-2.5 text-slate-900 font-bold text-right">{formatRupiah(selectedTicket.totalPrice)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={3} className="p-2.5 text-right text-slate-700">Total Tagihan:</td>
                    <td className="p-2.5 text-right text-slate-900 text-sm font-extrabold">{formatRupiah(selectedTicket.totalPrice)}</td>
                  </tr>
                  <tr className="bg-emerald-50 text-emerald-900 font-bold">
                    <td colSpan={3} className="p-2.5 text-right text-emerald-800">Jumlah Telah Dibayar ({selectedTicket.paymentType.toUpperCase()}):</td>
                    <td className="p-2.5 text-right text-emerald-700 text-sm font-extrabold">{formatRupiah(selectedTicket.paidAmount)}</td>
                  </tr>
                  {selectedTicket.totalPrice > selectedTicket.paidAmount && (
                    <tr className="bg-amber-50 text-amber-900 font-bold">
                      <td colSpan={3} className="p-2.5 text-right text-amber-800">Sisa Pelunasan di Lokasi:</td>
                      <td className="p-2.5 text-right text-amber-700 font-extrabold">{formatRupiah(selectedTicket.totalPrice - selectedTicket.paidAmount)}</td>
                    </tr>
                  )}
                </tfoot>
              </table>
            </div>

            {/* QR Code & Check-in Verification Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-dashed border-emerald-600 bg-emerald-50/40 mb-6">
              <div className="space-y-1 max-w-sm">
                <span className="text-[10px] font-black tracking-wider uppercase text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded">
                  KODE VERIFIKASI RESMI
                </span>
                <p className="font-mono text-sm font-black text-slate-900">
                  {selectedTicket.qrCode || selectedTicket.id}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug">
                  Tunjukkan barcode atau lembar dokumen ini kepada kasir/petugas lapangan Arena Hub saat tiba di lokasi sebelum kick-off.
                </p>
              </div>

              <div className="p-2 bg-white rounded-xl border border-slate-300">
                <svg className="w-24 h-24 text-slate-900" viewBox="0 0 100 100" fill="currentColor">
                  <rect x="10" y="10" width="25" height="25" fill="#0f172a" />
                  <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                  <rect x="18" y="18" width="9" height="9" fill="#0f172a" />

                  <rect x="65" y="10" width="25" height="25" fill="#0f172a" />
                  <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                  <rect x="73" y="18" width="9" height="9" fill="#0f172a" />

                  <rect x="10" y="65" width="25" height="25" fill="#0f172a" />
                  <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                  <rect x="18" y="73" width="9" height="9" fill="#0f172a" />

                  <rect x="42" y="15" width="16" height="8" fill="#0f172a" />
                  <rect x="42" y="30" width="8" height="16" fill="#059669" />
                  <rect x="55" y="35" width="10" height="10" fill="#0f172a" />
                  <rect x="42" y="55" width="12" height="12" fill="#0f172a" />
                  <rect x="60" y="60" width="25" height="8" fill="#059669" />
                  <rect x="75" y="75" width="15" height="15" fill="#0f172a" />
                </svg>
              </div>
            </div>

            {/* Terms & Regulations */}
            <div className="text-[10px] text-slate-500 border-t border-slate-200 pt-4 space-y-1 mb-8">
              <p className="font-bold text-slate-700">Tata Tertib &amp; Syarat Masuk Arena:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Wajib hadir di lokasi minimal 15 menit sebelum jadwal pertandingan dimulai.</li>
                <li>Wajib mengenakan sepatu olahraga khusus futsal (sol karet/non-marking). Dilarang memakai sepatu sepakbola berpaku besi.</li>
                <li>Dilarang merokok, membawa senjata tajam, alkohol, atau obat-obatan terlarang di dalam arena olahraga.</li>
                <li>Pihak pengelola berhak mengatur ulang jadwal apabila terjadi kondisi darurat/force majeure.</li>
              </ul>
            </div>

            {/* Signatures & Stamp */}
            <div className="flex justify-between items-end text-xs text-slate-700 pt-4 border-t border-slate-200">
              <div>
                <p className="text-[11px] text-slate-500">Dicetak secara otomatis melalui sistem:</p>
                <p className="font-bold text-emerald-800">Arena Futsal Hub Online Booking Engine</p>
                <p className="text-[10px] text-slate-400">Verifikasi Dokumen: Valid &amp; Authentic</p>
              </div>

              <div className="text-center">
                <div className="w-28 h-10 border-b border-slate-400 mb-1 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-emerald-700 italic">VERIFIED BY SYSTEM</span>
                </div>
                <p className="font-bold text-slate-800">Pengelola Arena Hub</p>
                <p className="text-[10px] text-slate-500">Official Management Stamp</p>
              </div>
            </div>

          </div>

        </div>
      )}

      <Footer />
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
