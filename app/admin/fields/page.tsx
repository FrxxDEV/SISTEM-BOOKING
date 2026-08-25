'use client';

import React, { useState, useEffect } from 'react';
import { Field } from '@/types';
import { 
  Layers, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Star, 
  Clock, 
  DollarSign, 
  Image as ImageIcon,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export default function AdminFieldsPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    type: 'Rumput Sintetis Monofilament',
    dimensions: '26 x 16 Meter (Standar Nasional)',
    pricePerHour: 180000,
    peakPricePerHour: 220000,
    description: '',
    amenities: 'Bola & Rompi Gratis, Papan Skor Digital, Shower Air Panas, Loker Kunci',
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
    openingHour: '07:00',
    closingHour: '24:00',
    isActive: true,
  });

  const loadFields = async (showLoadingState = true) => {
    try {
      if (showLoadingState) setLoading(true);
      const res = await fetch('/api/fields');
      const data = await res.json();
      if (data.success) {
        setFields(data.data || []);
      }
    } catch (err) {
      console.error('Error loading fields:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        const res = await fetch('/api/fields');
        const data = await res.json();
        if (data.success && isMounted) {
          setFields(data.data || []);
        }
      } catch (err) {
        console.error('Error loading fields:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleOpenAddModal = () => {
    setEditingField(null);
    setFormData({
      name: '',
      type: 'Rumput Sintetis Monofilament',
      dimensions: '26 x 16 Meter (Standar Nasional)',
      pricePerHour: 180000,
      peakPricePerHour: 220000,
      description: 'Lapangan futsal kualitas pro dengan standar pencahayaan LED optimal dan fasilitas lengkap.',
      amenities: 'Bola & Rompi Gratis, Papan Skor Digital, Shower Air Panas, Loker Kunci',
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
      openingHour: '07:00',
      closingHour: '24:00',
      isActive: true,
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (field: Field) => {
    setEditingField(field);
    setFormData({
      name: field.name,
      type: field.type,
      dimensions: field.dimensions,
      pricePerHour: field.pricePerHour,
      peakPricePerHour: field.peakPricePerHour || field.pricePerHour,
      description: field.description,
      amenities: field.amenities.join(', '),
      image: field.image,
      openingHour: field.openingHour,
      closingHour: field.closingHour,
      isActive: field.isActive,
    });
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      ...formData,
      pricePerHour: Number(formData.pricePerHour),
      peakPricePerHour: Number(formData.peakPricePerHour),
      amenities: formData.amenities.split(',').map((s) => s.trim()).filter(Boolean),
    };

    try {
      if (editingField) {
        // Edit existing
        const res = await fetch(`/api/fields/${editingField.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          setShowModal(false);
          await loadFields();
        }
      } else {
        // Create new
        const res = await fetch('/api/fields', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.success) {
          setShowModal(false);
          await loadFields();
        }
      }
    } catch (err) {
      console.error('Error saving field:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus lapangan "${name}" dari database?`)) return;

    try {
      const res = await fetch(`/api/fields/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await loadFields();
      }
    } catch (err) {
      console.error('Error deleting field:', err);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Kelola Data Lapangan Futsal</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tambah lapangan baru, sesuaikan tarif per jam/peak hour, dan ubah fasilitas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadFields(true)}
            className="p-2 rounded-xl text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-2xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Lapangan Baru</span>
          </button>
        </div>
      </div>

      {/* Fields Grid List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 h-64 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {fields.map((field) => (
            <div
              key={field.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between"
            >
              {/* Field Image */}
              <div className="relative h-48 w-full bg-slate-900">
                <img
                  src={field.image}
                  alt={field.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 bg-white/95 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                  {field.type}
                </div>
                <div className="absolute bottom-3 right-3 bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  ID: #{field.id}
                </div>
              </div>

              {/* Details */}
              <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-slate-900">{field.name}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{field.description}</p>
                  
                  <div className="pt-1 text-xs text-slate-600 space-y-1">
                    <p>• Dimensi: <strong>{field.dimensions}</strong></p>
                    <p>• Jam Buka: <strong>{field.openingHour} - {field.closingHour}</strong></p>
                    <p className="text-emerald-700 font-semibold">
                      • Tarif: <strong>{formatRupiah(field.pricePerHour)}</strong> (Peak: {formatRupiah(field.peakPricePerHour || field.pricePerHour)})
                    </p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    Status: Aktif
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(field)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3 text-slate-600" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(field.id, field.name)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-base text-slate-900">
                {editingField ? 'Edit Data Lapangan' : 'Tambah Lapangan Futsal Baru'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Nama Lapangan *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Misal: Lapangan 4 - Vinyl Pro"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Jenis Lantai / Rumput *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    placeholder="Rumput Sintetis / Interlocking"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Dimensi Lapangan
                  </label>
                  <input
                    type="text"
                    value={formData.dimensions}
                    onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                    placeholder="26 x 16 Meter"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Tarif Reguler / Jam (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.pricePerHour}
                    onChange={(e) => setFormData({ ...formData, pricePerHour: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Tarif Malam / Peak Hour (Rp)
                  </label>
                  <input
                    type="number"
                    value={formData.peakPricePerHour}
                    onChange={(e) => setFormData({ ...formData, peakPricePerHour: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Jam Buka (Operasional)
                  </label>
                  <input
                    type="text"
                    value={formData.openingHour}
                    onChange={(e) => setFormData({ ...formData, openingHour: e.target.value })}
                    placeholder="07:00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Jam Tutup
                  </label>
                  <input
                    type="text"
                    value={formData.closingHour}
                    onChange={(e) => setFormData({ ...formData, closingHour: e.target.value })}
                    placeholder="24:00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  URL Foto Lapangan
                </label>
                <input
                  type="text"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Fasilitas (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formData.amenities}
                  onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                  placeholder="Bola Gratis, Rompi, Papan Skor, Loker"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Deskripsi Lapangan
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : editingField ? 'Perbarui Lapangan' : 'Simpan Lapangan'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
