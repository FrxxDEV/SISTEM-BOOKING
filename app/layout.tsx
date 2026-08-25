import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import AdminShortcutListener from '@/components/AdminShortcutListener';

export const metadata: Metadata = {
  title: 'Arena Futsal Hub | Sistem Booking Lapangan Futsal Online',
  description: 'Platform booking lapangan futsal modern, cepat, dan terpercaya dengan pengecekan ketersediaan slot real-time dan tiket digital.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="h-full bg-slate-50">
      <body className="min-h-full font-sans antialiased text-slate-900 bg-slate-50" suppressHydrationWarning>
        <AuthProvider>
          <AdminShortcutListener />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}

