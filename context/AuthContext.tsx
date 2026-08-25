'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, expectedRole?: UserRole) => Promise<{ success: boolean; message: string; user?: User }>;
  register: (data: { name: string; email: string; password: string; phone: string; teamName?: string }) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  quickLogin: (role: UserRole) => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const stored = localStorage.getItem('arena_user_session');
      if (stored) {
        return JSON.parse(stored);
      }
      return null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  const login = async (email: string, password: string, expectedRole?: UserRole) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expectedRole }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('arena_user_session', JSON.stringify(data.user));
        return { success: true, message: data.message, user: data.user };
      }
      return { success: false, message: data.message || 'Login gagal.' };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, message: 'Koneksi ke server gagal. Coba lagi.' };
    }
  };

  const register = async (formData: { name: string; email: string; password: string; phone: string; teamName?: string }) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('arena_user_session', JSON.stringify(data.user));
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Registrasi gagal.' };
    } catch (err) {
      console.error('Register error:', err);
      return { success: false, message: 'Koneksi ke server gagal. Coba lagi.' };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('arena_user_session');
    // Clear cookie
    document.cookie = 'arena_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
  };

  const quickLogin = (role: UserRole) => {
    if (role === 'admin') {
      const adminUser: User = {
        id: 'usr-admin-01',
        name: 'Admin Arena Hub',
        email: 'admin@futsalhub.id',
        phone: '081234567890',
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        createdAt: '2026-01-01T00:00:00.000Z'
      };
      setUser(adminUser);
      localStorage.setItem('arena_user_session', JSON.stringify(adminUser));
    } else {
      const custUser: User = {
        id: 'usr-cust-01',
        name: 'Budi Santoso',
        email: 'budi@gmail.com',
        phone: '081298765432',
        role: 'customer',
        teamName: 'Garuda FC',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        createdAt: '2026-01-10T10:00:00.000Z'
      };
      setUser(custUser);
      localStorage.setItem('arena_user_session', JSON.stringify(custUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        quickLogin,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
