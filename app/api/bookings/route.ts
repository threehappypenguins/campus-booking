import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export interface Booking {
  id: string;
  title?: string; // Optional since title column was removed
  status: 'active' | 'cancelled' | 'completed';
  booking_type?: 'workstation' | 'entire_room';
  workstations_booked?: number | null;
  start_time: string;
  end_time: string;
  room: {
    id: string;
    room_number: string;
    capacity?: number | null;
    category?: string;
    wing: {
      id: number;
      name: string;
      floor: number;
    } | null;
  };
}

// Generate sample bookings for development/demo purposes
function getSampleBookings(): { upcoming: Booking[]; past: Booking[] } {
  const now = new Date();
  
  // Create upcoming bookings (in the future)
  const upcomingDate1 = new Date(now);
  upcomingDate1.setDate(now.getDate() + 3); // 3 days from now
  upcomingDate1.setHours(10, 0, 0, 0);
  
  const upcomingDate2 = new Date(now);
  upcomingDate2.setDate(now.getDate() + 7); // 1 week from now
  upcomingDate2.setHours(14, 30, 0, 0);
  
  const upcomingDate3 = new Date(now);
  upcomingDate3.setDate(now.getDate() + 1); // Tomorrow
  upcomingDate3.setHours(9, 0, 0, 0);

  // Create past bookings (in the past)
  const pastDate1 = new Date(now);
  pastDate1.setDate(now.getDate() - 5); // 5 days ago
  pastDate1.setHours(11, 0, 0, 0);
  
  const pastDate2 = new Date(now);
  pastDate2.setDate(now.getDate() - 2); // 2 days ago
  pastDate2.setHours(13, 0, 0, 0);

  const upcoming: Booking[] = [
    {
      id: 'sample-1',
      title: 'Study Room D213',
      status: 'active',
      start_time: upcomingDate1.toISOString(),
      end_time: new Date(upcomingDate1.getTime() + 1.5 * 60 * 60 * 1000).toISOString(), // 1.5 hours
      room: {
        id: 'room-1',
        room_number: 'D213',
        wing: {
          id: 1,
          name: 'D-Wing',
          floor: 2,
        },
      },
    },
    {
      id: 'sample-2',
      title: 'Study Session',
      status: 'active',
      start_time: upcomingDate2.toISOString(),
      end_time: new Date(upcomingDate2.getTime() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours
      room: {
        id: 'room-2',
        room_number: 'D313',
        wing: {
          id: 2,
          name: 'D-Wing',
          floor: 3,
        },
      },
    },
    {
      id: 'sample-3',
      title: 'Group Project Meeting',
      status: 'active',
      start_time: upcomingDate3.toISOString(),
      end_time: new Date(upcomingDate3.getTime() + 1 * 60 * 60 * 1000).toISOString(), // 1 hour
      room: {
        id: 'room-3',
        room_number: 'D317',
        wing: {
          id: 2,
          name: 'D-Wing',
          floor: 3,
        },
      },
    },
  ];

  const past: Booking[] = [
    {
      id: 'sample-4',
      title: 'Study Room Booking',
      status: 'active',
      start_time: pastDate1.toISOString(),
      end_time: new Date(pastDate1.getTime() + 1 * 60 * 60 * 1000).toISOString(), // 1 hour
      room: {
        id: 'room-4',
        room_number: 'D325',
        wing: {
          id: 2,
          name: 'D-Wing',
          floor: 3,
        },
      },
    },
    {
      id: 'sample-5',
      title: 'Quiet Study Time',
      status: 'active',
      start_time: pastDate2.toISOString(),
      end_time: new Date(pastDate2.getTime() + 2.5 * 60 * 60 * 1000).toISOString(), // 2.5 hours
      room: {
        id: 'room-5',
        room_number: 'D227',
        wing: {
          id: 2,
          name: 'D-Wing',
          floor: 2,
        },
      },
    },
  ];

  return { upcoming, past };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    // Require userId - return error if not provided
    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: 'User ID is required. Please log in to view your bookings.',
        },
        { status: 400 }
      );
    }

    // Build the query
    const query = supabase
      .from('bookings')
      .select(`
        id,
        status,
        booking_type,
        workstations_booked,
        start_time,
        end_time,
        room:rooms!inner (
          id,
          room_number,
          capacity,
          category,
          wing:wings (
            id,
            name,
            floor
          )
        )
      `)
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('start_time', { ascending: true });

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching bookings:', error);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch bookings',
          error: error.message,
        },
        { status: 500 }
      );
    }

    // Separate upcoming and past bookings
    const now = new Date();
    const upcoming: Booking[] = [];
    const past: Booking[] = [];

    if (data && data.length > 0) {
      data.forEach((booking: any) => {
        const startTime = new Date(booking.start_time);
        const bookingData: Booking = {
          id: booking.id,
          title: booking.title || undefined, // Handle missing title
          status: booking.status,
          booking_type: booking.booking_type,
          workstations_booked: booking.workstations_booked,
          start_time: booking.start_time,
          end_time: booking.end_time,
          room: {
            id: booking.room.id,
            room_number: booking.room.room_number,
            capacity: booking.room.capacity,
            category: booking.room.category,
            wing: booking.room.wing,
          },
        };

        if (startTime >= now) {
          upcoming.push(bookingData);
        } else {
          past.push(bookingData);
        }
      });
    }

    // Sort upcoming by start_time ascending, past by start_time descending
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
  } catch (error) {
    console.error('Unexpected error:', error);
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
    const body = await request.json();
    const { roomId, startTime, endTime, bookingType, userId } = body;

    // Validate required fields
    if (!roomId || !startTime || !endTime || !bookingType) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required fields: roomId, startTime, endTime, bookingType',
        },
        { status: 400 }
      );
    }

    // Validate booking type
    if (bookingType !== 'workstation' && bookingType !== 'entire_room') {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid bookingType. Must be "workstation" or "entire_room"',
        },
        { status: 400 }
      );
    }

    // Get user_id - try to use provided userId, or get first available user for development
    let finalUserId = userId;
    
    if (!finalUserId) {
      // For development: try to get the first user from profiles table
      // This is a temporary workaround until authentication is implemented
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .limit(1)
        .single();
      
      if (profileError || !profiles) {
        return NextResponse.json(
          {
            success: false,
            message: 'User authentication required. Please log in to create a booking. No test users found in database.',
            error: 'No valid user_id available. Authentication must be implemented.',
          },
          { status: 401 }
        );
      }
      
      finalUserId = profiles.id;
      console.log('Using test user_id for development:', finalUserId);
    }

    // Convert times to ISO format
    const startDateTime = new Date(startTime);
    const endDateTime = new Date(endTime);

    // Validate that booking is not in the past
    // Allow booking if start time is within the current 30-minute block
    const now = new Date();
    
    // Round current time down to the nearest 30-minute block
    const currentMinutes = now.getMinutes();
    const roundedMinutes = Math.floor(currentMinutes / 30) * 30;
    const roundedTime = new Date(now);
    roundedTime.setMinutes(roundedMinutes, 0, 0);
    
    // Allow booking if start time is at or after the current 30-minute block
    // This allows booking a block that has already started (e.g., at 11:05, can book 11:00-12:00)
    if (startDateTime < roundedTime) {
      return NextResponse.json(
        {
          success: false,
          message: 'Cannot create a booking in the past. Please select a current or future time slot.',
        },
        { status: 400 }
      );
    }

    // Validate time range
    if (endDateTime <= startDateTime) {
      return NextResponse.json(
        {
          success: false,
          message: 'endTime must be after startTime',
        },
        { status: 400 }
      );
    }

    // Create the booking
    const { data, error } = await supabase
      .from('bookings')
      .insert({
        room_id: roomId,
        user_id: finalUserId,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        booking_type: bookingType,
        status: 'active',
        workstations_booked: bookingType === 'entire_room' ? null : 1, // Will be set by trigger for entire_room
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating booking:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      
      // Handle foreign key constraint errors (user_id doesn't exist)
      if (error.message?.includes('foreign key') || error.message?.includes('user_id') || error.code === '23503') {
        return NextResponse.json(
          {
            success: false,
            message: 'Authentication required. Please log in to create a booking.',
            error: 'Invalid user_id. Authentication is required.',
          },
          { status: 401 }
        );
      }
      
      // Handle specific database constraint errors
      if (error.message?.includes('Cannot book entire room')) {
        return NextResponse.json(
          {
            success: false,
            message: 'Cannot book entire room - there are existing bookings during this time',
          },
          { status: 409 }
        );
      }
      
      if (error.message?.includes('available workstations')) {
        return NextResponse.json(
          {
            success: false,
            message: 'Not enough workstations available for this time slot',
          },
          { status: 409 }
        );
      }

      if (error.message?.includes('past')) {
        return NextResponse.json(
          {
            success: false,
            message: error.message,
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Failed to create booking',
          error: error.message || JSON.stringify(error),
          errorCode: error.code,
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
    console.error('Unexpected error creating booking:', error);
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
