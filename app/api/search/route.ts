import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';
import { TimeSlot, BUILDING_HOURS } from '@/lib/types';
import { getScheduledClassesForDate, timeOverlaps, addMinutes } from '@/lib/availability';

interface SearchResult {
  id: string;
  room_number: string;
  floor: number;
  wing: string;
  building: string;
  campus: string;
  workstations: number | null;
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
  const { supabase, user, error: authError } = await getAuthenticatedClient(request);
  if (!supabase || !user) {
    return NextResponse.json(
      { success: false, message: authError || 'Unauthorized' },
      { status: 401 }
    );
  }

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
        workstations,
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

    const { data: rooms, error: roomsError } = await query.order('room_number', { ascending: true });

    if (roomsError) {
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch rooms from database',
        },
        { status: 500 }
      );
    }

    if (!rooms || rooms.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          rooms: [],
          total: 0,
        },
      });
    }

    // Map category to room_type for frontend compatibility
    const categoryToRoomType: Record<string, string> = {
      'classroom': 'Classroom',
      'lab': 'Lab',
      'project_room': 'Project Room',
    };

    // Parse roomType filter
    const roomTypeFilter = roomType ? roomType.split(',').map(t => t.trim()) : [];

    // OPTIMIZATION #1: Batch fetch all bookings for the date and all rooms upfront
    // This eliminates N+1 queries - single query instead of hundreds
    // We query for the entire day to ensure we catch all bookings that might affect any time block
    const roomIds = rooms.map((r: any) => r.id);
    const dayOfWeek = new Date(date).getDay();
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    
    // Calculate the full day range for bookings (from building open to close)
    // This ensures we get ALL bookings for the day, not just those in the requested time range
    const dayStartISO = hours 
      ? new Date(`${date}T${hours.start}:00`).toISOString()
      : new Date(`${date}T00:00:00`).toISOString();
    const dayEndISO = hours
      ? new Date(`${date}T${hours.end}:00`).toISOString()
      : new Date(`${date}T23:59:59`).toISOString();

    // Single query to get all active bookings for all rooms on this date
    // Query logic: start_time < dayEndISO AND end_time > dayStartISO (overlap check)
    // This gets all bookings that overlap with any part of the day
    const { data: allBookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('room_id, booking_type, start_time, end_time')
      .in('room_id', roomIds)
      .eq('status', 'active')
      .lt('start_time', dayEndISO)
      .gt('end_time', dayStartISO);

    if (bookingsError) {
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch bookings from database',
        },
        { status: 500 }
      );
    }

    // Group bookings by room_id for fast lookup
    const bookingsByRoomId = new Map<string, typeof allBookings>();
    (allBookings || []).forEach((booking: any) => {
      if (!bookingsByRoomId.has(booking.room_id)) {
        bookingsByRoomId.set(booking.room_id, []);
      }
      bookingsByRoomId.get(booking.room_id)!.push(booking);
    });

    // OPTIMIZATION #4: Cache scheduled classes lookups
    const scheduledClassesCache = new Map<string, ReturnType<typeof getScheduledClassesForDate>>();
    const getCachedScheduledClasses = (roomNumber: string, dateStr: string) => {
      const cacheKey = `${roomNumber}:${dateStr}`;
      if (!scheduledClassesCache.has(cacheKey)) {
        scheduledClassesCache.set(cacheKey, getScheduledClassesForDate(roomNumber, dateStr));
      }
      return scheduledClassesCache.get(cacheKey)!;
    };

    // OPTIMIZATION #2: Process rooms in parallel using Promise.all
    const roomPromises = (rooms || []).map(async (room: any) => {
      const mappedRoomType = categoryToRoomType[room.category] || room.category;
      
      // Apply room type filter
      if (roomTypeFilter.length > 0 && !roomTypeFilter.includes(mappedRoomType)) {
        return null;
      }

      // Check if startTime and endTime are provided
      if (!startTime || !adjustedEndTime) {
        return null; // Skip if no time range specified
      }

      // Get bookings for this room (from pre-fetched data)
      const roomBookings = bookingsByRoomId.get(room.id) || [];

      // Check availability for the entire requested time period
      // OPTIMIZATION #3: Pass pre-fetched bookings instead of querying
      const isAvailable = checkRoomAvailabilityForTimeRange(
        room.id,
        room.room_number,
        room.workstations,
        date,
        startTime,
        adjustedEndTime,
        isPrivate === 'true',
        roomBookings,
        getCachedScheduledClasses
      );

      // Only include rooms if the entire time range is available
      if (isAvailable) {
        // Calculate minimum available seats across all half-hour blocks
        // For rooms with 0 capacity (project rooms), this will return 0 or null
        // OPTIMIZATION #3: Pass pre-fetched bookings
        const minAvailableSeats = room.workstations && room.workstations > 0
          ? calculateMinAvailableSeats(
              room.id,
              room.room_number,
              room.workstations,
              date,
              startTime,
              adjustedEndTime,
              roomBookings,
              getCachedScheduledClasses
            )
          : null; // For rooms without workstations, seats_available is null

        // Find when availability ends by checking consecutive blocks
        // Check until building closes or we find unavailability
        let availableUntil = adjustedEndTime;
        let checkTime = adjustedEndTime;
        
        if (hours) {
          // Check until building closes (hours.end)
          const actualMaxTime = hours.end;
          
          // Keep checking 30-minute blocks forward until we find unavailability or reach building close
          while (checkTime < actualMaxTime) {
            const nextBlockEnd = addMinutes(checkTime, 30);
            if (nextBlockEnd > actualMaxTime) {
              // If next block would go past building close, set availableUntil to building close
              availableUntil = actualMaxTime;
              break;
            }
            
            // Check if this block is available
            const blockAvailable = checkRoomAvailabilityForTimeRange(
              room.id,
              room.room_number,
              room.workstations,
              date,
              checkTime,
              nextBlockEnd,
              isPrivate === 'true',
              roomBookings,
              getCachedScheduledClasses
            );
            
            if (!blockAvailable) {
              break; // Found end of availability
            }
            
            availableUntil = nextBlockEnd;
            checkTime = nextBlockEnd;
          }
          
          // If we reached building close without finding unavailability, set to building close
          if (checkTime >= actualMaxTime && availableUntil < actualMaxTime) {
            availableUntil = actualMaxTime;
          }
        }

        const availableUntilDate = new Date(`${date}T${availableUntil}:00`);

        // Build equipment array
        const equipment: string[] = [];
        if (room.workstations) equipment.push('Workstations');
        if (room.has_projector) equipment.push('Projector');
        if (room.is_accessible) equipment.push('Accessible');

        return {
          id: room.id,
          room_number: room.room_number,
          floor: (room.wings as any).floor,
          wing: wing,
          building: 'IT Campus - Main Building',
          campus: 'IT Campus',
          workstations: room.workstations,
          seats_available: minAvailableSeats,
          room_type: mappedRoomType,
          is_private: room.category === 'project_room',
          equipment,
          available_until: availableUntilDate.toISOString(),
          availableSlots: [{ start: startTime, end: adjustedEndTime }],
          isAccessible: room.is_accessible,
          hasProjector: room.has_projector,
        };
      }

      return null;
    });

    // Wait for all rooms to be processed in parallel
    const roomResults = await Promise.all(roomPromises);
    
    // Filter out null results (rooms that didn't match filters or weren't available)
    const searchResults = roomResults.filter((result): result is SearchResult => result !== null);

    return NextResponse.json({
      success: true,
      data: {
        rooms: searchResults,
        total: searchResults.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to search rooms',
      },
      { status: 500 }
    );
  }
}

