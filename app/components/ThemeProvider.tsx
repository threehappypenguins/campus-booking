'use client';

import { useEffect } from 'react';
import { useTheme } from '@/app/hooks/useTheme';

/**
 * ThemeProvider component that initializes theme on app load
 * This prevents flash of wrong theme before React hydration
 */
export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();

  // This component just ensures theme is initialized
  // The actual theme application happens in the useTheme hook
  useEffect(() => {
    // Theme is already applied by useTheme hook
    // This is just here to ensure the hook runs
  }, [theme]);

  return <>{children}</>;
}
