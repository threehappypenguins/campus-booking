import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export interface Booking {
  id: string;
  title: string;
  status: 'active' | 'cancelled' | 'completed';
  start_time: string;
  end_time: string;
  booking_type?: 'workstation' | 'entire_room';
  workstations_booked?: number | null;
  room: {
    id: string;
    room_number: string;
    category: string | null;
    capacity: number | null;
    has_projector: boolean;
    is_accessible: boolean;
    wing: {
      id: number;
      name: string;
      floor: number;
    } | null;
  };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId'); // Optional for now

    // Build the query
    let query = supabase
      .from('bookings')
      .select(`
        id,
        title,
        status,
        booking_type,
        workstations_booked,
        start_time,
        end_time,
        room:rooms!inner (
          id,
          room_number,
          category,
          capacity,
          has_projector,
          is_accessible,
          wing:wings (
            id,
            name,
            floor
          )
        )
      `)
      .order('start_time', { ascending: true });

    // Filter by user if provided
    if (userId) {
      query = query.eq('user_id', userId);
    }

    // Only get active bookings for upcoming/past separation
    query = query.eq('status', 'active');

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

    data.forEach((booking: any) => {
      const endTime = new Date(booking.end_time);
      const bookingData: Booking = {
        id: booking.id,
        title: booking.title,
        status: booking.status,
        booking_type: booking.booking_type,
        workstations_booked: booking.workstations_booked,
        start_time: booking.start_time,
        end_time: booking.end_time,
        room: {
          id: booking.room.id,
          room_number: booking.room.room_number,
          category: booking.room.category,
          capacity: booking.room.capacity,
          has_projector: booking.room.has_projector,
          is_accessible: booking.room.is_accessible,
          wing: booking.room.wing,
        },
      };

      if (endTime > now) {
        upcoming.push(bookingData);
      } else {
        past.push(bookingData);
      }
    });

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
    // Return sample data on error so the page still works
    const sampleData = getSampleBookings();
    return NextResponse.json({
      success: true,
      data: sampleData,
      counts: {
        upcoming: sampleData.upcoming.length,
        past: sampleData.past.length,
      },
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { roomId, startTime, endTime, bookingType, title, userId } = body;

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
        title: title || 'Student Booking',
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
