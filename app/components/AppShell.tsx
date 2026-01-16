'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { House, MapTrifold, CalendarCheck, Gear } from 'phosphor-react';
import Image from 'next/image';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import ChatbotWidget from '@/app/components/ChatbotWidget';
import RoomMapModal from '@/app/components/RoomMapModal';
import { useTheme } from '@/app/hooks/useTheme';

interface AppShellProps {
  user: User;
  children: React.ReactNode;
}

export default function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const { isDark } = useTheme();

  const navItems = [
    { href: '/dashboard', label: 'Home', icon: House },
    { href: '/map', label: 'Map', icon: MapTrifold },
    { href: '/bookings', label: 'Bookings', icon: CalendarCheck },
    { href: '/settings', label: 'Settings', icon: Gear },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ roomId?: string }>;
      if (!custom.detail?.roomId) return;
      setMapRoomId(custom.detail.roomId);
      setShowMapModal(true);
    };

    window.addEventListener('spacebook:open-room-map', handler);
    return () => window.removeEventListener('spacebook:open-room-map', handler);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Mobile Navigation - Top (Logo Only) */}
      <nav 
        className="md:hidden border-b flex items-center justify-center px-6 py-4 shadow-sm"
        style={{
          backgroundColor: isDark ? '#004477' : 'var(--color-primary)',
          borderColor: 'var(--color-border)',
        }}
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
        className="border-b hidden md:flex items-center justify-between px-6 py-4 shadow-sm"
        style={{
          backgroundColor: isDark ? '#004477' : 'var(--color-primary)',
          borderColor: 'var(--color-border)',
        }}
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
                className="px-4 py-2 rounded-lg transition-all font-medium"
                style={{
                  backgroundColor: isActive ? '#1e293b  ' : 'transparent',
                  color: isActive ? '#ffffff' : '#ffffff',
                  cursor: isActive ? 'default' : 'pointer',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'var(--color-accent)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* User Info & Logout */}
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-sm" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
            Logged in as: <span className="text-base font-semibold text-white">{user.email}</span>
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="text-sm font-medium transition-colors hover:underline mt-1 cursor-pointer"
            style={{ color: 'rgba(255, 255, 255, 0.9)' }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main 
        className="grow pb-20 md:pb-0"
        style={{ backgroundColor: 'var(--color-bg-muted)' }}
      >
        {children}
      </main>

      {/* Mobile Navigation - Bottom */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 flex items-center justify-around py-3 shadow-lg bg-bg border-t border-border-mnav">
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
      <footer className="hidden md:block py-4 text-center text-sm border-t border-border-mnav text-(--color-text-muted)" style={{ backgroundColor: 'var(--color-bg)' }}>
        © 2026 Spacebook. All rights reserved.
      </footer>

      <ChatbotWidget />

      {mapRoomId && (
        <RoomMapModal
          isOpen={showMapModal}
          onClose={() => {
            setShowMapModal(false);
            setMapRoomId(null);
          }}
          roomId={mapRoomId}
        />
      )}
    </div>
  );
}
