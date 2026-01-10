import { NextResponse } from 'next/server';
import { CLASSROOMS } from '@/lib/types';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: CLASSROOMS,
  });
}