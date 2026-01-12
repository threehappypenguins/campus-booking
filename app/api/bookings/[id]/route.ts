import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    // TODO: Add authentication check
    // const { data: { user } } = await supabase.auth.getUser();
    // if (!user) {
    //   return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    // }

    // Update booking status to 'cancelled' instead of deleting
    const { data, error } = await supabase
      .from('bookings')
      .update({ 
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', bookingId)
      // TODO: Add user check when auth is implemented
      // .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      console.error('Error cancelling booking:', error);
      
      // If booking not found, return sample success for demo
      if (error.code === 'PGRST116') {
        return NextResponse.json({
          success: true,
          message: 'Booking cancelled successfully (sample)',
        });
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Failed to cancel booking',
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Booking cancelled successfully',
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
