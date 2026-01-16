import { createClient } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export function getAccessToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
}

export function createSupabaseServerClient(accessToken: string) {
  // Create client with access token in headers
  // This allows RLS policies to use auth.uid() correctly
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export async function getAuthenticatedClient(request: NextRequest) {
  const accessToken = getAccessToken(request);
  if (!accessToken) {
    return { supabase: null, user: null, error: 'Missing access token' };
  }

  const supabase = createSupabaseServerClient(accessToken);
  
  // Get the user to verify the token and ensure RLS context is set
  const { data: userData, error: userError } = await supabase.auth.getUser(accessToken);

  if (userError || !userData.user) {
    return {
      supabase,
      user: null,
      error: userError?.message || 'Unauthorized',
    };
  }

  return { supabase, user: userData.user, error: null };
}
