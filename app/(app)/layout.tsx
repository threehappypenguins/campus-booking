'use client';

import { usePathname, useRouter } from 'next/navigation';
import { House, MapTrifold, CalendarCheck, Gear } from 'phosphor-react';
import Image from "next/image";
import { useAuth } from '@/app/hooks/useAuth';
import { clearSession } from '@/lib/auth';  

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth(); // Auto-redirects if not logged in

  const navItems = [
    { href: '/dashboard', label: 'Home', icon: House },
    { href: '/map', label: 'Map', icon: MapTrifold },
    { href: '/bookings', label: 'Bookings', icon: CalendarCheck },
    { href: '/settings', label: 'Settings', icon: Gear },
  ];

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  // Show loading state while checking authentication
  if (isLoading) {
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

  // Only render the full layout if authenticated
  return (
    <div className="min-h-screen flex flex-col">
      {/* Mobile Navigation - Top (Logo Only) */}
      <nav
        className="md:hidden bg-[#005daa] border-b border-[#334155] flex items-center justify-center px-6 py-4 shadow-sm"
      >
        <Image
          src="/logo.png"
          alt="Spacebook logo"
          width={200}
          height={53}
          priority
        />
      </nav>

      {/* Desktop Navigation - Top */}
      <nav
        className="bg-[#005daa] border-b border-[##334155] hidden md:flex items-center justify-between px-6 py-4 shadow-sm"
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Spacebook logo"
            width={200}
            height={53}
            priority
            className="flex items-center justify-center"
          />
        </div>

        {/* Nav Links */}
        <div className="flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <button
                type="button"
                key={item.href}
                onClick={() => !isActive && router.push(item.href)}
                className={`px-4 py-2 rounded-lg transition-all font-medium
    ${isActive
                    ? 'bg-white text-[#005daa] cursor-default'
                    : 'bg-transparent text-white cursor-pointer hover:bg-[#00a6d6] hover:shadow-md'
                  }
  `}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* User Info & Logout */}
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-sm text-gray-100">
            Logged in as: <span className="text-base font-semibold text-white">{user?.email}</span>
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="text-sm text-gray-100 font-medium transition-colors hover:underline mt-1 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="grow pb-20 md:pb-0 bg-color-bg-muted">
        {children}
      </main>

      {/* Mobile Navigation - Bottom */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 flex items-center justify-around py-3 shadow-lg bg-bg border-t border-border-mnav"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <button
              type="button"
              key={item.href}
              onClick={() => router.push(item.href)}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all min-w-17.5 ${isActive ? 'bg-(--color-primary)' : 'bg-transparent'}`}
            >
              <Icon
                size={24}
                weight={isActive ? 'fill' : 'regular'}
                color={isActive ? 'var(--color-bg)' : 'var(--color-text-muted)'}
              />
              <span
                className={`text-xs font-medium ${isActive ? 'text-bg' : 'text-(--color-text-muted)'}`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Desktop Footer */}
      <footer
        className="hidden md:block py-4 text-center text-sm bg-bg border-t border-border-mnav text-(--color-text-muted)"
      >
        © 2026 Spacebook. All rights reserved.
      </footer>
    </div>
  );
}