import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export interface Booking {
  id: string;
  title?: string; // Optional - not in database schema
  status: 'active' | 'checked-in' | 'cancelled' | 'completed';
  start_time: string;
  end_time: string;
  booking_type?: 'workstation' | 'entire_room';
  workstations_booked?: number | null; // Optional - not in database schema
  used_seats?: number; // Maximum concurrent bookings during this booking's time period
  can_rebook?: boolean; // Optional - calculated for cancelled bookings
  room: {
    id: string;
    room_number: string;
    category: string | null;
    workstations: number | null;
    has_projector: boolean;
    is_accessible: boolean;
    wing: {
      id: number;
      name: string;
      floor: number;
    } | null;
  };
}

// Type for booking data from database query
type BookingQueryResult = {
  id: string;
  booking_type?: string;
  start_time: string;
  end_time: string;
};

type MaxConcurrentResult = {
  maxConcurrent: number;
  hasEntireRoom: boolean;
  overlappingBookings: BookingQueryResult[];
};

// Helper function to calculate maximum concurrent bookings during a time period
// Optimized: Makes a single query instead of one per 30-minute block
async function getMaxConcurrentBookings(
  supabase: any,
  roomId: string,
  roomCapacity: number | null,
  startTime: string,
  endTime: string,
  excludeBookingId?: string
): Promise<MaxConcurrentResult> {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const capacity = roomCapacity || 0;
  
  // Single query to get all overlapping bookings for the entire period
  const { data: overlappingBookings, error } = await supabase
    .from('bookings')
    .select('id, booking_type, start_time, end_time')
    .eq('room_id', roomId)
    .in('status', ['active', 'checked-in'])
    .lt('start_time', end.toISOString())
    .gt('end_time', start.toISOString());
  
  if (error || !overlappingBookings) {
    return { maxConcurrent: 0, hasEntireRoom: false, overlappingBookings: [] };
  }
  
  // Filter out the current booking if provided
  const bookings = excludeBookingId
    ? overlappingBookings.filter((b: BookingQueryResult) => b.id !== excludeBookingId)
    : overlappingBookings;
  
  // Check if there's an entire_room booking (room is fully booked)
  const hasEntireRoom = bookings.some((b: BookingQueryResult) => b.booking_type === 'entire_room');
  
  if (hasEntireRoom) {
    return {
      maxConcurrent: capacity,
      hasEntireRoom: true,
      overlappingBookings: bookings,
    };
  }
  
  // Generate 30-minute blocks and calculate max concurrent in memory
  const blocks: { start: Date; end: Date }[] = [];
  let current = new Date(start);
  
  while (current < end) {
    const blockEnd = new Date(current);
    blockEnd.setMinutes(blockEnd.getMinutes() + 30);
    const actualBlockEnd = blockEnd > end ? end : blockEnd;
    
    blocks.push({
      start: new Date(current),
      end: new Date(actualBlockEnd),
    });
    
    current = blockEnd;
  }
  
  // Calculate max concurrent bookings across all blocks
  let maxConcurrent = 0;
  
  for (const block of blocks) {
    // Count bookings that overlap with this block
    const overlappingInBlock = bookings.filter((booking: BookingQueryResult) => {
      const bookingStart = new Date(booking.start_time);
      const bookingEnd = new Date(booking.end_time);
      return bookingStart < block.end && bookingEnd > block.start;
    });
    
    const workstationCount = overlappingInBlock.filter((b: BookingQueryResult) => b.booking_type === 'workstation').length;
    maxConcurrent = Math.max(maxConcurrent, workstationCount);
  }
  
  return {
    maxConcurrent,
    hasEntireRoom: false,
    overlappingBookings: bookings,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { success: false, message: authError || 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date'); // For schedule view
    const wing = searchParams.get('wing'); // For schedule view

    // SCHEDULE VIEW: Get all bookings for a specific date and wing
    if (date && wing) {
      // Get wing IDs
      const { data: wingData } = await supabase
        .from('wings')
        .select('id')
        .eq('name', wing);
      
      if (!wingData || wingData.length === 0) {
        return NextResponse.json({
          success: true,
          bookings: [],
        });
      }

      const wingIds = wingData.map(w => w.id);
      
      // Get rooms in this wing
      const { data: roomData } = await supabase
        .from('rooms')
        .select('id')
        .in('wing_id', wingIds);
      
      const roomIds = roomData?.map(r => r.id) || [];

      if (roomIds.length === 0) {
        return NextResponse.json({
          success: true,
          bookings: [],
        });
      }

      // Fetch all active bookings for the given date and rooms
      const startOfDay = `${date}T00:00:00`;
      const endOfDay = `${date}T23:59:59`;

      const { data: bookings, error: bookingError } = await supabase
        .from('bookings')
        .select(`
          id,
          start_time,
          end_time,
          booking_type,
          room:rooms!inner (
            room_number
          )
        `)
        .eq('status', 'active')
        .in('room_id', roomIds)
        .gte('start_time', startOfDay)
        .lte('start_time', endOfDay);

      if (bookingError) {
        return NextResponse.json({
          success: false,
          message: bookingError.message,
        }, { status: 500 });
      }

      const normalizedBookings = (bookings || []).map((booking: any) => ({
        id: booking.id,
        room_id: booking.room?.room_number,
        start_time: booking.start_time,
        end_time: booking.end_time,
        booking_type: booking.booking_type,
      }));

      return NextResponse.json({
        success: true,
        bookings: normalizedBookings,
      });
    }

    // USER BOOKINGS VIEW: Get bookings for the current user
    try {
      // Query bookings for this user with full room details
      const { data, error: queryError } = await supabase
        .from('bookings')
        .select(`
          id,
          status,
          booking_type,
          start_time,
          end_time,
          user_id,
          room:rooms!inner (
            id,
            room_number,
            category,
            workstations,
            has_projector,
            is_accessible,
            wing:wings (
              id,
              name,
              floor
            )
          )
        `)
        .eq('user_id', user.id)
        .in('status', ['active', 'cancelled', 'completed', 'checked-in'])
        .order('start_time', { ascending: true });

      if (queryError) {
        return NextResponse.json(
          {
            success: false,
            message: 'Failed to fetch bookings',
            error: queryError.message,
            code: queryError.code,
          },
          { status: 500 }
        );
      }

      if (!data || data.length === 0) {
        return NextResponse.json({
          success: true,
          data: {
            upcoming: [],
            past: [],
          },
          counts: {
            upcoming: 0,
            past: 0,
          },
        });
      }

      // Separate upcoming and past bookings
      const now = new Date();
      const upcoming: Booking[] = [];
      const past: Booking[] = [];

      // Process bookings and calculate concurrent usage for each
      for (const booking of data) {
        // Skip bookings without room data (shouldn't happen with inner join, but safety check)
        if (!booking.room) {
          continue;
        }

        // Handle wing data - Supabase may return it as an array or object
        // Type assertion to handle Supabase's dynamic return types
        const roomData = booking.room as any;
        let wingData = null;
        if (roomData.wing) {
          if (Array.isArray(roomData.wing)) {
            wingData = roomData.wing.length > 0 ? roomData.wing[0] : null;
          } else {
            wingData = roomData.wing;
          }
        }

        // Calculate maximum concurrent bookings during this booking's time period
        // This returns the count of OTHER bookings (excluding this one)
        const { maxConcurrent, hasEntireRoom, overlappingBookings } = await getMaxConcurrentBookings(
          supabase,
          roomData.id,
          roomData.workstations,
          booking.start_time,
          booking.end_time,
          booking.id
        );
        
        // Add 1 to account for the current booking itself
        // Also handle entire_room bookings - if this booking is entire_room, used = capacity
        let usedSeats: number;
        if (booking.booking_type === 'entire_room' && roomData.workstations) {
          if (booking.status === 'active') {
            usedSeats = roomData.workstations; // Entire room = full capacity
          } else if (hasEntireRoom) {
            usedSeats = roomData.workstations;
          } else {
            usedSeats = maxConcurrent;
          }
        } else {
          usedSeats = booking.status === 'active' ? maxConcurrent + 1 : maxConcurrent;
        }

        const endTime = new Date(booking.end_time);
        const startTime = new Date(booking.start_time);
        let canRebook = false;
        if (booking.status === 'cancelled' && endTime > now) {
          if (booking.booking_type === 'entire_room') {
            canRebook = overlappingBookings.length === 0;
          } else if (booking.booking_type === 'workstation') {
            const capacity = roomData.workstations ?? 0;
            canRebook = capacity > 0 && !hasEntireRoom && maxConcurrent < capacity;
          }
        }
        const bookingData: Booking = {
          id: booking.id,
          title: 'Student Booking', // Default title since column doesn't exist in DB
          status: booking.status,
          booking_type: booking.booking_type,
          workstations_booked: booking.booking_type === 'entire_room' ? null : 1, // Default since column doesn't exist
          used_seats: usedSeats,
          can_rebook: booking.status === 'cancelled' ? canRebook : undefined,
          start_time: booking.start_time,
          end_time: booking.end_time,
          room: {
            id: roomData.id,
            room_number: roomData.room_number,
            category: roomData.category,
            workstations: roomData.workstations,
            has_projector: roomData.has_projector,
            is_accessible: roomData.is_accessible,
            wing: wingData,
          },
        };

        if (endTime > now) {
          upcoming.push(bookingData);
        } else {
          past.push(bookingData);
        }
      }

      upcoming.sort((a, b) => 
        new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
      );
      past.sort((a, b) => 
        new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
      );

      return NextResponse.json({
        success: true,
        data: {
          upcoming,
          past,
        },
        counts: {
          upcoming: upcoming.length,
          past: past.length,
        },
      });
    } catch (queryError) {
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch bookings',
          error: queryError instanceof Error ? queryError.message : 'Unknown error',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'An unexpected error occurred',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { success: false, message: authError || 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { roomId, startTime, endTime, bookingType, title } = body;

    if (!roomId || !startTime || !endTime || !bookingType) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required fields: roomId, startTime, endTime, bookingType',
        },
        { status: 400 }
      );
    }

    if (bookingType !== 'workstation' && bookingType !== 'entire_room') {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid bookingType. Must be "workstation" or "entire_room"',
        },
        { status: 400 }
      );
    }

    const startDateTime = new Date(startTime);
    const endDateTime = new Date(endTime);

    const now = new Date();
    const currentMinutes = now.getMinutes();
    const roundedMinutes = Math.floor(currentMinutes / 30) * 30;
    const roundedTime = new Date(now);
    roundedTime.setMinutes(roundedMinutes, 0, 0);
    
    if (startDateTime < roundedTime) {
      return NextResponse.json(
        {
          success: false,
          message: 'Cannot create a booking in the past. Please select a current or future time slot.',
        },
        { status: 400 }
      );
    }

    if (endDateTime <= startDateTime) {
      return NextResponse.json(
        {
          success: false,
          message: 'endTime must be after startTime',
        },
        { status: 400 }
      );
    }

    const { data: overlappingUserBookings, error: userOverlapError } = await supabase
      .from('bookings')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['active', 'checked-in'])
      .lt('start_time', endDateTime.toISOString())
      .gt('end_time', startDateTime.toISOString());

    if (userOverlapError) {
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to validate booking',
          error: userOverlapError.message,
        },
        { status: 500 }
      );
    }

    if (overlappingUserBookings && overlappingUserBookings.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'You already have a booking during this time. Please choose a different time.',
        },
        { status: 409 }
      );
    }

    const { data, error: insertError } = await supabase
      .from('bookings')
      .insert({
        room_id: roomId,
        user_id: user.id,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        booking_type: bookingType,
        status: 'active',
        // Note: title and workstations_booked columns don't exist in the database schema
      })
      .select()
      .single();

    if (insertError) {
      if (insertError.message?.includes('foreign key') || insertError.message?.includes('user_id') || insertError.code === '23503') {
        return NextResponse.json(
          {
            success: false,
            message: 'Authentication required. Please log in to create a booking.',
            error: 'Invalid user_id. Authentication is required.',
          },
          { status: 401 }
        );
      }
      
      if (insertError.message?.includes('Cannot book entire room')) {
        return NextResponse.json(
          {
            success: false,
            message: 'Cannot book entire room - there are existing bookings during this time',
          },
          { status: 409 }
        );
      }
      
      if (insertError.message?.includes('available workstations')) {
        return NextResponse.json(
          {
            success: false,
            message: 'Not enough workstations available for this time slot',
          },
          { status: 409 }
        );
      }

      if (insertError.message?.includes('past')) {
        return NextResponse.json(
          {
            success: false,
            message: insertError.message,
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Failed to create booking',
          error: insertError.message || JSON.stringify(insertError),
          errorCode: insertError.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Booking created successfully',
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'An unexpected error occurred',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}