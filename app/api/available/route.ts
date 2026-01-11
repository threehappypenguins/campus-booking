import { NextRequest, NextResponse } from 'next/server';
import { CLASSROOMS, TimeSlot } from '@/lib/types';
import { calculateAvailableSlots } from '@/lib/availability';

interface AvailableClassroom {
  room: string;
  availableSlots: TimeSlot[];
}

// Helper to extract wing from room ID (e.g., "D313" -> "D-Wing")
function getWingFromRoom(roomId: string): string {
  const firstChar = roomId.charAt(0).toUpperCase();
  return `${firstChar}-Wing`;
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

  const availableClassrooms: AvailableClassroom[] = [];

  // Filter classrooms by wing
  const classroomsInWing = CLASSROOMS.filter(classroom => {
    const classroomWing = getWingFromRoom(classroom.id);
    return classroomWing === wing;
  });

  // Check each classroom in the selected wing
  for (const classroom of classroomsInWing) {
    const availableSlots = await calculateAvailableSlots(
      classroom.id,
      date,
      startTime || undefined,
      endTime || undefined
    );

    // Only include classrooms with available slots
    if (availableSlots.length > 0) {
      availableClassrooms.push({
        room: classroom.id,
        availableSlots,
      });
    }
  }

  // Sort by room ID
  availableClassrooms.sort((a, b) => a.room.localeCompare(b.room));

  return NextResponse.json({
    success: true,
    data: availableClassrooms,
    count: availableClassrooms.length,
  });
}
