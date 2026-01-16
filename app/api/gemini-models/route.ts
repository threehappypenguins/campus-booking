import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient } from '@/lib/supabaseServer';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export async function GET(request: NextRequest) {
  const { supabase, user, error: authError } = await getAuthenticatedClient(request);
  if (!supabase || !user) {
    return NextResponse.json(
      { message: authError || 'Please sign in to use the assistant.' },
      { status: 401 }
    );
  }

  if (!GEMINI_API_KEY) {
    return NextResponse.json(
      { message: 'Missing GEMINI_API_KEY. Add it to your environment.' },
      { status: 500 }
    );
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1/models?key=${GEMINI_API_KEY}`,
    { method: 'GET' }
  );

  const data = await response.json();
  if (!response.ok) {
    return NextResponse.json(
      { message: data?.error?.message || 'ListModels failed.' },
      { status: response.status }
    );
  }

  const models = (data?.models ?? []).map((model: any) => ({
    name: model.name,
    supportedGenerationMethods: model.supportedGenerationMethods ?? [],
  }));

  return NextResponse.json({ models });
}
