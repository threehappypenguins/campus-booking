import { createClient } from '@supabase/supabase-js';
import { getScheduledClassesForDate, timeOverlaps } from '@/lib/availability';

type AvailabilityResponse = {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    canBookSpace: boolean;
    canBookPrivate: boolean;
    workstations: number;
    availableSpaces: number;
    hasAnyBookings: boolean;
    hasClassConflict?: boolean;
    classConflictMessage?: string;
  };
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function getPublicAvailabilityResponse(params: {
  roomId?: string | null;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}): Promise<{ status: number; body: AvailabilityResponse }> {
  const { roomId, date, startTime, endTime } = params;

  if (!roomId || !date || !startTime || !endTime) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'Missing required parameters: roomId, date, startTime, endTime',
      },
    };
  }

  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('workstations, room_number')
    .eq('id', roomId)
    .single();

  if (roomError || !room) {
    return {
      status: 404,
      body: {
        success: false,
        message: 'Room not found',
      },
    };
  }

  const capacity = room.workstations || 0;
  const roomNumber = room.room_number;

  const startDateTime = new Date(`${date}T${startTime}:00`);
  const endDateTime = new Date(`${date}T${endTime}:00`);
  const startISO = startDateTime.toISOString();
  const endISO = endDateTime.toISOString();

  const { data: allBookings, error: bookingsError } = await supabase
    .from('bookings')
    .select('booking_type, start_time, end_time')
    .eq('room_id', roomId)
    .eq('status', 'active')
    .lt('start_time', endISO)
    .gt('end_time', startISO);

  if (bookingsError) {
    return {
      status: 500,
      body: {
        success: false,
        message: 'Failed to query bookings',
        error: bookingsError.message,
      },
    };
  }

  const bookings = allBookings || [];
  const hasAnyBookings = bookings.length > 0;

  const scheduledClasses = getScheduledClassesForDate(roomNumber, date);
  const hasClassConflict = scheduledClasses.some((classSlot) => {
    return timeOverlaps(startTime, endTime, classSlot.start, classSlot.end);
  });

  const has830Class = scheduledClasses.some((classSlot) => classSlot.start === '08:30');
  const hasMorningBlackout = has830Class && timeOverlaps(startTime, endTime, '08:00', '08:30');

  if (hasClassConflict || hasMorningBlackout) {
    return {
      status: 200,
      body: {
        success: true,
        data: {
          canBookSpace: false,
          canBookPrivate: false,
          workstations: capacity,
          availableSpaces: 0,
          hasAnyBookings: false,
          hasClassConflict: true,
          classConflictMessage: hasClassConflict
            ? 'Class in session during this time'
            : 'Morning blackout (08:00-08:30 for 08:30 class)',
        },
      },
    };
  }

  const blocks: { start: Date; end: Date }[] = [];
  let current = new Date(startDateTime);
  while (current < endDateTime) {
    const blockEnd = new Date(current.getTime() + 30 * 60 * 1000);
    const actualEnd = blockEnd > endDateTime ? endDateTime : blockEnd;
    blocks.push({
      start: new Date(current),
      end: new Date(actualEnd),
    });
    current = blockEnd;
  }

  const hasEntireRoomBooking = bookings.some((b) => b.booking_type === 'entire_room');
  if (hasEntireRoomBooking) {
    return {
      status: 200,
      body: {
        success: true,
        data: {
          canBookSpace: false,
          canBookPrivate: false,
          workstations: capacity,
          availableSpaces: 0,
          hasAnyBookings: true,
        },
      },
    };
  }

  let minAvailableSpaces = capacity;
  let canBookSpace = capacity > 0;
  let canBookPrivate = true;

  for (const block of blocks) {
    const blockStartTime = `${String(block.start.getHours()).padStart(2, '0')}:${String(
      block.start.getMinutes()
    ).padStart(2, '0')}`;
    const blockEndTime = `${String(block.end.getHours()).padStart(2, '0')}:${String(
      block.end.getMinutes()
    ).padStart(2, '0')}`;

    const hasClassInBlock = scheduledClasses.some((classSlot) => {
      return timeOverlaps(blockStartTime, blockEndTime, classSlot.start, classSlot.end);
    });

    const hasMorningBlackoutInBlock =
      has830Class && timeOverlaps(blockStartTime, blockEndTime, '08:00', '08:30');

    if (hasClassInBlock || hasMorningBlackoutInBlock) {
      minAvailableSpaces = 0;
      canBookSpace = false;
      canBookPrivate = false;
    }

    const overlappingBookings = bookings.filter((booking) => {
      const bookingStart = new Date(booking.start_time);
      const bookingEnd = new Date(booking.end_time);
      return bookingStart < block.end && bookingEnd > block.start;
    });

    if (overlappingBookings.length > 0) {
      if (capacity > 0) {
        const bookedWorkstations = overlappingBookings.filter(
          (b) => b.booking_type === 'workstation'
        ).length;

        const availableSpaces = capacity - bookedWorkstations;
        minAvailableSpaces = Math.min(minAvailableSpaces, availableSpaces);

        if (availableSpaces === 0) {
          canBookSpace = false;
        }

        if (bookedWorkstations > 0) {
          canBookPrivate = false;
        }
      } else {
        canBookSpace = false;
        if (overlappingBookings.length > 0) {
          canBookPrivate = false;
        }
      }
    }
  }

  const hasAnyClasses =
    scheduledClasses.length > 0 &&
    scheduledClasses.some((classSlot) => {
      return timeOverlaps(startTime, endTime, classSlot.start, classSlot.end);
    });

  const hasClassConflictInBlocks = hasClassConflict || hasMorningBlackout;

  const finalCanBookSpace = capacity > 0 ? canBookSpace && minAvailableSpaces > 0 : false;
  const finalCanBookPrivate =
    canBookPrivate && !hasAnyBookings && !hasAnyClasses && !hasMorningBlackout;

  return {
    status: 200,
    body: {
      success: true,
      data: {
        canBookSpace: finalCanBookSpace,
        canBookPrivate: finalCanBookPrivate,
        workstations: capacity,
        availableSpaces: capacity > 0 ? minAvailableSpaces : 0,
        hasAnyBookings,
        hasClassConflict: hasClassConflictInBlocks,
        classConflictMessage: hasClassConflictInBlocks
          ? hasAnyClasses
            ? 'Class in session during this time'
            : 'Morning blackout (08:00-08:30 for 08:30 class)'
          : undefined,
      },
    },
  };
}
