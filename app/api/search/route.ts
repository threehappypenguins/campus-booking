import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { TimeSlot } from '@/lib/types';
import { calculateAvailableSlots } from '@/lib/availability';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface SearchResult {
  id: string;
  room_number: string;
  floor: number;
  wing: string;
  building: string;
  campus: string;
  capacity: number | null;
  seats_available: number | null;
  room_type: string;
  is_private: boolean;
  equipment: string[];
  available_until: string;
  availableSlots: TimeSlot[];
  isAccessible: boolean;
  hasProjector: boolean;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const date = searchParams.get('date'); // YYYY-MM-DD
  const startTime = searchParams.get('startTime'); // HH:mm (optional)
  const endTime = searchParams.get('endTime'); // HH:mm (optional)
  const wing = searchParams.get('wing'); // e.g., "D-Wing"
  const floor = searchParams.get('floor'); // e.g., "1", "2", "3" (optional)
  const roomType = searchParams.get('roomType'); // comma-separated: "Classroom,Project Room"
  const isPrivate = searchParams.get('isPrivate'); // "true" or "false"
  const hasProjector = searchParams.get('hasProjector'); // "true" or "false"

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
  if (startTime && endTime && startTime > endTime) {
    return NextResponse.json(
      {
        success: false,
        message: 'startTime must be before endTime',
      },
      { status: 400 }
    );
  }

  // If startTime equals endTime, treat as a point-in-time search (30 min duration)
  let adjustedEndTime = endTime;
  if (startTime && endTime && startTime === endTime) {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + 30;
    const newHours = Math.floor(totalMinutes / 60);
    const newMinutes = totalMinutes % 60;
    adjustedEndTime = `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
  }

  try {
    // Build the query
    let query = supabase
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
      .eq('wings.name', wing);

    // Add floor filter if provided
    if (floor) {
      query = query.eq('wings.floor', parseInt(floor));
    }

    // Add projector filter if provided
    if (hasProjector === 'true') {
      query = query.eq('has_projector', true);
    }

    const { data: rooms, error } = await query.order('room_number', { ascending: true });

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

    const searchResults: SearchResult[] = [];

    // Map category to room_type for frontend compatibility
    const categoryToRoomType: Record<string, string> = {
      'classroom': 'Classroom',
      'lab': 'Lab',
      'study_space': 'Project Room',
    };

    // Parse roomType filter
    const roomTypeFilter = roomType ? roomType.split(',').map(t => t.trim()) : [];

    // Check each room for availability
    for (const room of rooms || []) {
      const mappedRoomType = categoryToRoomType[room.category] || room.category;
      
      // Apply room type filter
      if (roomTypeFilter.length > 0 && !roomTypeFilter.includes(mappedRoomType)) {
        continue;
      }

      // Apply private filter (study_space = private)
      if (isPrivate === 'true' && room.category !== 'study_space') {
        continue;
      }

      const availableSlots = await calculateAvailableSlots(
        room.room_number,
        date,
        startTime || undefined,
        adjustedEndTime || undefined
      );

      // Only include rooms with available slots
      if (availableSlots.length > 0) {
        // Calculate available_until (end of last slot)
        const lastSlot = availableSlots[availableSlots.length - 1];
        const availableUntilDate = new Date(`${date}T${lastSlot.end}:00`);

        // Build equipment array
        const equipment: string[] = [];
        if (room.capacity) equipment.push('Workstations');
        if (room.has_projector) equipment.push('Projector');
        if (room.is_accessible) equipment.push('Accessible');

        searchResults.push({
          id: room.id,
          room_number: room.room_number,
          floor: (room.wings as any).floor,
          wing: wing,
          building: 'IT Campus - Main Building',
          campus: 'IT Campus',
          capacity: room.capacity,
          seats_available: room.capacity, // Assuming all seats are available if slot is available
          room_type: mappedRoomType,
          is_private: room.category === 'study_space',
          equipment,
          available_until: availableUntilDate.toISOString(),
          availableSlots,
          isAccessible: room.is_accessible,
          hasProjector: room.has_projector,
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        rooms: searchResults,
        total: searchResults.length,
      },
    });
  } catch (error) {
    console.error('Error searching rooms:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to search rooms',
      },
      { status: 500 }
    );
  }
}