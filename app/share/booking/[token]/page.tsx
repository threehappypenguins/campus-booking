'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';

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

export default function SharedBookingPage() {
  const params = useParams<{ token?: string | string[] }>();
  const pathname = usePathname();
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
    </div>
  );
}
