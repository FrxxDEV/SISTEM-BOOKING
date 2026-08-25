'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Field } from '@/types';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  Star,
  Users,
  Search,
  Filter,
  Layers,
  ChevronRight
} from 'lucide-react';

export default function HomePage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  useEffect(() => {
    async function loadFields() {
      try {
        const res = await fetch('/api/fields');
        const data = await res.json();
        if (data.success) {
          setFields(data.data);
        }
      } catch (err) {
        console.error('Failed to load fields:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFields();
  }, []);

  const filteredFields = fields.filter((f) => {
    const matchType = filterType === 'all' || f.type.toLowerCase().includes(filterType.toLowerCase());
    const matchSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        f.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchSearch;
  });

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative bg-white border-b border-slate-200/90 pt-12 pb-16 overflow-hidden">
        {/* Subtle background graphic pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            
            {/* Top Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold shadow-2xs">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sistem Booking Lapangan Futsal Real-Time</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight sm:leading-tight">
              Main Futsal Lebih Nyaman, <br className="hidden sm:inline" />
              <span className="text-emerald-600">Booking Slot Instan Tanpa Antre</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Pilih tanggal, cek ketersediaan jam secara langsung, bayar fleksibel (bisa DP 50%), dan dapatkan tiket QR digital resmi.
            </p>

            {/* Quick Interactive Search / Filter Bar */}
            <div className="mt-8 bg-white rounded-2xl border border-slate-200 shadow-md p-3 sm:p-4 text-left max-w-4xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* Date Selector */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    Pilih Tanggal Main
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                  />
                </div>

                {/* Field Type Filter */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    Jenis Lantai Lapangan
                  </label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Semua Jenis Lapangan</option>
                    <option value="sintetis">Rumput Sintetis</option>
                    <option value="interlocking">Vinyl Interlocking (FIFA)</option>
                    <option value="parquet">Parquet Kayu Indoor</option>
                  </select>
                </div>

                {/* Keyword search / Action */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-emerald-600" />
                    Cari Nama Lapangan
                  </label>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Contoh: Lapangan 1..."
                    className="w-full bg-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

              </div>
            </div>

            {/* Micro perks */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs font-medium text-slate-600">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Anti Double-Booking</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Bisa Bayar DP 50%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Bola & Rompi Gratis 2 Set</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Main Pitch Catalog Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Daftar Lapangan Futsal</h2>
            <p className="text-sm text-slate-600 mt-1">
              Pilih arena futsal sesuai spesifikasi dan kenyamanan tim Anda.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Menampilkan {filteredFields.length} lapangan
            </span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-4">
                <div className="w-full h-48 bg-slate-200 rounded-xl" />
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-10 bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredFields.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300 p-8">
            <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">Tidak ada lapangan yang sesuai filter</h3>
            <p className="text-xs text-slate-500 mt-1">Coba ganti kata kunci pencarian atau ubah filter jenis lapangan.</p>
            <button
              onClick={() => {
                setFilterType('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredFields.map((field) => (
              <div
                key={field.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-emerald-300/80 transition-all duration-200 flex flex-col overflow-hidden group"
              >
                {/* Image & Badges */}
                <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                  <img
                    src={field.image}
                    alt={field.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-slate-800 shadow-xs backdrop-blur-xs">
                      {field.type}
                    </span>
                  </div>
                  <div className="absolute bottom-3 right-3">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-600/90 text-white backdrop-blur-xs flex items-center gap-1 shadow-xs">
                      <Star className="w-3.5 h-3.5 fill-white text-white" />
                      {field.rating} ({field.totalReviews})
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <span>Dimensi: {field.dimensions}</span>
                      <span className="text-emerald-700 font-semibold">Buka: {field.openingHour} - {field.closingHour}</span>
                    </div>

                    <h3 className="font-bold text-lg text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors">
                      {field.name}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {field.description}
                    </p>

                    {/* Amenities pills */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {field.amenities.slice(0, 3).map((amenity, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {amenity}
                        </span>
                      ))}
                      {field.amenities.length > 3 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-500 text-[10px] font-medium">
                          +{field.amenities.length - 3} lainnya
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pricing & CTA */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium block">Tarif Sewa:</span>
                      <p className="text-base font-extrabold text-emerald-700">
                        {formatRupiah(field.pricePerHour)} <span className="text-xs font-normal text-slate-500">/ jam</span>
                      </p>
                    </div>

                    <Link
                      href={`/fields/${field.id}?date=${selectedDate}`}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs flex items-center gap-1.5 transition-all group-hover:gap-2"
                    >
                      <span>Pilih Jam</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

      </section>

      {/* 3 Langkah Mudah Booking */}
      <section className="bg-white border-y border-slate-200/90 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Cara Praktis Booking Lapangan</h2>
            <p className="text-sm text-slate-600 mt-1">Hanya butuh 1 menit untuk mengamankan jadwal tanding tim Anda.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-xs">
                1
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">Pilih Lapangan & Tanggal</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tentukan jenis lantai lapangan (Rumput sintetis / Interlocking FIFA / Parquet) dan tanggal main yang diinginkan.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-xs">
                2
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">Pilih Slot Jam Real-Time</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pilih slot jam yang masih berstatus hijau (tersedia). Jam yang sudah di-booking orang lain otomatis terkunci.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-xs">
                3
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1.5">Bayar & Terima Tiket QR</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pilih pembayaran Full atau DP 50%. Setelah admin memverifikasi, tiket digital dengan barcode langsung aktif.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Facilities & Amenities Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-emerald-900 rounded-3xl text-white p-8 sm:p-12 relative overflow-hidden shadow-lg">
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-800 text-emerald-300 uppercase tracking-wider">
              Standar Profesional
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Fasilitas Lengkap untuk Kenyamanan Maksimal
            </h2>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Kami menyediakan arena futsal bertaraf tinggi dengan fasilitas penunjang lengkap untuk sparring persahabatan, latihan rutin, maupun turnamen formal.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Ruang Ganti & Shower Panas</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Papan Skor Digital Terkoneksi</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Loker Kunci Pribadi Tiap Pemain</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Parkir Mobil & Motor 100+ Kapasitas</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
