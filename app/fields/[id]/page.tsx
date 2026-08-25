'use client';

import React, { useState, useEffect, use, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Field, TimeSlotStatus } from '@/types';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ArrowLeft, 
  ShieldCheck, 
  CreditCard, 
  QrCode, 
  ChevronRight, 
  Sparkles,
  Info,
  Check,
  ChevronLeft
} from 'lucide-react';

function FieldDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [field, setField] = useState<Field | null>(null);
  const [loadingField, setLoadingField] = useState(true);

  // Date selection state (default from query param or today)
  const initialDate = searchParams.get('date') || new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(initialDate);

  // Slots state
  const [slots, setSlots] = useState<TimeSlotStatus[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);

  // Booking Form Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [paymentType, setPaymentType] = useState<'full' | 'dp'>('full');
  const [customerName, setCustomerName] = useState(() => user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(() => user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(() => user?.phone || '');
  const [teamName, setTeamName] = useState(() => user?.teamName || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Load Field Data
  useEffect(() => {
    async function fetchField() {
      try {
        setLoadingField(true);
        const res = await fetch(`/api/fields/${resolvedParams.id}`);
        const data = await res.json();
        if (data.success) {
          setField(data.data);
        }
      } catch (err) {
        console.error('Error loading field:', err);
      } finally {
        setLoadingField(false);
      }
    }
    fetchField();
  }, [resolvedParams.id]);

  // Load Slot Availability for selected date
  useEffect(() => {
    if (!field) return;

    let isMounted = true;
    async function fetchSlots() {
      try {
        setLoadingSlots(true);
        const res = await fetch(`/api/bookings/check-slots?fieldId=${field?.id}&date=${selectedDate}`);
        const data = await res.json();
        if (data.success && isMounted) {
          setSlots(data.slots || []);
        }
      } catch (err) {
        console.error('Error fetching slots:', err);
      } finally {
        if (isMounted) setLoadingSlots(false);
      }
    }

    fetchSlots();
    return () => {
      isMounted = false;
    };
  }, [field, selectedDate]);

  // Slot toggle handler
  const handleToggleSlot = (slotLabel: string, isAvailable: boolean) => {
    if (!isAvailable) return;

    if (selectedSlots.includes(slotLabel)) {
      setSelectedSlots(selectedSlots.filter((s) => s !== slotLabel));
    } else {
      setSelectedSlots([...selectedSlots, slotLabel].sort());
    }
  };

  // Calculate pricing based on selected slots
  const calculateTotal = () => {
    if (!field || selectedSlots.length === 0) return 0;
    let total = 0;
    selectedSlots.forEach((slotLabel) => {
      const slotObj = slots.find((s) => s.slot === slotLabel);
      if (slotObj) {
        total += slotObj.price;
      } else {
        total += field.pricePerHour;
      }
    });
    return total;
  };

  const totalPrice = calculateTotal();
  const dpPrice = Math.round(totalPrice / 2);
  const amountToPay = paymentType === 'full' ? totalPrice : dpPrice;

  // Handle final booking submission
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setSubmitting(true);

    try {
      const payload = {
        fieldId: field?.id,
        userId: user?.id || 'guest-' + Date.now().toString(36),
        customerName,
        customerEmail,
        customerPhone,
        teamName,
        date: selectedDate,
        timeSlots: selectedSlots,
        paymentType,
        notes,
      };

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setSubmitting(false);

      if (data.success) {
        setShowBookingModal(false);
        router.push(`/dashboard?booked=success&id=${data.data.id}`);
      } else {
        setBookingError(data.message || 'Gagal memproses booking. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Booking submission error:', err);
      setSubmitting(false);
      setBookingError('Terjadi kesalahan jaringan.');
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Date helper chips (Today, Tomorrow, +2, +3, +4, +5, +6)
  const getNextDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('id-ID', { weekday: 'short' });
      const dayNum = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      days.push({ iso, label: i === 0 ? 'Hari Ini' : i === 1 ? 'Besok' : dayName, sub: dayNum });
    }
    return days;
  };

  if (loadingField) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Memuat detail lapangan & kalender slot...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!field) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Lapangan Tidak Ditemukan</h2>
            <p className="text-xs text-slate-600">Lapangan yang Anda cari mungkin sudah dinonaktifkan atau tautan salah.</p>
            <Link href="/" className="inline-block px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Breadcrumb Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-emerald-700 flex items-center gap-1 font-medium">
              <ArrowLeft className="w-3.5 h-3.5" />
              Semua Lapangan
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <span className="font-semibold text-slate-900 truncate">{field.name}</span>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT / TOP: Field Info & Interactive Slot Picker (8 Cols) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Field Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="relative h-64 sm:h-80 w-full bg-slate-900">
                <img
                  src={field.image}
                  alt={field.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                
                <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs">
                      {field.type}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-black/40 backdrop-blur-xs border border-white/20">
                      Ukuran: {field.dimensions}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {field.name}
                  </h1>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
                    Deskripsi & Karakteristik
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {field.description}
                  </p>
                </div>

                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2.5">
                    Fasilitas Terpasang (Include)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {field.amenities.map((amenity, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* INTERACTIVE CALENDAR & SLOT PICKER SECTION */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-emerald-600" />
                    Pilih Tanggal & Slot Jam Main
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sistem mengecek data pesanan real-time. Jam yang terisi otomatis terkunci.
                  </p>
                </div>

                {/* Date Input */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">Pilih Tanggal:</span>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Quick 7-Day Date Carousel */}
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {getNextDays().map((d) => {
                  const isSelected = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={`p-2.5 rounded-xl text-center border transition-all ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs font-bold'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
                      }`}
                    >
                      <p className="text-[11px] uppercase tracking-wider">{d.label}</p>
                      <p className={`text-xs mt-0.5 font-bold ${isSelected ? 'text-white' : 'text-slate-900'}`}>{d.sub}</p>
                    </button>
                  );
                })}
              </div>

              {/* Legend Bar */}
              <div className="flex flex-wrap items-center gap-4 text-xs pt-1 pb-2 border-y border-slate-100 font-medium text-slate-600">
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-md bg-white border-2 border-slate-300" />
                  <span>Tersedia</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-md bg-emerald-600" />
                  <span>Dipilih Anda</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-md bg-rose-100 border border-rose-300" />
                  <span className="text-rose-700">Sudah Terisi (Booked)</span>
                </div>
                <div className="flex items-center gap-1.5 ml-auto text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  <span>*Jam 18:00 - 23:00 = Tarif Malam (Peak Hour)</span>
                </div>
              </div>

              {/* SLOTS MATRIX */}
              {loadingSlots ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 py-8">
                  {[...Array(12)].map((_, i) => (
                    <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {slots.map((slotItem) => {
                    const isSelected = selectedSlots.includes(slotItem.slot);
                    const isBooked = !slotItem.isAvailable;

                    return (
                      <button
                        key={slotItem.slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => handleToggleSlot(slotItem.slot, slotItem.isAvailable)}
                        className={`relative p-3 rounded-xl border text-left transition-all flex flex-col justify-between min-h-[76px] ${
                          isBooked
                            ? 'bg-slate-100/90 border-slate-200 text-slate-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                            : 'bg-white hover:border-emerald-500 hover:bg-emerald-50/40 border-slate-200/90 text-slate-900 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className={`text-xs font-bold ${isSelected ? 'text-white' : isBooked ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                            {slotItem.slot}
                          </span>
                          {isBooked ? (
                            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                              Booked
                            </span>
                          ) : isSelected ? (
                            <div className="w-4 h-4 rounded-full bg-white text-emerald-600 flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <span className="text-[10px] text-emerald-600 font-semibold">
                              Pilih
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          {isBooked ? (
                            <span className="text-[10px] text-slate-500 truncate max-w-full">
                              {slotItem.bookedBy || 'Telah Dipesan'}
                            </span>
                          ) : (
                            <>
                              <span className={`font-semibold ${isSelected ? 'text-emerald-100' : 'text-slate-600'}`}>
                                {formatRupiah(slotItem.price)}
                              </span>
                              {slotItem.startHour >= 18 && slotItem.startHour < 23 && (
                                <span className={`text-[9px] px-1 py-0.2 rounded font-medium ${isSelected ? 'bg-emerald-700 text-emerald-100' : 'bg-amber-100 text-amber-800'}`}>
                                  Peak
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            </div>

          </div>

          {/* RIGHT: Floating Booking Summary & Action Card (4 Cols) */}
          <div className="lg:col-span-4">
            <div className="sticky top-20 bg-white rounded-2xl border border-slate-200/90 shadow-md p-6 space-y-6">
              
              <div className="border-b border-slate-100 pb-4">
                <h3 className="font-bold text-lg text-slate-900">Ringkasan Pesanan</h3>
                <p className="text-xs text-slate-500 mt-0.5">Konfirmasi slot jam dan rincian tarif sewa.</p>
              </div>

              {/* Selected date & slots recap */}
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Lapangan:</span>
                  <span className="font-semibold text-slate-800 text-right truncate max-w-[180px]">{field.name}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Tanggal Main:</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(selectedDate).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                
                <div>
                  <span className="text-slate-500 block mb-1.5">Slot Jam Terpilih ({selectedSlots.length} Jam):</span>
                  {selectedSlots.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-slate-400 text-[11px]">
                      Belum ada slot jam yang dipilih. Klik tombol slot di samping.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedSlots.map((s) => (
                        <span key={s} className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Price Calculation Box */}
              {selectedSlots.length > 0 && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Durasi:</span>
                    <span className="font-semibold text-slate-800">{selectedSlots.length} Jam</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Biaya Sewa:</span>
                    <span className="font-bold text-slate-900 text-sm">{formatRupiah(totalPrice)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-emerald-800 font-semibold">
                    <span>Opsi DP (50%):</span>
                    <span>{formatRupiah(dpPrice)}</span>
                  </div>
                </div>
              )}

              {/* Main Booking Button */}
              <div>
                <button
                  type="button"
                  disabled={selectedSlots.length === 0}
                  onClick={() => {
                    if (user) {
                      if (!customerName) setCustomerName(user.name);
                      if (!customerEmail) setCustomerEmail(user.email);
                      if (!customerPhone) setCustomerPhone(user.phone);
                      if (!teamName && user.teamName) setTeamName(user.teamName);
                    }
                    setShowBookingModal(true);
                  }}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  Lanjut ke Pembayaran ({selectedSlots.length} Jam)
                </button>
                <p className="text-[11px] text-center text-slate-400 mt-2">
                  Pembayaran aman & verifikasi cepat oleh admin
                </p>
              </div>

              {/* Guarantee badge */}
              <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Slot yang Anda pesan otomatis di-hold agar tidak diambil orang lain.
                </span>
              </div>

            </div>
          </div>

        </div>
      </main>

      {/* BOOKING & PAYMENT MODAL FORM */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-bold text-base text-slate-900">Formulir Reservasi Lapangan</h3>
                <p className="text-xs text-slate-500">Lengkapi data kontak & metode pembayaran</p>
              </div>
              <button
                onClick={() => setShowBookingModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleBookingSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
              {bookingError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                  {bookingError}
                </div>
              )}

              {/* Booking Summary Mini Box */}
              <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-xl p-3 text-xs space-y-1 text-emerald-900">
                <div className="flex justify-between font-semibold">
                  <span>{field.name}</span>
                  <span>{selectedDate}</span>
                </div>
                <div className="text-[11px] text-emerald-700">
                  Slot: {selectedSlots.join(', ')} ({selectedSlots.length} Jam)
                </div>
              </div>

              {/* Customer Inputs */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Pemesan / Penanggung Jawab *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Misal: Budi Santoso"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    No. WhatsApp (Aktif) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="081298765432"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Nama Tim / Klub
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Misal: Garuda FC"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Email Notifikasi
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="budi@gmail.com"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Payment Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Pilihan Pembayaran *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-xl border cursor-pointer text-xs flex flex-col justify-between transition-all ${
                      paymentType === 'full'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900">Bayar Lunas (100%)</span>
                      <input
                        type="radio"
                        name="payType"
                        checked={paymentType === 'full'}
                        onChange={() => setPaymentType('full')}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                    </div>
                    <span className="font-extrabold text-emerald-700 text-sm">
                      {formatRupiah(totalPrice)}
                    </span>
                  </label>

                  <label
                    className={`p-3 rounded-xl border cursor-pointer text-xs flex flex-col justify-between transition-all ${
                      paymentType === 'dp'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900">Uang Muka DP (50%)</span>
                      <input
                        type="radio"
                        name="payType"
                        checked={paymentType === 'dp'}
                        onChange={() => setPaymentType('dp')}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                    </div>
                    <span className="font-extrabold text-emerald-700 text-sm">
                      {formatRupiah(dpPrice)}
                    </span>
                    <span className="text-[10px] text-slate-500">Pelunasan di lokasi</span>
                  </label>
                </div>
              </div>

              {/* Payment Instructions & Mock QRIS */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Transfer Rekening / QRIS:</span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                    BCA: 8820-1234-5678 (Arena Hub)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Silakan lakukan transfer sejumlah <strong className="text-slate-800">{formatRupiah(amountToPay)}</strong>. Setelah submit, pesanan masuk ke sistem admin dan tiket QR Anda akan otomatis terbit.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Tolong siapkan 2 set rompi merah & kuning..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Memproses Reservasi...' : `Konfirmasi Booking (${formatRupiah(amountToPay)})`}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function FieldDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <FieldDetailContent params={params} />
    </Suspense>
  );
}
