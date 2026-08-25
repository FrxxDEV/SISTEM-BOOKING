import { NextRequest, NextResponse } from 'next/server';
import { getFieldById, updateField, deleteField } from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const field = await getFieldById(id);

    if (!field) {
      return NextResponse.json(
        { success: false, message: 'Lapangan tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: field });
  } catch (error) {
    console.error('Error getting field by id:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan saat memuat lapangan.' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const updated = await updateField(id, body);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Lapangan tidak ditemukan untuk diupdate.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Data lapangan berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating field:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui lapangan.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteField(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Lapangan tidak ditemukan atau gagal dihapus.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Lapangan berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error deleting field:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus lapangan.' },
      { status: 500 }
    );
  }
}
