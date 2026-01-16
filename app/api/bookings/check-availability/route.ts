import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';
import { getScheduledClassesForDate, timeOverlaps, addMinutes } from '@/lib/availability';

export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { success: false, message: error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const roomId = searchParams.get('roomId');
    const date = searchParams.get('date'); // YYYY-MM-DD
    const startTime = searchParams.get('startTime'); // HH:mm
    const endTime = searchParams.get('endTime'); // HH:mm

    if (!roomId || !date || !startTime || !endTime) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required parameters: roomId, date, startTime, endTime',
        },
        { status: 400 }
      );
    }

    // Get room capacity and room number
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('workstations, room_number')
      .eq('id', roomId)
      .single();

    if (roomError || !room) {
      return NextResponse.json(
        {
          success: false,
          message: 'Room not found',
        },
        { status: 404 }
      );
    }

    const capacity = room.workstations || 0;
    const roomNumber = room.room_number;
    // Note: For rooms with 0 capacity (project rooms), we still need to check availability
    // They can be booked as private (entire_room) if there are no bookings or classes

    // Convert date and time to full timestamps (ISO format for database)
    const startDateTime = new Date(`${date}T${startTime}:00`);
    const endDateTime = new Date(`${date}T${endTime}:00`);
    const startISO = startDateTime.toISOString();
    const endISO = endDateTime.toISOString();

    const { data: overlappingUserBookings, error: userOverlapError } = await supabase
      .from('bookings')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .lt('start_time', endISO)
      .gt('end_time', startISO);

    if (userOverlapError) {
      console.error('Error querying user bookings:', userOverlapError);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to check user booking conflicts',
          error: userOverlapError.message,
        },
        { status: 500 }
      );
    }

    if (overlappingUserBookings && overlappingUserBookings.length > 0) {
      return NextResponse.json({
        success: true,
        data: {
          canBookSpace: false,
          canBookPrivate: false,
          workstations: capacity,
          availableSpaces: 0,
          hasAnyBookings: false,
          hasUserConflict: true,
          userConflictMessage: 'You already have a booking during this time.',
        },
      });
    }

    // Query all bookings that might overlap with our time range
    // We query bookings where: start_time < endDateTime AND end_time > startDateTime
    const { data: allBookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('booking_type, start_time, end_time')
      .eq('room_id', roomId)
      .eq('status', 'active')
      .lt('start_time', endISO)
      .gt('end_time', startISO);

    if (bookingsError) {
      console.error('Error querying bookings:', bookingsError);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to query bookings',
          error: bookingsError.message,
        },
        { status: 500 }
      );
    }

    const bookings = allBookings || [];
    const hasAnyBookings = bookings.length > 0;

    // Check for scheduled classes that overlap with the requested time
    const scheduledClasses = getScheduledClassesForDate(roomNumber, date);
    
    // Check if any scheduled class overlaps with the requested time range
    const hasClassConflict = scheduledClasses.some(classSlot => {
      return timeOverlaps(startTime, endTime, classSlot.start, classSlot.end);
    });

    // Also check for pre-class blocking (30 minutes before each class)
    const hasPreClassConflict = scheduledClasses.some(classSlot => {
      const preClassStart = addMinutes(classSlot.start, -30);
      const preClassEnd = classSlot.start;
      return timeOverlaps(startTime, endTime, preClassStart, preClassEnd);
    });

    // If there's a class or pre-class period conflict, room is unavailable
    if (hasClassConflict || hasPreClassConflict) {
      const conflictType = hasClassConflict ? 'class' : 'pre-class';
      return NextResponse.json({
        success: true,
        data: {
          canBookSpace: false,
          canBookPrivate: false,
          workstations: capacity,
          availableSpaces: 0,
          hasAnyBookings: false, // Classes are not "bookings" in the database sense
          hasClassConflict: true,
          classConflictMessage: hasClassConflict 
            ? 'Class in session during this time' 
            : 'Pre-class period (30 minutes before class)',
        },
      });
    }

    // Generate half-hour blocks to check availability at each point
    const blocks: { start: Date; end: Date }[] = [];
    let current = new Date(startDateTime);
    
    while (current < endDateTime) {
      const blockEnd = new Date(current.getTime() + 30 * 60 * 1000); // Add 30 minutes
      const actualEnd = blockEnd > endDateTime ? endDateTime : blockEnd;
      
      blocks.push({
        start: new Date(current),
        end: new Date(actualEnd),
      });
      
      current = blockEnd;
    }

    // Check if there's an entire_room booking during any part of our time range
    const hasEntireRoomBooking = bookings.some(
      (b) => b.booking_type === 'entire_room'
    );

    if (hasEntireRoomBooking) {
      // Entire room is booked, no spaces available
      return NextResponse.json({
        success: true,
        data: {
          canBookSpace: false,
          canBookPrivate: false,
          workstations: capacity,
          availableSpaces: 0,
          hasAnyBookings: true,
        },
      });
    }

    // Check availability for each half-hour block
    let minAvailableSpaces = capacity;
    // For rooms with 0 capacity (project rooms), canBookSpace is always false
    // They can only be booked as private (entire_room)
    let canBookSpace = capacity > 0;
    let canBookPrivate = true;

    // For each half-hour block, calculate concurrent bookings and check for classes
    for (const block of blocks) {
      // Convert block times to HH:mm format for class checking
      const blockStartTime = `${String(block.start.getHours()).padStart(2, '0')}:${String(block.start.getMinutes()).padStart(2, '0')}`;
      const blockEndTime = `${String(block.end.getHours()).padStart(2, '0')}:${String(block.end.getMinutes()).padStart(2, '0')}`;

      // Check if any scheduled class overlaps with this block
      const hasClassInBlock = scheduledClasses.some(classSlot => {
        return timeOverlaps(blockStartTime, blockEndTime, classSlot.start, classSlot.end);
      });

      // Check for pre-class blocking (30 minutes before each class)
      const hasPreClassInBlock = scheduledClasses.some(classSlot => {
        const preClassStart = addMinutes(classSlot.start, -30);
        const preClassEnd = classSlot.start;
        return timeOverlaps(blockStartTime, blockEndTime, preClassStart, preClassEnd);
      });

      // If there's a class or pre-class period in this block, room is unavailable
      if (hasClassInBlock || hasPreClassInBlock) {
        minAvailableSpaces = 0;
        canBookSpace = false;
        canBookPrivate = false;
        // Mark that there's a class conflict (we'll set this in the final response)
        // Continue checking other blocks to see if there are mixed conflicts
      }

      // Find bookings that overlap with this block
      const overlappingBookings = bookings.filter((booking) => {
        const bookingStart = new Date(booking.start_time);
        const bookingEnd = new Date(booking.end_time);
        // Check if booking overlaps with block: booking starts before block ends AND booking ends after block starts
        return bookingStart < block.end && bookingEnd > block.start;
      });

      if (overlappingBookings.length > 0) {
        // For rooms with capacity > 0, calculate available spaces
        if (capacity > 0) {
          // Calculate booked workstations for this block
          // Each workstation booking counts as 1 workstation
          const bookedWorkstations = overlappingBookings
            .filter((b) => b.booking_type === 'workstation')
            .length;

          const availableSpaces = capacity - bookedWorkstations;
          minAvailableSpaces = Math.min(minAvailableSpaces, availableSpaces);

          // If this block has no available spaces, can't book a space
          if (availableSpaces === 0) {
            canBookSpace = false;
          }

          // If there are ANY workstation bookings in this block, can't book as private
          if (bookedWorkstations > 0) {
            canBookPrivate = false;
          }
        } else {
          // For rooms with 0 capacity (project rooms), can't book workstations
          canBookSpace = false;
          // If there are ANY bookings (entire_room or workstation), can't book as private
          if (overlappingBookings.length > 0) {
            canBookPrivate = false;
          }
        }
      }
    }

    // For private booking: can't book private if there are any bookings OR any classes
    const hasAnyClasses = scheduledClasses.length > 0 && scheduledClasses.some(classSlot => {
      return timeOverlaps(startTime, endTime, classSlot.start, classSlot.end);
    });
    
    // Also check pre-class periods for private booking
    const hasPreClassPeriod = scheduledClasses.some(classSlot => {
      const preClassStart = addMinutes(classSlot.start, -30);
      const preClassEnd = classSlot.start;
      return timeOverlaps(startTime, endTime, preClassStart, preClassEnd);
    });

    // Determine if there's a class conflict in any block
    const hasClassConflictInBlocks = scheduledClasses.some(classSlot => {
      // Check if class overlaps with the overall time range
      if (timeOverlaps(startTime, endTime, classSlot.start, classSlot.end)) {
        return true;
      }
      // Check pre-class period
      const preClassStart = addMinutes(classSlot.start, -30);
      const preClassEnd = classSlot.start;
      return timeOverlaps(startTime, endTime, preClassStart, preClassEnd);
    });

    // For rooms with 0 capacity (project rooms), canBookSpace is always false
    // They can only be booked as private (entire_room)
    const finalCanBookSpace = capacity > 0 ? (canBookSpace && minAvailableSpaces > 0) : false;
    const finalCanBookPrivate = canBookPrivate && !hasAnyBookings && !hasAnyClasses && !hasPreClassPeriod;
    
    return NextResponse.json({
      success: true,
      data: {
        canBookSpace: finalCanBookSpace,
        canBookPrivate: finalCanBookPrivate,
        workstations: capacity,
        availableSpaces: capacity > 0 ? minAvailableSpaces : 0,
        hasAnyBookings, // This refers only to database bookings, not classes
        hasClassConflict: hasClassConflictInBlocks,
        classConflictMessage: hasClassConflictInBlocks 
          ? (hasAnyClasses ? 'Class in session during this time' : 'Pre-class period (30 minutes before class)')
          : undefined,
      },
    });
  } catch (error) {
    console.error('Error checking availability:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to check availability',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
