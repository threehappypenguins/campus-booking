import { supabase } from '@/lib/supabase';

const TOKEN_REFRESH_LEEWAY_SECONDS = 60;

async function refreshAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.refreshSession();
  if (error) {
    console.error('Failed to refresh session:', error);
    return null;
  }
  return data.session?.access_token ?? null;
}

export async function getAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.error('Failed to read session:', error);
  }

  const session = data.session;
  if (!session) {
    return refreshAccessToken();
  }

  const expiresAtSeconds = session.expires_at ?? 0;
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (expiresAtSeconds - nowSeconds <= TOKEN_REFRESH_LEEWAY_SECONDS) {
    return refreshAccessToken();
  }

  return session.access_token ?? null;
}

export async function fetchWithAuth(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const doFetch = (accessToken: string) => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);
    return fetch(input, {
      ...init,
      headers,
    });
  };

  let response = await doFetch(token);
  if (response.status !== 401) {
    return response;
  }

  const refreshedToken = await refreshAccessToken();
  if (!refreshedToken) {
    return response;
  }

  response = await doFetch(refreshedToken);
  return response;
}
