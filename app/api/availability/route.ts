import { NextRequest, NextResponse } from 'next/server';
import { getPublicAvailabilityResponse } from '@/lib/publicAvailability';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const { status, body } = await getPublicAvailabilityResponse({
      roomId: searchParams.get('roomId'),
      date: searchParams.get('date'),
      startTime: searchParams.get('startTime'),
      endTime: searchParams.get('endTime'),
    });

    return NextResponse.json(body, { status });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to check availability',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
