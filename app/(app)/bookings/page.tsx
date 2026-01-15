'use client';

import { useEffect, useState } from 'react';
import { Calendar } from 'phosphor-react';
import type { Booking } from '@/app/api/bookings/route';
import BookingCard from '../components/BookingCard';
import InviteModal from '../components/InviteFriendModal';
import RoomMapModal from '../components/RoomMapModal';

interface BookingsData {
  upcoming: Booking[];
  past: Booking[];
}

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [bookings, setBookings] = useState<BookingsData>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);
  const isValidUuid = (value: string | null): value is string => (
    !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = typeof window !== 'undefined' ? sessionStorage.getItem('user_id') : null;
      const params = new URLSearchParams();
      if (isValidUuid(userId)) {
        params.set('userId', userId);
      }

      const queryString = params.toString();
      const response = await fetch(`/api/bookings${queryString ? `?${queryString}` : ''}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch bookings');
      }

      setBookings(data.data);
    } catch (err) {
      setError('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const handleSeeOnMapClick = (booking: Booking) => {
    const roomNumber = booking.room.room_number;
    setMapRoomId(roomNumber);
    setShowMapModal(true);
  };

  const handleInviteClick = (booking: Booking) => {
    const bookingDate = new Date(booking.start_time);
    const formattedDate = bookingDate.toISOString().split('T')[0];
    
    setSelectedBooking({
      roomId: booking.room.id,
      roomNumber: booking.room.room_number,
      date: formattedDate,
      startTime: formatTime(booking.start_time),
      endTime: formatTime(booking.end_time),
      wing: booking.room.wing?.name || 'Unknown',
      floor: booking.room.wing?.floor || 1
    });
    setShowInviteModal(true);
  };

  const handleCancel = async (booking: Booking) => {
    if (!confirm(`Are you sure you want to cancel your booking for ${booking.room.room_number}?`)) {
      return;
    }

    setBookings((prev) => ({
      upcoming: prev.upcoming.filter((b) => b.id !== booking.id),
      past: prev.past.filter((b) => b.id !== booking.id),
    }));

    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to cancel booking');
      }

      await fetchBookings();
    } catch (err) {
      await fetchBookings();
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    }
  };

  const now = new Date();
  const activeBookings = bookings.upcoming
    .filter((booking) => new Date(booking.start_time) <= now && new Date(booking.end_time) > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const upcomingBookings = bookings.upcoming
    .filter((booking) => new Date(booking.start_time) > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const upcomingCount = bookings.upcoming.length;
  const pastCount = bookings.past.length;

  return (
    <div className="flex flex-col" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Header */}
      <div className="p-4 pb-2">
        <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>
          My Bookings
        </h1>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              activeTab === 'upcoming'
                ? 'text-white'
                : 'text-gray-700'
            }`}
            style={
              activeTab === 'upcoming'
                ? { backgroundColor: 'var(--color-primary)' }
                : { color: 'var(--color-text)' }
            }
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              activeTab === 'past'
                ? 'text-white'
                : 'text-gray-700'
            }`}
            style={
              activeTab === 'past'
                ? { backgroundColor: 'var(--color-primary)' }
                : { color: 'var(--color-text)' }
            }
          >
            Past ({pastCount})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <p style={{ color: 'var(--color-text-muted)' }}>Loading bookings...</p>
          </div>
        ) : error ? (
          <div
            className="p-4 rounded-lg mb-4"
            style={{
              backgroundColor: '#fee',
              border: '1px solid #fcc',
              color: '#c33',
            }}
          >
            {error}
          </div>
        ) : activeTab === 'upcoming' && activeBookings.length === 0 && upcomingBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any upcoming bookings
            </p>
          </div>
        ) : activeTab === 'past' && bookings.past.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any past bookings
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {activeTab === 'upcoming' && activeBookings.length > 0 && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Active Now
                </h2>
                <div className="flex flex-wrap gap-3">
                  {activeBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      variant="active"
                      onSeeOnMap={handleSeeOnMapClick}
                      onInvite={handleInviteClick}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'upcoming' && upcomingBookings.length > 0 && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Upcoming
                </h2>
                <div className="flex flex-wrap gap-3">
                  {upcomingBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      variant="upcoming"
                      onSeeOnMap={handleSeeOnMapClick}
                      onInvite={handleInviteClick}
                      onCancel={handleCancel}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'past' && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Past
                </h2>
                <div className="flex flex-wrap gap-3">
                  {bookings.past.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      variant="past"
                      onSeeOnMap={handleSeeOnMapClick}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {selectedBooking && (
        <InviteModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          booking={selectedBooking}
        />
      )}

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