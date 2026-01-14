import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { TimeSlot } from '@/lib/types';
import { calculateAvailableSlots } from '@/lib/availability';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface AvailableClassroom {
  room: string;
  category: string;
  availableSlots: TimeSlot[];
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const date = searchParams.get('date'); // YYYY-MM-DD
  const startTime = searchParams.get('startTime'); // HH:mm (optional)
  const endTime = searchParams.get('endTime'); // HH:mm (optional)
  const wing = searchParams.get('wing'); // e.g., "D-Wing" (optional)

  if (!date) {
    return NextResponse.json(
      {
        success: false,
        message: 'Please provide a date',
      },
      { status: 400 }
    );
  }

  if (!wing) {
    return NextResponse.json(
      {
        success: false,
        message: 'Please provide a wing',
      },
      { status: 400 }
    );
  }

  // Validate date format
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid date format. Please use YYYY-MM-DD',
      },
      { status: 400 }
    );
  }

  // Validate time formats if provided
  const timeRegex = /^\d{2}:\d{2}$/;
  if (startTime && !timeRegex.test(startTime)) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid startTime format. Please use HH:mm',
      },
      { status: 400 }
    );
  }
  if (endTime && !timeRegex.test(endTime)) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid endTime format. Please use HH:mm',
      },
      { status: 400 }
    );
  }

  // Validate that startTime < endTime if both provided
  if (startTime && endTime && startTime >= endTime) {
    return NextResponse.json(
      {
        success: false,
        message: 'startTime must be before endTime',
      },
      { status: 400 }
    );
  }

  // If endTime is provided without startTime, that's invalid
  if (endTime && !startTime) {
    return NextResponse.json(
      {
        success: false,
        message: 'startTime is required when endTime is provided',
      },
      { status: 400 }
    );
  }

  try {
    // Fetch rooms from database for the selected wing
    const { data: rooms, error } = await supabase
      .from('rooms')
      .select(`
        id,
        room_number,
        category,
        capacity,
        is_accessible,
        has_projector,
        wings!inner (
          name,
          floor
        )
      `)
      .eq('wings.name', wing)
      .order('room_number', { ascending: true });

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch rooms from database',
        },
        { status: 500 }
      );
    }

    const availableClassrooms: AvailableClassroom[] = [];

    // Check each room for availability
    for (const room of rooms || []) {
      const availableSlots = await calculateAvailableSlots(
        room.room_number,
        date,
        startTime || undefined,
        endTime || undefined
      );

      // Only include rooms with available slots
      if (availableSlots.length > 0) {
        availableClassrooms.push({
          room: room.room_number,
          category: room.category,
          availableSlots,
        });
      }
    }

    // Sort by room number
    availableClassrooms.sort((a, b) => a.room.localeCompare(b.room));

    return NextResponse.json({
      success: true,
      data: availableClassrooms,
      count: availableClassrooms.length,
    });
  } catch (error) {
    console.error('Error fetching available classrooms:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch available classrooms',
      },
      { status: 500 }
    );
  }
}