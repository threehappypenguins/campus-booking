import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const resolvedParams = await params;
    const token =
      resolvedParams?.token ||
      new URL(request.url).searchParams.get('token') ||
      '';
    if (!token) {
      return NextResponse.json({ message: 'Missing token' }, { status: 400 });
    }
    if (!isUuid(token)) {
      return NextResponse.json({ message: 'Invalid token' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('get_shared_booking', {
      p_token: token,
    });

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ message: 'Share not found' }, { status: 404 });
    }

    return NextResponse.json({ data: data[0] });
  } catch (err: any) {
    return NextResponse.json(
      { message: err?.message || 'Failed to fetch shared booking' },
      { status: 500 }
    );
  }
}
