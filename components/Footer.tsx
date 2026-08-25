'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Phone, Mail, Clock, ShieldCheck, Award } from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-slate-950 font-bold">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" fill="none" />
                  <polygon points="12,7 15,10 14,14 10,14 9,10" fill="currentColor" />
                </svg>
              </div>
              <span className="font-bold text-xl text-white tracking-tight">
                ARENA <span className="text-emerald-400">HUB</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Sistem booking lapangan futsal modern, tercepat, dan transparan. Dilengkapi fasilitas standar FIFA, rumput sintetis premium, dan sistem reservasi slot instan.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4" />
              Garansi Jadwal Terkonfirmasi 100%
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Navigasi</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-emerald-400 transition-colors">
                  Daftar Lapangan & Tarif
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-emerald-400 transition-colors">
                  Cek Riwayat & Tiket
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-emerald-400 transition-colors">
                  Login Pelanggan
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-emerald-400 transition-colors">
                  Pendaftaran Member
                </Link>
              </li>
            </ul>
          </div>

          {/* Jam Operasional */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Jam Operasional</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-200">Senin - Minggu</p>
                  <p className="text-xs text-slate-400">07:00 - 24:00 WIB</p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-200">Layanan Customer Service</p>
                  <p className="text-xs text-slate-400">24 Jam via WhatsApp</p>
                </div>
              </li>
            </ul>
          </div>

          {/* Kontak & Lokasi */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Lokasi & Kontak</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Jl. Stadion Futsal No. 88, Pusat Olahraga, Jakarta Selatan</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>+62 812-3456-7890 (CS Booking)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>halo@arenahub.id</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} Arena Futsal Hub. Seluruh hak cipta dilindungi.</p>
          <div className="flex items-center gap-6">
            <span className="text-slate-400">Database Mocking Lokal (JSON File System)</span>
            <span className="text-emerald-400 font-medium">Sistem Slot Real-time</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
