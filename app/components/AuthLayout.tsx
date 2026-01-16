'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/app/hooks/useAuth';
import AppShell from '@/app/components/AppShell';

const PUBLIC_ROUTES = ['/', '/login', '/share/booking'];

interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  const pathname = usePathname() ?? '';
  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const { user, isLoading } = useAuth({ redirectIfNotAuth: !isPublicRoute });

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (isLoading || !user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--color-bg-muted)' }}
      >
        <div className="text-center">
          <div
            className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin mx-auto mb-4"
            style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }}
          />
          <p style={{ color: 'var(--color-text-muted)' }}>Loading...</p>
        </div>
      </div>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
