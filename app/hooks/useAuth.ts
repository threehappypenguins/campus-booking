// hooks/useAuth.ts - Custom hook for protecting routes

'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

/**
 * Hook to protect routes and get current user
 * Automatically redirects to login if not authenticated
 */
export function useAuth(options: { redirectIfNotAuth?: boolean; skip?: boolean } = {}) {
  const { redirectIfNotAuth = true, skip = false } = options;
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    if (skip) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!isMounted) return;

      if (error) {
        console.error('Failed to load session:', error);
      }

      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setIsLoading(false);

      if (!sessionUser && redirectIfNotAuth) {
        let reasonParam = '';
        if (typeof window !== 'undefined') {
          try {
            if (window.sessionStorage.getItem('spacebook-session-expired')) {
              window.sessionStorage.removeItem('spacebook-session-expired');
              reasonParam = '&reason=session-expired';
            }
          } catch (error) {
            console.warn('Failed to read session expiration flag:', error);
          }
        }
        router.push(`/login?returnUrl=${encodeURIComponent(pathname)}${reasonParam}`);
      }
    };

    loadSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [pathname, redirectIfNotAuth, router, skip]);

  return { user, isLoading, isAuthenticated: !!user };
}

/**
 * Simpler hook that just gets the current user without redirecting
 */
export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadUser = async () => {
      const { data } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUser(data.session?.user ?? null);
    };

    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  return user;
}