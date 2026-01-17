import { supabase } from '@/lib/supabase';

const TOKEN_REFRESH_LEEWAY_SECONDS = 60;
let refreshPromise: Promise<string | null> | null = null;

async function clearStaleSession() {
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.warn('Failed to clear session:', error);
  }
}

function markSessionExpired() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem('spacebook-session-expired', '1');
  } catch (error) {
    console.warn('Failed to persist session expiration flag:', error);
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) {
      console.error('Failed to refresh session:', error);
      const message = error.message || '';
      if (
        message.includes('Invalid Refresh Token') ||
        message.includes('Auth session missing')
      ) {
        markSessionExpired();
        await clearStaleSession();
      }
      return null;
    }
    return data.session?.access_token ?? null;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.error('Failed to read session:', error);
  }

  const session = data.session;
  if (!session) {
    return null;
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