// Helper function to check room availability for a specific time range
// OPTIMIZATION: Now accepts pre-fetched bookings instead of querying database
// Checks every half-hour block and verifies against database bookings and scheduled classes
function checkRoomAvailabilityForTimeRange(
  roomId: string,
  roomNumber: string,
  roomCapacity: number | null,
  date: string,
  startTime: string,
  endTime: string,
  requirePrivate: boolean,
  allRoomBookings: any[], // Pre-fetched bookings for this room
  getCachedScheduledClasses: (roomNumber: string, date: string) => ReturnType<typeof getScheduledClassesForDate>
): boolean {
  const capacity = roomCapacity || 0;
  
  // Generate half-hour blocks within the time range
  const blocks: { start: string; end: string }[] = [];
  let current = startTime;
  
  while (current < endTime) {
    const blockEnd = addMinutes(current, 30);
    const actualEnd = blockEnd > endTime ? endTime : blockEnd;
    
    blocks.push({
      start: current,
      end: actualEnd,
    });
    
    current = blockEnd;
  }
  
  // OPTIMIZATION: Get scheduled classes from cache
  const scheduledClasses = getCachedScheduledClasses(roomNumber, date);
  
  // Check each half-hour block
  for (const block of blocks) {
    // Check if any class overlaps with this block
    const hasClassConflict = scheduledClasses.some(classSlot => {
      return timeOverlaps(block.start, block.end, classSlot.start, classSlot.end);
    });
    
    // Check for pre-class blocking (30 minutes before each class)
    const hasPreClassConflict = scheduledClasses.some(classSlot => {
      const preClassStart = addMinutes(classSlot.start, -30);
      const preClassEnd = classSlot.start;
      return timeOverlaps(block.start, block.end, preClassStart, preClassEnd);
    });
    
    if (hasClassConflict || hasPreClassConflict) {
      return false; // Blocked by class or pre-class period
    }
    
    // OPTIMIZATION: Filter pre-fetched bookings in memory instead of querying
    const blockStartDate = new Date(`${date}T${block.start}:00`);
    const blockEndDate = new Date(`${date}T${block.end}:00`);
    
    // Find bookings that overlap with this block (in-memory filter)
    const overlappingBookings = allRoomBookings.filter(booking => {
      const bookingStart = new Date(booking.start_time);
      const bookingEnd = new Date(booking.end_time);
      // Compare Date objects directly (matching check-availability logic)
      return bookingStart < blockEndDate && bookingEnd > blockStartDate;
    });
    
    // Check if there's an entire_room booking
    const hasEntireRoomBooking = overlappingBookings.some(b => b.booking_type === 'entire_room');
    if (hasEntireRoomBooking) {
      return false; // Room is fully booked
    }
    
    // If private booking required, there must be no bookings at all
    if (requirePrivate && overlappingBookings.length > 0) {
      return false;
    }
    
    // For rooms with workstations (capacity > 0), check if there are available spaces
    // For rooms without workstations (capacity = 0, like project rooms), only check if there are any bookings
    if (capacity > 0) {
      // Count workstation bookings
      const workstationBookings = overlappingBookings.filter(b => b.booking_type === 'workstation').length;
      const availableSpaces = capacity - workstationBookings;
      
      // If no spaces available, this block is not available
      if (availableSpaces <= 0) {
        return false;
      }
    } else {
      // For rooms with no workstations (project rooms), check if there are any bookings
      // If there are any bookings, the room is not available
      if (overlappingBookings.length > 0) {
        return false;
      }
    }
  }
  
  // All blocks are available
  return true;
}

