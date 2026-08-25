'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Booking, Field } from '@/types';
import { exportBookingsToCsv } from '@/lib/exportCsv';
import { 
  TrendingUp, 
  CalendarCheck, 
  Clock3, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  ArrowUpRight, 
  Sparkles, 
  RefreshCw,
  Users,
  AlertCircle,
  Download,
  FileSpreadsheet
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];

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
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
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
        console.error('Error loading dashboard data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleQuickApprove = async (id: string) => {
    try {
      setActionLoading(id);
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'approved',
          adminNotes: 'Disetujui instan oleh Admin.',
        }),
      });
      const data = await res.json();
      if (data.success) {
        await loadData();
      }
    } catch (err) {
      console.error('Quick approve error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Calculations
  const totalRevenue = bookings
    .filter((b) => b.bookingStatus === 'approved' || b.bookingStatus === 'completed')
    .reduce((acc, curr) => acc + curr.paidAmount, 0);

  const todayBookings = bookings.filter((b) => b.date === todayStr);
  const pendingBookings = bookings.filter((b) => b.bookingStatus === 'pending');
  const approvedBookings = bookings.filter((b) => b.bookingStatus === 'approved');

  const handleExportCsv = () => {
    exportBookingsToCsv(bookings, 'laporan-booking-arena-hub');
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      
      {/* Top Welcome & Refresh Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dashboard Ringkasan Operasional</h1>
          <p className="text-xs text-slate-500 mt-1">
            Pantau arus pendapatan, status verifikasi pesanan, dan utilisasi lapangan futsal secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
            title="Unduh semua data reservasi booking ke format CSV / Excel"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor CSV ({bookings.length})</span>
          </button>
          <button
            onClick={() => loadData(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan Data</span>
          </button>
          <Link
            href="/admin/bookings"
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs"
          >
            Kelola Semua Pesanan
          </Link>
        </div>
      </div>

      {/* KPI / Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Revenue */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Pendapatan Terverifikasi</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-emerald-700">{formatRupiah(totalRevenue)}</p>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Akumulasi dari booking approved/lunas</span>
          </div>
        </div>

        {/* Card 2: Today's Bookings */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Booking Hari Ini</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{todayBookings.length} Jadwal</p>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Tanggal: {todayStr}</span>
          </div>
        </div>

        {/* Card 3: Pending Approvals */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Perlu Verifikasi (Pending)</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock3 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-amber-600">{pendingBookings.length} Pesanan</p>
            <span className="text-[11px] text-amber-700 font-medium mt-0.5 block">Menunggu persetujuan admin</span>
          </div>
        </div>

        {/* Card 4: Total Fields */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Lapangan</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{fields.length} Unit</p>
            <span className="text-[11px] text-slate-400 mt-0.5 block">Semua unit aktif beroperasi</span>
          </div>
        </div>

      </div>

      {/* ACTION REQUIRED: Pending Bookings Quick Queue */}
      {pendingBookings.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Ada {pendingBookings.length} Pesanan Menunggu Konfirmasi Anda!</span>
            </div>
            <Link
              href="/admin/bookings?status=pending"
              className="text-xs font-bold text-amber-800 hover:text-amber-950 underline"
            >
              Lihat di Tabel Manajemen →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white p-4 rounded-xl border border-amber-200/80 shadow-2xs space-y-2 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-500">
                    <span>#{b.id}</span>
                    <span className="text-amber-700 bg-amber-100 px-2 py-0.5 rounded font-sans font-semibold">
                      {b.paymentType.toUpperCase()} ({formatRupiah(b.paidAmount)})
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 mt-1">{b.fieldName}</h4>
                  <p className="text-xs text-slate-600">
                    Pemesan: <strong>{b.customerName}</strong> {b.teamName ? `(${b.teamName})` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {b.date} • {b.timeSlots.join(', ')}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <Link
                    href={`/admin/bookings?id=${b.id}`}
                    className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Detail
                  </Link>
                  <button
                    type="button"
                    disabled={actionLoading === b.id}
                    onClick={() => handleQuickApprove(b.id)}
                    className="px-3 py-1.5 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {actionLoading === b.id ? 'Memproses...' : 'Setujui (Approve)'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Jadwal Hari ini & Ringkasan Booking Terakhir */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Jadwal Hari Ini per Lapangan (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Jadwal Pertandingan Hari Ini</h3>
              <p className="text-xs text-slate-500">Slot terisi untuk tanggal {todayStr}</p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {todayBookings.length} Sesi Terjadwal
            </span>
          </div>

          {todayBookings.length === 0 ? (
            <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl space-y-1">
              <CalendarCheck className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-600">Belum ada booking untuk hari ini</p>
              <p className="text-[11px] text-slate-400">Semua slot lapangan hari ini masih terbuka untuk disewa.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{b.fieldName}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        b.bookingStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {b.bookingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Tim: <strong>{b.teamName || b.customerName}</strong> ({b.customerPhone})
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      Slot: {b.timeSlots.join(', ')}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-slate-900 block">{formatRupiah(b.totalPrice)}</span>
                    <span className="text-[10px] text-slate-500 capitalize">{b.paymentType}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status Lapangan / Ringkasan Unit (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900">Katalog Lapangan</h3>
              <p className="text-xs text-slate-500">Tarif dan status operasional</p>
            </div>
            <Link
              href="/admin/fields"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
            >
              Kelola →
            </Link>
          </div>

          <div className="space-y-3">
            {fields.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={f.image}
                    alt={f.name}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 leading-tight">{f.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{f.type}</p>
                    <p className="text-[10px] text-emerald-700 font-semibold">{formatRupiah(f.pricePerHour)} / jam</p>
                  </div>
                </div>

                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  Aktif
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
