// hooks/useAuth.ts - Custom hook for protecting routes

'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getCurrentUser, type UserSession } from '@/lib/auth';

/**
 * Hook to protect routes and get current user
 * Automatically redirects to login if not authenticated
 */
export function useAuth(options: { redirectIfNotAuth?: boolean } = {}) {
  const { redirectIfNotAuth = true } = options;
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const currentUser = getCurrentUser();
    
    if (!currentUser && redirectIfNotAuth) {
      // Redirect to login with return URL
      router.push(`/login?returnUrl=${encodeURIComponent(pathname)}`);
    } else {
      setUser(currentUser);
      setIsLoading(false);
    }
  }, [pathname, router, redirectIfNotAuth]);

  return { user, isLoading, isAuthenticated: !!user };
}

/**
 * Simpler hook that just gets the current user without redirecting
 */
export function useCurrentUser() {
  const [user, setUser] = useState<UserSession | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  return user;
}