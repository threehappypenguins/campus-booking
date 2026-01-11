import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export interface Booking {
  id: string;
  title: string;
  status: 'active' | 'cancelled' | 'completed';
  start_time: string;
  end_time: string;
  room: {
    id: string;
    room_number: string;
    wing: {
      id: number;
      name: string;
      floor: number;
    } | null;
  };
}

export async function GET(request: NextRequest) {
  try {
    // TODO: Get user_id from authentication when auth is implemented
    // For now, we'll fetch all bookings. In production, filter by auth.uid()
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId'); // Optional for now

    // Build the query
    let query = supabase
      .from('bookings')
      .select(`
        id,
        title,
        status,
        start_time,
        end_time,
        room:rooms!inner (
          id,
          room_number,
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

    // Separate upcoming and past bookings
    const now = new Date();
    const upcoming: Booking[] = [];
    const past: Booking[] = [];

    data?.forEach((booking: any) => {
      const startTime = new Date(booking.start_time);
      const bookingData: Booking = {
        id: booking.id,
        title: booking.title,
        status: booking.status,
        start_time: booking.start_time,
        end_time: booking.end_time,
        room: {
          id: booking.room.id,
          room_number: booking.room.room_number,
          wing: booking.room.wing,
        },
      };

      if (startTime >= now) {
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
    return NextResponse.json(
      {
        success: false,
        message: 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