// Helper function to calculate minimum available seats across all half-hour blocks
// OPTIMIZATION: Now accepts pre-fetched bookings instead of querying database
// This matches the logic from check-availability endpoint
function calculateMinAvailableSeats(
  roomId: string,
  roomNumber: string,
  roomCapacity: number | null,
  date: string,
  startTime: string,
  endTime: string,
  allRoomBookings: any[], // Pre-fetched bookings for this room
  getCachedScheduledClasses: (roomNumber: string, date: string) => ReturnType<typeof getScheduledClassesForDate>
): number {
  const capacity = roomCapacity || 0;
  
  if (capacity === 0) {
    return 0; // No capacity, no available seats
  }
  
  // Generate half-hour blocks within the time range
  const blocks: { start: string; end: string }[] = [];
  let current = startTime;
  
  while (current < endTime) {
    const blockEnd = addMinutes(current, 30);
    const actualEnd = blockEnd > endTime ? endTime : blockEnd;
    
    blocks.push({
      start: current,
      end: actualEnd,
    });
    
    current = blockEnd;
  }
  
  // Get scheduled classes for this room and date
  const scheduledClasses = getCachedScheduledClasses(roomNumber, date);
  
  // Find minimum available seats across all blocks
  let minAvailable = capacity;
  
  // Check each block
  for (const block of blocks) {
    // Check if any scheduled class overlaps with this block
    const hasClassInBlock = scheduledClasses.some(classSlot => {
      return timeOverlaps(block.start, block.end, classSlot.start, classSlot.end);
    });
    
    // Check for pre-class blocking (30 minutes before each class)
    const hasPreClassInBlock = scheduledClasses.some(classSlot => {
      const preClassStart = addMinutes(classSlot.start, -30);
      const preClassEnd = classSlot.start;
      return timeOverlaps(block.start, block.end, preClassStart, preClassEnd);
    });
    
    // If there's a class or pre-class period in this block, no seats available
    if (hasClassInBlock || hasPreClassInBlock) {
      minAvailable = 0; // Set to 0 directly, matching check-availability logic
      // Continue to next block - class conflicts make the block unavailable regardless of bookings
      continue;
    }
    
    // Convert block times to Date objects for comparison (matching check-availability logic)
    const blockStartDate = new Date(`${date}T${block.start}:00`);
    const blockEndDate = new Date(`${date}T${block.end}:00`);
    
    // Find bookings that overlap with this block - filter from ALL room bookings
    // This matches check-availability logic exactly: booking starts before block ends AND booking ends after block starts
    const overlappingInBlock = allRoomBookings.filter(booking => {
      const bookingStart = new Date(booking.start_time);
      const bookingEnd = new Date(booking.end_time);
      // Booking overlaps with block if: booking starts before block ends AND booking ends after block starts
      // Using Date objects for comparison (matching check-availability)
      return bookingStart < blockEndDate && bookingEnd > blockStartDate;
    });
    
    // Check if there's an entire_room booking
    const hasEntireRoom = overlappingInBlock.some(b => b.booking_type === 'entire_room');
    
    if (hasEntireRoom) {
      // Room is fully booked for this block
      minAvailable = Math.min(minAvailable, 0);
    } else if (overlappingInBlock.length > 0) {
      // Count workstation bookings (each booking = 1 workstation)
      // This matches check-availability logic exactly
      const workstationCount = overlappingInBlock.filter(b => b.booking_type === 'workstation').length;
      const availableInBlock = capacity - workstationCount;
      minAvailable = Math.min(minAvailable, availableInBlock);
    }
    // If no bookings in this block and no class conflict, minAvailable stays at capacity (or previous value)
    // This is correct - if there are no bookings, all seats are available
  }
  
  return Math.max(0, minAvailable); // Ensure non-negative
}