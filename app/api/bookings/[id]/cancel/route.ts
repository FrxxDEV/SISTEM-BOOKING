import { NextRequest, NextResponse } from 'next/server';
import { cancelBooking } from '@/lib/db';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const { reason, userId } = body;

    const result = await cancelBooking(id, reason, userId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.booking,
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error cancelling booking:', error);
    return NextResponse.json(
      { success: false, message: err.message || 'Gagal memproses pembatalan booking.' },
      { status: 500 }
    );
  }
}
