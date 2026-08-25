'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Booking, Field } from '@/types';
import { 
  CalendarCheck, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Eye, 
  Trash2, 
  FileText, 
  Check, 
  X,
  CreditCard,
  RefreshCw,
  QrCode,
  Download,
  BellRing,
  MessageCircle,
  Send,
  Sparkles
} from 'lucide-react';
import { exportBookingsToCsv } from '@/lib/csvExport';

function AdminBookingsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanningReminders, setScanningReminders] = useState(false);
  const [reminderToast, setReminderToast] = useState<{ title: string; message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [fieldFilter, setFieldFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'view' | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadData = async (showLoadingState = true) => {
    try {
      if (showLoadingState) setLoading(true);
      const [resB, resF] = await Promise.all([
        fetch('/api/bookings'),
        fetch('/api/fields')
      ]);
      const dataB = await resB.json();
      const dataF = await resF.json();

      if (dataB.success) setBookings(dataB.data || []);
      if (dataF.success) setFields(dataF.data || []);
    } catch (err) {
      console.error('Error loading bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleScanReminders = async () => {
    try {
      setScanningReminders(true);
      const res = await fetch('/api/notifications/reminders');
      const data = await res.json();
      if (data.success) {
        setReminderToast({
          title: 'Pemindaian Pengingat Otomatis Selesai! ⏰',
          message: data.message || `${data.data?.remindersSent || 0} pengingat H-2 WhatsApp/Email berhasil dikirim.`,
          type: 'success'
        });
        loadData(false);
      } else {
        setReminderToast({
          title: 'Gagal Memproses Pengingat',
          message: data.message || 'Terjadi kesalahan sistem saat pemindaian.',
          type: 'error'
        });
      }
    } catch (err) {
      console.error('Error scanning reminders:', err);
      setReminderToast({
        title: 'Gagal Memproses Pengingat',
        message: 'Gagal menghubungi server.',
        type: 'error'
      });
    } finally {
      setScanningReminders(false);
    }
  };

  const handleSendSingleReminder = async (b: Booking) => {
    try {
      const res = await fetch('/api/notifications/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: b.id })
      });
      const data = await res.json();
      if (data.success) {
        setReminderToast({
          title: 'Pengingat Terkirim! 📲',
          message: `Notifikasi H-2 ke ${b.customerName} (${b.customerPhone}) telah diproses & dicatat.`,
          type: 'success'
        });
        loadData(false);
        if (data.whatsAppUrl) {
          window.open(data.whatsAppUrl, '_blank');
        }
      }
    } catch (err) {
      console.error('Error sending reminder:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        const [resB, resF] = await Promise.all([
          fetch('/api/bookings'),
          fetch('/api/fields')
        ]);
        const dataB = await resB.json();
        const dataF = await resF.json();

        if (isMounted) {
          if (dataB.success) setBookings(dataB.data || []);
          if (dataF.success) setFields(dataF.data || []);
        }
      } catch (err) {
        console.error('Error loading bookings:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleUpdateStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      setSubmittingAction(true);
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminNotes: adminNoteInput,
        }),
      });

      const data = await res.json();
      setSubmittingAction(false);

      if (data.success) {
        setActionType(null);
        setSelectedBooking(null);
        setAdminNoteInput('');
        await loadData();
      } else {
        alert(data.message || 'Gagal mengubah status.');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      setSubmittingAction(false);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus booking ini? Tindakan ini tidak dapat dibatalkan.')) {
      return;
    }

    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setActionType(null);
        setSelectedBooking(null);
        await loadData();
      }
    } catch (err) {
      console.error('Error deleting booking:', err);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.bookingStatus === statusFilter;
    const matchField = fieldFilter === 'all' || b.fieldId === fieldFilter;
    const matchDate = !dateFilter || b.date === dateFilter;
    const matchSearch = 
      b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.teamName && b.teamName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      b.customerPhone.includes(searchQuery);

    return matchStatus && matchField && matchDate && matchSearch;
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            Pending
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" />
            Rejected
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700 border border-slate-300">
            Dibatalkan
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const handleExportFilteredCsv = () => {
    if (filteredBookings.length === 0) {
      setReminderToast({
        title: 'Ekspor Dibatalkan',
        message: 'Tidak ada data booking yang sesuai dengan filter untuk diekspor.',
        type: 'info'
      });
      return;
    }
    const success = exportBookingsToCsv(filteredBookings, `arena_hub_bookings_${statusFilter}`);
    if (success) {
      setReminderToast({
        title: 'Ekspor Berhasil! 📊',
        message: `${filteredBookings.length} data booking berhasil diunduh ke format CSV.`,
        type: 'success'
      });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Reminder Alert Banner */}
      {reminderToast && (
        <div className={`p-4 rounded-2xl shadow-xs flex items-center justify-between animate-in fade-in duration-150 ${
          reminderToast.type === 'success' ? 'bg-emerald-800 text-white' : 'bg-rose-800 text-white'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-bold">
              <BellRing className="w-4 h-4 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-xs">{reminderToast.title}</h4>
              <p className="text-[11px] text-white/90">{reminderToast.message}</p>
            </div>
          </div>
          <button
            onClick={() => setReminderToast(null)}
            className="text-[11px] text-white/80 hover:text-white px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Manajemen Booking & Pesanan</h1>
          <p className="text-xs text-slate-500 mt-1">
            Verifikasi bukti transfer, setujui/tolak jadwal, dan kirim pengingat otomatis WhatsApp H-2.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleScanReminders}
            disabled={scanningReminders}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-teal-900 bg-teal-50 border border-teal-300 hover:bg-teal-100 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Scan jadwal dan kirim notifikasi WhatsApp & Email untuk pertandingan 2 jam lagi"
          >
            <BellRing className={`w-3.5 h-3.5 text-teal-700 ${scanningReminders ? 'animate-bounce' : ''}`} />
            <span>{scanningReminders ? 'Memindai...' : 'Scan Pengingat H-2'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportFilteredCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
            title="Unduh data booking yang sesuai filter ke format CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor CSV ({filteredBookings.length})</span>
          </button>

          <button
            onClick={() => loadData(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Status Pesanan
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Semua Status ({bookings.length})</option>
              <option value="pending">Menunggu Verifikasi (Pending)</option>
              <option value="approved">Disetujui (Approved)</option>
              <option value="cancelled">Dibatalkan (Cancelled)</option>
              <option value="rejected">Ditolak (Rejected)</option>
            </select>
          </div>

          {/* Field Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Filter Lapangan
            </label>
            <select
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Semua Lapangan</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Tanggal Main
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Keyword Search */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Cari Nama / Tim / ID
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Misal: Budi, Garuda FC..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

        </div>

        {/* Active Filter chips & Reset */}
        {(statusFilter !== 'all' || fieldFilter !== 'all' || dateFilter || searchQuery) && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 text-[11px]">
              Menampilkan {filteredBookings.length} dari {bookings.length} total pesanan
            </span>
            <button
              onClick={() => {
                setStatusFilter('all');
                setFieldFilter('all');
                setDateFilter('');
                setSearchQuery('');
              }}
              className="text-xs text-emerald-700 font-bold hover:underline"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>

      {/* Bookings Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold">Memuat database pesanan...</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Tidak ada pesanan yang sesuai filter</p>
            <p className="text-xs text-slate-400 mt-0.5">Coba sesuaikan status atau tanggal pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">ID Pesanan</th>
                  <th className="py-3.5 px-4">Pelanggan & Tim</th>
                  <th className="py-3.5 px-4">Lapangan</th>
                  <th className="py-3.5 px-4">Tanggal & Slot Jam</th>
                  <th className="py-3.5 px-4">Biaya & Pembayaran</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* ID */}
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {b.id}
                      <span className="block text-[10px] font-normal text-slate-400 font-sans">
                        {new Date(b.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{b.customerName}</p>
                      <p className="text-[11px] text-slate-500">{b.customerPhone}</p>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {b.teamName && (
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {b.teamName}
                          </span>
                        )}
                        {b.bookingStatus === 'approved' && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            b.reminderSent 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}>
                            {b.reminderSent ? '✓ WA H-2 Sent' : '⏰ WA H-2 Siap'}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Field */}
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {b.fieldName}
                    </td>

                    {/* Date & Slots */}
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{b.date}</p>
                      <p className="text-[11px] text-emerald-700 font-medium">
                        {b.timeSlots.join(', ')} ({b.durationHours} Jam)
                      </p>
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{formatRupiah(b.totalPrice)}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">
                        Tipe: {b.paymentType} {b.paymentType === 'dp' && `(${formatRupiah(b.paidAmount)})`}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      {getStatusBadge(b.bookingStatus)}
                    </td>

                    {/* Action buttons */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {b.bookingStatus === 'approved' && (
                          <button
                            onClick={() => handleSendSingleReminder(b)}
                            title="Kirim Pesan WhatsApp Pengingat H-2 ke Pelanggan"
                            className="p-1.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:text-emerald-900 border border-emerald-200 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedBooking(b);
                            setActionType('view');
                          }}
                          title="Lihat Detail"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {b.bookingStatus === 'pending' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedBooking(b);
                                setAdminNoteInput('Sudah dikonfirmasi. Silakan datang 15 menit sebelum kick-off.');
                                setActionType('approve');
                              }}
                              title="Setujui (Approve)"
                              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>

                            <button
                              onClick={() => {
                                setSelectedBooking(b);
                                setAdminNoteInput('Bukti transfer tidak sesuai nominal.');
                                setActionType('reject');
                              }}
                              title="Tolak (Reject)"
                              className="px-2 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => handleDeleteBooking(b.id)}
                          title="Hapus"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* APPROVE / REJECT MODAL */}
      {(actionType === 'approve' || actionType === 'reject') && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                actionType === 'approve' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}>
                {actionType === 'approve' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {actionType === 'approve' ? 'Setujui Pesanan Booking' : 'Tolak Pesanan Booking'}
                </h3>
                <p className="text-xs text-slate-500">ID: #{selectedBooking.id}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1 text-slate-700">
              <p><strong>Pelanggan:</strong> {selectedBooking.customerName} ({selectedBooking.customerPhone})</p>
              <p><strong>Lapangan:</strong> {selectedBooking.fieldName}</p>
              <p><strong>Jadwal:</strong> {selectedBooking.date} • {selectedBooking.timeSlots.join(', ')}</p>
              <p><strong>Total:</strong> {formatRupiah(selectedBooking.totalPrice)} ({selectedBooking.paymentType.toUpperCase()})</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Admin untuk Pelanggan (Ditampilkan di Tiket):
              </label>
              <textarea
                rows={2}
                value={adminNoteInput}
                onChange={(e) => setAdminNoteInput(e.target.value)}
                className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submittingAction}
                onClick={() => handleUpdateStatus(selectedBooking.id, actionType === 'approve' ? 'approved' : 'rejected')}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl shadow-xs ${
                  actionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingAction ? 'Menyimpan...' : actionType === 'approve' ? 'Konfirmasi Approve' : 'Konfirmasi Tolak'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL / VIEW MODAL */}
      {actionType === 'view' && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Rincian Lengkap Booking</h3>
                <p className="text-xs text-slate-500 font-mono">#{selectedBooking.id}</p>
              </div>
              <button
                onClick={() => setActionType(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Nama Pemesan</span>
                  <span className="font-bold text-slate-800">{selectedBooking.customerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">No. WhatsApp</span>
                  <span className="font-semibold text-slate-800">{selectedBooking.customerPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Email</span>
                  <span className="font-semibold text-slate-800">{selectedBooking.customerEmail}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Nama Tim</span>
                  <span className="font-semibold text-slate-800">{selectedBooking.teamName || '-'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Lapangan</span>
                  <span className="font-bold text-slate-800">{selectedBooking.fieldName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Tanggal Main</span>
                  <span className="font-bold text-emerald-700">{selectedBooking.date}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Slot Jam</span>
                  <span className="font-bold text-slate-800">{selectedBooking.timeSlots.join(', ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Status Booking</span>
                  <span className="font-bold capitalize text-emerald-700">{selectedBooking.bookingStatus}</span>
                </div>
              </div>

              {/* Automated Reminder Status Card */}
              {selectedBooking.bookingStatus === 'approved' && (
                <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                      <BellRing className="w-4 h-4 text-emerald-700" />
                      <span>Notifikasi Pengingat Otomatis H-2</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedBooking.reminderSent 
                        ? 'bg-emerald-200 text-emerald-900' 
                        : 'bg-teal-100 text-teal-800'
                    }`}>
                      {selectedBooking.reminderSent ? 'Sudah Terkirim' : 'Siap Dikirim'}
                    </span>
                  </div>

                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Pengingat akan otomatis dikirimkan ke <strong>{selectedBooking.customerPhone}</strong> (WhatsApp) dan <strong>{selectedBooking.customerEmail}</strong> (Email) dua jam sebelum waktu main ({selectedBooking.date} • {selectedBooking.timeSlots[0] || '08:00'}).
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSendSingleReminder(selectedBooking)}
                      className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Kirim / Buka WhatsApp Pengingat Sekarang</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Payment Proof Mock image */}
              <div>
                <span className="text-slate-500 font-bold block mb-1">Bukti Transfer Pembayaran:</span>
                <div className="rounded-xl overflow-hidden border border-slate-200 h-44 bg-slate-100 relative">
                  <img
                    src={selectedBooking.paymentProof || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&auto=format&fit=crop&q=80'}
                    alt="Bukti Transfer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-slate-950/80 text-white text-[10px] px-2 py-1 rounded-md">
                    Jumlah Terbayar: {formatRupiah(selectedBooking.paidAmount)} ({selectedBooking.paymentType.toUpperCase()})
                  </div>
                </div>
              </div>

              {selectedBooking.notes && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <span className="font-bold text-amber-900 block mb-0.5">Catatan Khusus Pemesan:</span>
                  <p className="text-amber-800">{selectedBooking.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-semibold">Memuat manajemen booking...</p>
        </div>
      }
    >
      <AdminBookingsContent />
    </Suspense>
  );
}
