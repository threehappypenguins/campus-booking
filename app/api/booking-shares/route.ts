import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { message: error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const bookingId = body?.bookingId as string | undefined;

    if (!bookingId) {
      return NextResponse.json({ message: 'Missing bookingId' }, { status: 400 });
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error: insertError } = await supabase
      .from('booking_shares')
      .insert({
        booking_id: bookingId,
        created_by: user.id,
        expires_at: expiresAt,
      })
      .select('token')
      .single();

    if (insertError || !data) {
      return NextResponse.json(
        { message: insertError?.message || 'Failed to create share link' },
        { status: 500 }
      );
    }

    return NextResponse.json({ token: data.token });
  } catch (err: any) {
    return NextResponse.json(
      { message: err?.message || 'Failed to create share link' },
      { status: 500 }
    );
  }
}
