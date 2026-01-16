import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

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
        console.error('Booking fetch error:', bookingError);
        return NextResponse.json({
          success: false,
          message: bookingError.message,
        }, { status: 500 });
      }

      console.log(`Fetched ${bookings?.length || 0} bookings for date ${date}, wing ${wing}`);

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

    query = query.eq('user_id', user.id);
    query = query.eq('status', 'active');

    const { data, error: queryError } = await query;

    if (queryError) {
      console.error('Error fetching bookings:', queryError);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch bookings',
          error: queryError.message,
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

    const { data, error: insertError } = await supabase
      .from('bookings')
      .insert({
        room_id: roomId,
        user_id: user.id,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        booking_type: bookingType,
        title: title || 'Student Booking',
        status: 'active',
        workstations_booked: bookingType === 'entire_room' ? null : 1,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating booking:', insertError);
      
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