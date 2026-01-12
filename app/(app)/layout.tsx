'use client';

import { usePathname, useRouter } from 'next/navigation';
import { House, MapTrifold, CalendarCheck, Gear } from 'phosphor-react';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: '/dashboard', label: 'Home', icon: House },
    { href: '/available', label: 'Map', icon: MapTrifold },
    { href: '/bookings', label: 'Bookings', icon: CalendarCheck },
    { href: '/settings', label: 'Settings', icon: Gear },
  ];

  const handleLogout = () => {
    // Mock logout - redirect to landing page
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Desktop Navigation - Top */}
      <nav
        className="hidden md:flex items-center justify-between px-6 py-4 shadow-sm"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderBottom: `1px solid var(--color-border)`,
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <span className="text-white font-bold text-lg">RF</span>
          </div>
          <span className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
            RoomFlow
          </span>
        </div>

        {/* Nav Links */}
        <div className="flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <button
                key={item.href}
                onClick={() => !isActive && router.push(item.href)}
                className={`px-4 py-2 rounded-lg transition-all font-medium  ${
                  isActive ? 'cursor-default' : 'cursor-pointer hover:shadow-md'
                }`}
                style={{
                  backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                  color: isActive ? 'var(--color-bg)' : 'var(--color-text-muted)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* User Info & Logout */}
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Logged in as: <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>student@nscc.ca</span>
          </span>
          
          <button
            onClick={handleLogout}
            className="text-sm font-medium transition-colors hover:underline mt-1 cursor-pointer"
            style={{ color: 'var(--color-primary)' }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-grow pb-20 md:pb-0" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        {children}
      </main>

      {/* Mobile Navigation - Bottom */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 flex items-center justify-around py-3 shadow-lg"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderTop: `1px solid var(--color-border)`,
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all min-w-[70px]"
              style={{
                backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
              }}
            >
              <Icon
                size={24}
                weight={isActive ? 'fill' : 'regular'}
                color={isActive ? 'var(--color-bg)' : 'var(--color-text-muted)'}
              />
              <span
                className="text-xs font-medium"
                style={{
                  color: isActive ? 'var(--color-bg)' : 'var(--color-text-muted)',
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Desktop Footer */}
      <footer
        className="hidden md:block py-4 text-center text-sm"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderTop: `1px solid var(--color-border)`,
          color: 'var(--color-text-muted)',
        }}
      >
        © 2026 RoomFlow. All rights reserved.
      </footer>
    </div>
  );
}