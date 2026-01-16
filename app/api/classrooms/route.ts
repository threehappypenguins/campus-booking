import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const wing = searchParams.get('wing');

  try {
    const { supabase, user, error: authError } = await getAuthenticatedClient(request);
    if (!supabase || !user) {
      return NextResponse.json(
        { success: false, message: authError || 'Unauthorized' },
        { status: 401 }
      );
    }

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
      .order('room_number', { ascending: true });

    // Filter by wing if provided
    if (wing) {
      query = query.eq('wings.name', wing);
    }

    const { data, error: queryError } = await query;

    if (queryError) {
      console.error('Supabase error:', queryError);
      return NextResponse.json({
        success: false,
        message: 'Failed to fetch classrooms from database',
      }, { status: 500 });
    }

    // Transform the data to match the expected format
    const classrooms = (data || []).map((room: any) => ({
      id: room.room_number,
      name: room.room_number,
      workstations: room.workstations || 0,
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
      project_room: classrooms.filter((r: any) => r.category === 'project_room'),
    };

    return NextResponse.json({
      success: true,
      data: {
        classrooms: grouped.classroom,
        labs: grouped.lab,
        projectRooms: grouped.project_room,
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