'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useCurrentUser } from '@/app/hooks/useAuth';
import { fetchWithAuth } from '@/lib/api';

type SharedBooking = {
  booking_id: string;
  status: string;
  booking_type: string;
  start_time: string;
  end_time: string;
  room_id: string;
  room_number: string;
  category: string;
  workstations: number | null;
  has_projector: boolean;
  is_accessible: boolean;
  wing_name: string | null;
  wing_floor: number | null;
};

type AvailabilityData = {
  availableSpaces: number;
  workstations: number;
  hasUserConflict?: boolean;
  userConflictMessage?: string;
};

export default function SharedBookingPage() {
  const router = useRouter();
  const user = useCurrentUser();
  const params = useParams<{ token?: string | string[] }>();
  const pathname = usePathname() ?? '';
  const token = useMemo(() => {
    const rawToken = params?.token;
    if (typeof rawToken === 'string' && rawToken) {
      return rawToken;
    }
    const pathToken = pathname?.split('/share/booking/')[1];
    return pathToken || '';
  }, [params, pathname]);
  const [booking, setBooking] = useState<SharedBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<AvailabilityData | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const availabilityParams = useMemo(() => {
    if (!booking) return null;
    const start = new Date(booking.start_time);
    const end = new Date(booking.end_time);
    const date = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(
      start.getDate()
    ).padStart(2, '0')}`;
    const startTime = `${String(start.getHours()).padStart(2, '0')}:${String(
      start.getMinutes()
    ).padStart(2, '0')}`;
    const endTime = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(
      2,
      '0'
    )}`;
    return { date, startTime, endTime };
  }, [booking]);

  useEffect(() => {
    if (!token) {
      setError('Invalid share link.');
      setLoading(false);
      return;
    }

    const loadBooking = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/booking-shares/${token}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data?.message || 'Failed to load shared booking');
        }

        setBooking(data.data);
      } catch (err: any) {
        setError(err.message || 'Failed to load shared booking');
      } finally {
        setLoading(false);
      }
    };

    loadBooking();
  }, [token]);

  useEffect(() => {
    if (!booking || !availabilityParams || !user) {
      return;
    }

    let intervalId: NodeJS.Timeout | undefined;

    const loadAvailability = async () => {
      try {
        setAvailabilityLoading(true);
        const params = new URLSearchParams({
          roomId: booking.room_id,
          date: availabilityParams.date,
          startTime: availabilityParams.startTime,
          endTime: availabilityParams.endTime,
        });
        const res = await fetchWithAuth(`/api/bookings/check-availability?${params.toString()}`);
        const data = await res.json();
        if (res.ok && data?.data) {
          setAvailability({
            availableSpaces: data.data.availableSpaces ?? 0,
            workstations: data.data.workstations ?? 0,
            hasUserConflict: data.data.hasUserConflict ?? false,
            userConflictMessage: data.data.userConflictMessage ?? undefined,
          });
        }
      } finally {
        setAvailabilityLoading(false);
      }
    };

    loadAvailability();
    intervalId = setInterval(loadAvailability, 30000);

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [availabilityParams, booking, user]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const handleReserve = () => {
    if (!booking || !availabilityParams) {
      return;
    }
    const params = new URLSearchParams({
      roomId: booking.room_id,
      date: availabilityParams.date,
      startTime: availabilityParams.startTime,
      endTime: availabilityParams.endTime,
    });
    const reserveUrl = `/book?${params.toString()}`;
    if (!user) {
      router.push(`/login?returnUrl=${encodeURIComponent(reserveUrl)}`);
      return;
    }
    router.push(reserveUrl);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <p style={{ color: 'var(--color-text-muted)' }}>Loading booking...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <h1 className="text-2xl font-bold mb-3" style={{ color: 'var(--color-text)' }}>
          Shared booking not available
        </h1>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {error || 'This share link is invalid or has expired.'}
        </p>
      </div>
    );
  }

  const roomHasWorkstations = (booking.workstations ?? 0) > 0;
  const hasUserConflict = availability?.hasUserConflict ?? false;
  const hasAvailableWorkstations =
    availability === null ? true : (availability?.availableSpaces ?? 0) > 0;

  return (
    <div className="max-w-2xl mx-auto p-8 space-y-6">
      <div className="p-5 rounded-xl" style={{ backgroundColor: 'var(--color-surface)' }}>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>
          {booking.room_number}
        </h1>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {booking.wing_name ? `${booking.wing_name}, ` : ''}Floor{' '}
          {booking.wing_floor ?? 'N/A'}
        </p>
      </div>

      <div className="p-5 rounded-xl" style={{ backgroundColor: 'var(--color-surface)' }}>
        <div className="text-sm uppercase tracking-wide mb-2" style={{ color: 'var(--color-text-muted)' }}>
          Booking Details
        </div>
        <p style={{ color: 'var(--color-text)' }}>
          {formatDate(booking.start_time)}
        </p>
        <p style={{ color: 'var(--color-text)' }}>
          {formatTime(booking.start_time)} - {formatTime(booking.end_time)}
        </p>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Type: {booking.booking_type}
        </p>
      </div>

      <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        <p style={{ color: 'var(--color-text-muted)' }}>
          This is a read-only shared booking. You cannot edit or cancel it.
        </p>
      </div>

      {availabilityLoading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Checking availability...</p>
      ) : hasUserConflict ? (
        <div
          className="p-4 rounded-lg border"
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.4)',
            color: 'var(--color-text)',
          }}
        >
          {availability?.userConflictMessage ||
            'You already have a booking during this time.'}
        </div>
      ) : roomHasWorkstations && hasAvailableWorkstations ? (
        <button
          onClick={handleReserve}
          className="w-full py-3 px-4 rounded-lg font-semibold transition hover:opacity-90"
          style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
        >
          Reserve Workstation
        </button>
      ) : roomHasWorkstations && availability ? (
        <div
          className="p-4 rounded-lg border"
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.4)',
            color: 'var(--color-text)',
          }}
        >
          All workstations are booked for this time. None are available right now.
        </div>
      ) : null}
    </div>
  );
}
