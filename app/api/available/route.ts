import { NextRequest, NextResponse } from 'next/server';
import { SCHEDULE_DATA } from '@/lib/scheduleData';
import { CLASSROOMS, BUILDING_HOURS, TimeSlot } from '@/lib/types';

interface AvailableClassroom {
  room: string;
  availableSlots: TimeSlot[];
}

// Helper to parse date string (YYYY-MM-DD) and get day of week (0=Sunday, 1=Monday, etc.)
// Uses explicit parsing to avoid timezone issues
function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getDay();
}

// Helper to extract wing from room ID (e.g., "D313" -> "D-Wing")
function getWingFromRoom(roomId: string): string {
  const firstChar = roomId.charAt(0).toUpperCase();
  return `${firstChar}-Wing`;
}

// Helper to add minutes to a time string (HH:MM format)
function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}

// Get all scheduled classes for a specific date and room
function getScheduledClassesForDate(room: string, date: string): TimeSlot[] {
  const dayOfWeek = getDayOfWeek(date);
  
  return SCHEDULE_DATA
    .filter(session => {
      if (session.room !== room) return false;
      if (!session.daysOfWeek.includes(dayOfWeek)) return false;
      if (date < session.startDate || date > session.endDate) return false;
      return true;
    })
    .map(session => session.timeSlot)
    .sort((a, b) => a.start.localeCompare(b.start));
}

// Calculate available time slots for a classroom on a given date
function calculateAvailableSlots(
  room: string,
  date: string,
  filterStartTime?: string,
  filterEndTime?: string
): TimeSlot[] {
  const dayOfWeek = getDayOfWeek(date);
  
  // Check if building is open on this day
  if (!BUILDING_HOURS.daysOpen.includes(dayOfWeek)) {
    return [];
  }

  const scheduledClasses = getScheduledClassesForDate(room, date);
  const availableSlots: TimeSlot[] = [];

  // Check if any class starts at 08:30 - if so, 08:00-08:30 is unavailable
  const has0830Class = scheduledClasses.some(cls => cls.start === '08:30');
  const buildingOpenTime = has0830Class ? '08:30' : BUILDING_HOURS.start;
  const buildingCloseTime = BUILDING_HOURS.end;

  // If filtering by specific time slot, check if that slot is available
  if (filterStartTime && filterEndTime) {
    // Check if the requested time slot overlaps with any scheduled class
    const conflicts = scheduledClasses.some(cls => {
      // Time overlaps if: cls.start < filterEndTime && filterStartTime < cls.end
      return cls.start < filterEndTime && filterStartTime < cls.end;
    });

    if (conflicts) {
      return [];
    }

    // Check if within building hours
    if (filterStartTime < buildingOpenTime || filterEndTime > buildingCloseTime) {
      return [];
    }

    // Check 08:30 special case
    if (has0830Class && filterStartTime < '08:30' && filterEndTime > '08:00') {
      return [];
    }

    // The slot is available
    return [{ start: filterStartTime, end: filterEndTime }];
  }

  // If filtering by start time only, calculate a 30-minute slot
  if (filterStartTime) {
    const filterEndTimeCalc = addMinutes(filterStartTime, 30);

    // Check if the requested time slot overlaps with any scheduled class
    const conflicts = scheduledClasses.some(cls => {
      return cls.start < filterEndTimeCalc && filterStartTime < cls.end;
    });

    if (conflicts) {
      return [];
    }

    // Check if within building hours
    if (filterStartTime < buildingOpenTime || filterEndTimeCalc > buildingCloseTime) {
      return [];
    }

    // Check 08:30 special case
    if (has0830Class && filterStartTime < '08:30' && filterEndTimeCalc > '08:00') {
      return [];
    }

    // The slot is available
    return [{ start: filterStartTime, end: filterEndTimeCalc }];
  }

  // No filter - return all available slots for the day
  let currentStart = buildingOpenTime;

  for (const cls of scheduledClasses) {
    // If there's a gap before this class, add it as an available slot
    if (currentStart < cls.start) {
      availableSlots.push({
        start: currentStart,
        end: cls.start,
      });
    }
    // Move currentStart to the end of this class (classes that end at 10:30 allow booking starting at 10:30)
    currentStart = cls.end;
  }

  // Add remaining time until building closes
  if (currentStart < buildingCloseTime) {
    availableSlots.push({
      start: currentStart,
      end: buildingCloseTime,
    });
  }

  // Filter out slots with zero duration
  return availableSlots.filter(slot => slot.start < slot.end);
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
    const availableSlots = calculateAvailableSlots(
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
