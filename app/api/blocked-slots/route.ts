import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';
import { getBlockedSlotsSeparated } from '@/lib/availability';

export async function GET(request: NextRequest) {
  const { user, error } = await getAuthenticatedClient(request);
  if (!user) {
    return NextResponse.json(
      { success: false, message: error || 'Unauthorized' },
      { status: 401 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const room = searchParams.get('room');
  const date = searchParams.get('date'); // YYYY-MM-DD

  if (!date) {
    return NextResponse.json({
      success: false,
      message: 'Please provide a date',
    }, { status: 400 });
  }

  if (!room) {
    return NextResponse.json({
      success: false,
      message: 'Please provide a room',
    }, { status: 400 });
  }

  try {
    const { classes, bookings } = await getBlockedSlotsSeparated(room, date);
    return NextResponse.json({
      success: true,
      data: {
        classes,
        bookings,
      },
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to fetch blocked slots',
    }, { status: 500 });
  }
}
