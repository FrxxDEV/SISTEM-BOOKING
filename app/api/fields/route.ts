import { NextRequest, NextResponse } from 'next/server';
import { getFields, createField } from '@/lib/db';

export async function GET() {
  try {
    const fields = await getFields();
    return NextResponse.json({ success: true, data: fields });
  } catch (error) {
    console.error('Error fetching fields:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data lapangan.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, dimensions, pricePerHour, peakPricePerHour, description, amenities, image, gallery, openingHour, closingHour } = body;

    if (!name || !pricePerHour) {
      return NextResponse.json(
        { success: false, message: 'Nama lapangan dan harga per jam wajib diisi.' },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    const newField = await createField({
      name,
      slug,
      type: type || 'Rumput Sintetis',
      dimensions: dimensions || '25 x 15 Meter',
      pricePerHour: Number(pricePerHour),
      peakPricePerHour: peakPricePerHour ? Number(peakPricePerHour) : Number(pricePerHour),
      description: description || 'Lapangan futsal modern dengan fasilitas lengkap.',
      amenities: amenities || ['Bola Gratis', 'Rompi', 'Loker', 'Shower'],
      image: image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
      gallery: gallery && gallery.length > 0 ? gallery : [image || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80'],
      openingHour: openingHour || '07:00',
      closingHour: closingHour || '24:00',
      isActive: true,
      rating: 5.0,
      totalReviews: 1,
    });

    return NextResponse.json({
      success: true,
      message: 'Lapangan baru berhasil ditambahkan.',
      data: newField,
    });
  } catch (error) {
    console.error('Error creating field:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan lapangan.' },
      { status: 500 }
    );
  }
}
