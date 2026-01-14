import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const wing = searchParams.get('wing');

  try {
    let query = supabase
      .from('rooms')
      .select(`
        id,
        room_number,
        category,
        capacity,
        is_accessible,
        has_projector,
        wings!inner (
          name,
          floor
        )
      `)
      .order('room_number', { ascending: true });

    // Filter by wing if provided
    if (wing) {
      query = query.eq('wings.name', wing);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({
        success: false,
        message: 'Failed to fetch classrooms from database',
      }, { status: 500 });
    }

    // Transform the data to match the expected format
    const classrooms = (data || []).map((room: any) => ({
      id: room.room_number,
      name: room.room_number,
      capacity: room.capacity || 0,
      hasProjector: room.has_projector,
      isAccessible: room.is_accessible,
      category: room.category,
      wing: room.wings.name,
      floor: room.wings.floor,
    }));

    // Group by category
    const grouped = {
      classroom: classrooms.filter((r: any) => r.category === 'classroom'),
      lab: classrooms.filter((r: any) => r.category === 'lab'),
      study_space: classrooms.filter((r: any) => r.category === 'study_space'),
    };

    return NextResponse.json({
      success: true,
      data: {
        classrooms: grouped.classroom,
        labs: grouped.lab,
        projectRooms: grouped.study_space,
        all: classrooms,
      },
    });
  } catch (error) {
    console.error('Error fetching classrooms:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to fetch classrooms',
    }, { status: 500 });
  }
}