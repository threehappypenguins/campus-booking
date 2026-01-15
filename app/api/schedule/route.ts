import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';
import { SCHEDULE_DATA } from '@/lib/scheduleData';
import { getDayOfWeek } from '@/lib/availability';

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
  const startTime = searchParams.get('startTime'); // HH:mm
  const endTime = searchParams.get('endTime');     // HH:mm

  if (!date) {
    return NextResponse.json({
      success: false,
      message: 'Please provide a date',
    });
  }

  const targetDay = getDayOfWeek(date);

  let filtered = SCHEDULE_DATA;

  // Filter by room
  if (room) {
    filtered = filtered.filter(s => s.room === room);
  }

  // Filter by day of week and active date
  filtered = filtered.filter(s => 
    s.daysOfWeek.includes(targetDay) &&
    date >= s.startDate &&
    date <= s.endDate
  );

  // Filter by time slot if specified
  if (startTime && endTime) {
    filtered = filtered.filter(s => 
      !(s.timeSlot.end <= startTime || s.timeSlot.start >= endTime)
    );
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    count: filtered.length,
  });
}
