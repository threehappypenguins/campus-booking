import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase, user, error: authError } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { success: false, message: authError || 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: bookingId } = await params;

    if (!bookingId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Booking ID is required',
        },
        { status: 400 }
      );
    }

    // First, verify the booking exists and belongs to the user
    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('id, status, user_id')
      .eq('id', bookingId)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !booking) {
      return NextResponse.json(
        {
          success: false,
          message: 'Booking not found or you do not have permission to check in',
        },
        { status: 404 }
      );
    }

    // Check if booking is already checked in
    if (booking.status === 'checked-in') {
      // If already checked in, allow leaving early (change to completed and update end_time to now)
      const currentTime = new Date().toISOString();
      const { data, error: updateError } = await supabase
        .from('bookings')
        .update({ 
          status: 'completed',
          end_time: currentTime,
          updated_at: currentTime,
        })
        .eq('id', bookingId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating booking to completed:', updateError);
        return NextResponse.json(
          {
            success: false,
            message: 'Failed to update booking',
            error: updateError.message,
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'You have left early',
        data,
      });
    }

    // Check if booking is active (can check in)
    if (booking.status !== 'active') {
      return NextResponse.json(
        {
          success: false,
          message: 'Only active bookings can be checked in',
        },
        { status: 400 }
      );
    }

    // Update booking status to 'checked-in'
    const { data, error: updateError } = await supabase
      .from('bookings')
      .update({ 
        status: 'checked-in',
        updated_at: new Date().toISOString(),
      })
      .eq('id', bookingId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error checking in booking:', updateError);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to check in',
          error: updateError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Checked in successfully',
      data,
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
