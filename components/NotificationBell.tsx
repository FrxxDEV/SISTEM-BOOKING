'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Ban, 
  Info,
  Calendar,
  Ticket,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { AppNotification, NotificationType } from '@/types';
import { useAuth } from '@/context/AuthContext';

interface NotificationBellProps {
  variant?: 'customer' | 'admin';
  onSelectBooking?: (bookingId: string) => void;
}

export default function NotificationBell({ variant = 'customer', onSelectBooking }: NotificationBellProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const userId = user?.id;

  useEffect(() => {
    let active = true;

    const loadData = async (silent = true) => {
      try {
        if (!silent) setLoading(true);
        const roleParam = variant === 'admin' ? 'admin' : 'customer';
        const userParam = userId ? `&userId=${userId}` : '';
        const res = await fetch(`/api/notifications?role=${roleParam}${userParam}`);
        const data = await res.json();
        if (active && data.success) {
          setNotifications(data.data || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (err) {
        console.error('Error fetching notifications:', err);
      } finally {
        if (active && !silent) setLoading(false);
      }
    };

    loadData(false);

    // Polling every 8 seconds for real-time updates
    const interval = setInterval(() => {
      loadData(true);
    }, 8000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [userId, variant]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await fetch(`/api/notifications/${id}`, { method: 'PATCH' });
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);

      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markAll: true,
          userId: user?.id,
          role: variant === 'admin' ? 'admin' : 'customer',
        }),
      });
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const target = notifications.find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const handleItemClick = (notification: AppNotification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
    setIsOpen(false);

    if (onSelectBooking && notification.bookingId) {
      onSelectBooking(notification.bookingId);
      return;
    }

    if (variant === 'admin') {
      router.push('/admin/bookings');
    } else {
      router.push('/dashboard');
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'booking_approved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'booking_rejected':
        return <XCircle className="w-4 h-4 text-rose-500 shrink-0" />;
      case 'booking_created':
        return <Calendar className="w-4 h-4 text-blue-500 shrink-0" />;
      case 'booking_cancelled':
        return <Ban className="w-4 h-4 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-slate-500 shrink-0" />;
    }
  };

  const getRelativeTime = (isoString: string) => {
    try {
      const now = new Date();
      const past = new Date(isoString);
      const diffSec = Math.floor((now.getTime() - past.getTime()) / 1000);

      if (diffSec < 60) return 'Baru saja';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin} mnt lalu`;
      const diffHour = Math.floor(diffMin / 60);
      if (diffHour < 24) return `${diffHour} jam lalu`;
      const diffDay = Math.floor(diffHour / 24);
      if (diffDay < 7) return `${diffDay} hari lalu`;
      return past.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.isRead;
    return true;
  });

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        id={`notification-bell-${variant}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Buka Notifikasi"
        className={`relative p-2 rounded-xl transition-all flex items-center justify-center ${
          variant === 'admin'
            ? 'text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/60'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 bg-white'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white font-black text-[10px] rounded-full flex items-center justify-center border-2 border-white shadow-xs animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl border z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
            variant === 'admin'
              ? 'bg-slate-900 border-slate-800 text-slate-200'
              : 'bg-white border-slate-200/90 text-slate-800'
          }`}
        >
          {/* Header */}
          <div
            className={`p-3.5 px-4 flex items-center justify-between border-b ${
              variant === 'admin' ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50/70'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/15 text-red-500">
                  {unreadCount} baru
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai semua dibaca
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="p-2 px-3 flex gap-1 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'all'
                  ? variant === 'admin'
                    ? 'bg-slate-800 text-white'
                    : 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unread')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'unread'
                  ? variant === 'admin'
                    ? 'bg-slate-800 text-white'
                    : 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Belum Dibaca ({unreadCount})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div
                  className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center ${
                    variant === 'admin' ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  {activeTab === 'unread' ? 'Tidak ada notifikasi yang belum dibaca' : 'Belum ada notifikasi'}
                </p>
                <p className="text-[10px] text-slate-400">
                  Pemberitahuan status booking dan info sistem akan muncul di sini.
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`p-3.5 px-4 transition-colors cursor-pointer flex items-start gap-3 group relative ${
                    !item.isRead
                      ? variant === 'admin'
                        ? 'bg-slate-800/40 hover:bg-slate-800/80'
                        : 'bg-emerald-50/40 hover:bg-emerald-50/80'
                      : variant === 'admin'
                      ? 'hover:bg-slate-800/40'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="pt-0.5">{getNotificationIcon(item.type)}</div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                        {getRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>

                    {item.bookingId && (
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 pt-0.5">
                        <Ticket className="w-3 h-3" />
                        <span>Pesanan #{item.bookingId}</span>
                        <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    )}
                  </div>

                  {/* Actions (Delete or Read dot) */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0 pl-1">
                    {!item.isRead && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-2xs" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(item.id, e)}
                      title="Hapus Notifikasi"
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 rounded transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer note */}
          <div
            className={`p-2.5 px-4 text-center text-[10px] border-t font-medium ${
              variant === 'admin' ? 'border-slate-800 bg-slate-950/60 text-slate-400' : 'border-slate-100 bg-slate-50 text-slate-500'
            }`}
          >
            Notifikasi otomatis tersinkronisasi secara berkala
          </div>
        </div>
      )}
    </div>
  );
}
