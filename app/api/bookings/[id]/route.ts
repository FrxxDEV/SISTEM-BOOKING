import { NextRequest, NextResponse } from 'next/server';
import { getBookingById, updateBookingStatus, deleteBooking } from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const booking = await getBookingById(id);

    if (!booking) {
      return NextResponse.json(
        { success: false, message: 'Data booking tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: booking });
  } catch (error) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data booking.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { status, adminNotes } = body;

    if (!status) {
      return NextResponse.json(
        { success: false, message: 'Status wajib ditentukan (approved, rejected, pending, completed).' },
        { status: 400 }
      );
    }

    const updated = await updateBookingStatus(id, status, adminNotes);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Booking tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Status pesanan #${id} berhasil diubah menjadi ${status.toUpperCase()}.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating booking status:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status booking.' },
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
    const deleted = await deleteBooking(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Booking tidak ditemukan atau gagal dibatalkan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Booking berhasil dihapus dari sistem.',
    });
  } catch (error) {
    console.error('Error deleting booking:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus booking.' },
      { status: 500 }
    );
  }
}
