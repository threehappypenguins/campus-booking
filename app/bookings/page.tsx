'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar } from 'phosphor-react';
import type { Booking } from '@/app/api/bookings/route';
import BookingCard from '@/app/components/BookingCard';
import InviteModal from '@/app/components/InviteFriendModal';
import RoomMapModal from '@/app/components/RoomMapModal';
import { fetchWithAuth } from '@/lib/api';
import { BUILDING_HOURS } from '@/lib/types';

interface BookingsData {
  upcoming: Booking[];
  past: Booking[];
}

export default function BookingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'past' | 'cancelled'>('all');
  const [bookings, setBookings] = useState<BookingsData>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);
  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetchWithAuth('/api/bookings');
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
      bookingId: booking.id,
      roomId: booking.room.id,
      roomNumber: booking.room.room_number,
      date: formattedDate,
      startTime: formatTime(booking.start_time),
      endTime: formatTime(booking.end_time),
      startDateTime: booking.start_time,
      endDateTime: booking.end_time,
      wing: booking.room.wing?.name || 'Unknown',
      floor: booking.room.wing?.floor || 1
    });
    setShowInviteModal(true);
  };

  const handleCancel = async (booking: Booking) => {
    if (!confirm(`Are you sure you want to cancel your booking for ${booking.room.room_number}?`)) {
      return;
    }

    // Optimistically update the UI
    setBookings((prev) => ({
      upcoming: prev.upcoming.filter((b) => b.id !== booking.id),
      past: prev.past.filter((b) => b.id !== booking.id),
    }));

    try {
      const response = await fetchWithAuth(`/api/bookings/${booking.id}`, {
        method: 'PATCH',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to cancel booking');
      }

      // Refetch to ensure consistency
      await fetchBookings();
    } catch (err) {
      // Refetch on error to restore correct state
      await fetchBookings();
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    }
  };

  const handleCheckIn = async (booking: Booking) => {
    const isLeavingEarly = booking.status === 'checked-in';
    
    // Confirm before leaving early
    if (isLeavingEarly) {
      if (!confirm(`Are you sure you want to leave ${booking.room.room_number} early?`)) {
        return;
      }
    }
    
    // Optimistically update the UI immediately
    const newStatus = booking.status === 'checked-in' ? 'completed' : 'checked-in' as const;
    
    if (isLeavingEarly) {
      // If leaving early, move booking from upcoming to past
      setBookings((prev) => {
        const bookingToMove = prev.upcoming.find((b) => b.id === booking.id);
        if (bookingToMove) {
          const updatedBooking = { 
            ...bookingToMove, 
            status: 'completed' as const,
            end_time: new Date().toISOString() // Update end_time to now
          };
          return {
            upcoming: prev.upcoming.filter((b) => b.id !== booking.id),
            past: [...prev.past, updatedBooking],
          };
        }
        return prev;
      });
    } else {
      // If checking in, just update the status
      setBookings((prev) => ({
        upcoming: prev.upcoming.map((b) => 
          b.id === booking.id 
            ? { ...b, status: newStatus }
            : b
        ),
        past: prev.past,
      }));
    }

    try {
      const response = await fetchWithAuth(`/api/bookings/${booking.id}/checkin`, {
        method: 'PATCH',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to check in');
      }

      // Update with server response to ensure consistency
      if (data.data) {
        if (isLeavingEarly) {
          // Update the past booking with server data
          setBookings((prev) => ({
            upcoming: prev.upcoming,
            past: prev.past.map((b) => 
              b.id === booking.id 
                ? { ...b, status: data.data.status, end_time: data.data.end_time }
                : b
            ),
          }));
        } else {
          // Update the upcoming booking with server data
          setBookings((prev) => ({
            upcoming: prev.upcoming.map((b) => 
              b.id === booking.id 
                ? { ...b, status: data.data.status }
                : b
            ),
            past: prev.past,
          }));
        }
      }
    } catch (err) {
      // On error, revert the optimistic update and refetch to restore correct state
      await fetchBookings();
      setError(err instanceof Error ? err.message : 'Failed to check in');
    }
  };

  const handleReBook = (booking: Booking) => {
    const now = new Date();
    const currentDate = now.toISOString().split('T')[0];
    const dayOfWeek = now.getDay();
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    
    // Helper to add minutes to time string
    const addMinutes = (time: string, minutes: number): string => {
      const [hours, mins] = time.split(':').map(Number);
      const totalMinutes = hours * 60 + mins + minutes;
      const newHours = Math.floor(totalMinutes / 60);
      const newMins = totalMinutes % 60;
      return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
    };
    
    // Format time as HH:MM
    const formatTime = (hour: number, minute: number): string => {
      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    };
    
    let targetDate = currentDate;
    let startTime: string = '';
    let endTime: string = '';
    
    if (hours) {
      // Building is open today
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentTimeStr = formatTime(currentHour, currentMinute);
      
      // Round up to next 30-minute slot
      let nextHour = currentHour;
      let nextMinute = currentMinute;
      if (currentMinute > 30) {
        nextHour = (currentHour + 1) % 24;
        nextMinute = 0;
      } else if (currentMinute > 0) {
        nextMinute = 30;
      }
      
      const nextTimeStr = formatTime(nextHour, nextMinute);
      
      // Check if current time is within building hours
      if (currentTimeStr >= hours.start && currentTimeStr < hours.end) {
        // Within hours - use next 30-minute slot
        if (nextTimeStr < hours.end) {
          startTime = nextTimeStr;
          endTime = addMinutes(startTime, 60);
          
          // Ensure end time doesn't exceed building hours
          if (endTime > hours.end) {
            // Move to next day
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            targetDate = tomorrow.toISOString().split('T')[0];
            const tomorrowDayOfWeek = tomorrow.getDay();
            const tomorrowHours = BUILDING_HOURS.getHours(tomorrowDayOfWeek);
            
            if (tomorrowHours) {
              startTime = tomorrowHours.start;
              endTime = addMinutes(startTime, 60);
            } else {
              // Building closed tomorrow, find next open day
              for (let i = 2; i <= 7; i++) {
                const futureDate = new Date(now);
                futureDate.setDate(futureDate.getDate() + i);
                const futureDayOfWeek = futureDate.getDay();
                const futureHours = BUILDING_HOURS.getHours(futureDayOfWeek);
                if (futureHours) {
                  targetDate = futureDate.toISOString().split('T')[0];
                  startTime = futureHours.start;
                  endTime = addMinutes(startTime, 60);
                  break;
                }
              }
            }
          }
        } else {
          // Past building hours - move to next day
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          targetDate = tomorrow.toISOString().split('T')[0];
          const tomorrowDayOfWeek = tomorrow.getDay();
          const tomorrowHours = BUILDING_HOURS.getHours(tomorrowDayOfWeek);
          
          if (tomorrowHours) {
            startTime = tomorrowHours.start;
            endTime = addMinutes(startTime, 60);
          } else {
            // Building closed tomorrow, find next open day
            for (let i = 2; i <= 7; i++) {
              const futureDate = new Date(now);
              futureDate.setDate(futureDate.getDate() + i);
              const futureDayOfWeek = futureDate.getDay();
              const futureHours = BUILDING_HOURS.getHours(futureDayOfWeek);
              if (futureHours) {
                targetDate = futureDate.toISOString().split('T')[0];
                startTime = futureHours.start;
                endTime = addMinutes(startTime, 60);
                break;
              }
            }
          }
        }
      } else {
        // Before building opens or after it closes - use opening time
        if (currentTimeStr < hours.start) {
          // Before opening - use today's opening time
          startTime = hours.start;
          endTime = addMinutes(startTime, 60);
        } else {
          // After closing - move to next day
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          targetDate = tomorrow.toISOString().split('T')[0];
          const tomorrowDayOfWeek = tomorrow.getDay();
          const tomorrowHours = BUILDING_HOURS.getHours(tomorrowDayOfWeek);
          
          if (tomorrowHours) {
            startTime = tomorrowHours.start;
            endTime = addMinutes(startTime, 60);
          } else {
            // Building closed tomorrow, find next open day
            for (let i = 2; i <= 7; i++) {
              const futureDate = new Date(now);
              futureDate.setDate(futureDate.getDate() + i);
              const futureDayOfWeek = futureDate.getDay();
              const futureHours = BUILDING_HOURS.getHours(futureDayOfWeek);
              if (futureHours) {
                targetDate = futureDate.toISOString().split('T')[0];
                startTime = futureHours.start;
                endTime = addMinutes(startTime, 60);
                break;
              }
            }
          }
        }
      }
    } else {
      // Building closed today - find next open day
      for (let i = 1; i <= 7; i++) {
        const futureDate = new Date(now);
        futureDate.setDate(futureDate.getDate() + i);
        const futureDayOfWeek = futureDate.getDay();
        const futureHours = BUILDING_HOURS.getHours(futureDayOfWeek);
        if (futureHours) {
          targetDate = futureDate.toISOString().split('T')[0];
          startTime = futureHours.start;
          endTime = addMinutes(startTime, 60);
          break;
        }
      }
    }
    
    // Ensure we have valid times before navigating
    if (!startTime || !endTime) {
      console.error('Could not determine valid booking time');
      return;
    }
    
    // Navigate to book page with room ID and calculated date/time
    router.push(`/book?roomId=${booking.room.id}&date=${targetDate}&startTime=${startTime}&endTime=${endTime}`);
  };

  const handleReBookCancelled = (booking: Booking) => {
    const bookingDate = new Date(booking.start_time).toISOString().split('T')[0];
    const startTime = new Date(booking.start_time).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const endTime = new Date(booking.end_time).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    router.push(
      `/book?roomId=${booking.room.id}&date=${bookingDate}&startTime=${startTime}&endTime=${endTime}&cancelId=${booking.id}`
    );
  };

  const handleDeleteCancelled = async (booking: Booking) => {
    if (!confirm(`Delete cancelled booking for ${booking.room.room_number}? This cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetchWithAuth(`/api/bookings/${booking.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete booking');
      }

      await fetchBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete booking');
    }
  };

  const now = new Date();
  const activeBookings = bookings.upcoming
    .filter((booking) => (booking.status === 'active' || booking.status === 'checked-in') && new Date(booking.start_time) <= now && new Date(booking.end_time) > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const upcomingBookings = bookings.upcoming
    .filter((booking) => {
      if (booking.status === 'active' || booking.status === 'checked-in') {
        return new Date(booking.start_time) > now;
      }
      return true;
    })
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const cancelledBookings = [...bookings.upcoming, ...bookings.past]
    .filter((booking) => booking.status === 'cancelled')
    .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
  const upcomingNonCancelled = upcomingBookings.filter((booking) => booking.status !== 'cancelled');
  const pastNonCancelled = bookings.past.filter((booking) => booking.status !== 'cancelled');
  const allBookingsCount = bookings.upcoming.length + bookings.past.length;
  const upcomingCount = upcomingNonCancelled.length; // Only future bookings, not including active
  const pastCount = pastNonCancelled.length;
  const cancelledCount = cancelledBookings.length;

  return (
    <div className="flex flex-col" style={{ backgroundColor: 'var(--color-bg-muted)', margin: -1 }}>
      {/* Header */}
      <div className="p-4 md:px-8 lg:px-20 xl:px-32 pb-2">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>
            My Bookings
          </h1>

          {/* Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('all')}
              className="px-4 py-2 rounded-lg font-semibold transition"
              style={
                activeTab === 'all'
                  ? { backgroundColor: 'var(--color-primary)', color: 'white' }
                  : { backgroundColor: 'transparent', color: 'var(--color-text)' }
              }
            >
              All ({allBookingsCount})
            </button>
            <button
              onClick={() => setActiveTab('upcoming')}
              className="px-4 py-2 rounded-lg font-semibold transition"
              style={
                activeTab === 'upcoming'
                  ? { backgroundColor: 'var(--color-primary)', color: 'white' }
                  : { backgroundColor: 'transparent', color: 'var(--color-text)' }
              }
            >
              Upcoming ({upcomingCount})
            </button>
            <button
              onClick={() => setActiveTab('past')}
              className="px-4 py-2 rounded-lg font-semibold transition"
              style={
                activeTab === 'past'
                  ? { backgroundColor: 'var(--color-primary)', color: 'white' }
                  : { backgroundColor: 'transparent', color: 'var(--color-text)' }
              }
            >
              Past ({pastCount})
            </button>
            <button
              onClick={() => setActiveTab('cancelled')}
              className="px-4 py-2 rounded-lg font-semibold transition"
              style={
                activeTab === 'cancelled'
                  ? { backgroundColor: 'var(--color-primary)', color: 'white' }
                  : { backgroundColor: 'transparent', color: 'var(--color-text)' }
              }
            >
              Cancelled ({cancelledCount})
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 md:px-8 lg:px-20 xl:px-32">
        <div className="mx-auto max-w-6xl">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <p style={{ color: 'var(--color-text-muted)' }}>Loading bookings...</p>
          </div>
        ) : error ? (
          <div
            className="p-4 rounded-lg mb-4 border"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'var(--color-error)',
              color: 'var(--color-error)',
            }}
          >
            {error}
          </div>
        ) : activeTab === 'all' && activeBookings.length === 0 && upcomingNonCancelled.length === 0 && cancelledBookings.length === 0 && pastNonCancelled.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any bookings
            </p>
          </div>
        ) : activeTab === 'upcoming' && upcomingNonCancelled.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any upcoming bookings
            </p>
          </div>
        ) : activeTab === 'past' && pastNonCancelled.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any past bookings
            </p>
          </div>
        ) : activeTab === 'cancelled' && cancelledBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              You don't have any cancelled bookings
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* All Tab - Show all sections */}
            {activeTab === 'all' && (
              <>
                {activeBookings.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                      Active Now
                    </h2>
                    <div 
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                      }}
                    >
                      {activeBookings.map((booking) => (
                        <BookingCard
                          key={booking.id}
                          booking={booking}
                          variant="active"
                          onSeeOnMap={handleSeeOnMapClick}
                          onInvite={handleInviteClick}
                          onCheckIn={handleCheckIn}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {upcomingNonCancelled.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                      Upcoming
                    </h2>
                    <div 
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                      }}
                    >
                      {upcomingNonCancelled.map((booking) => (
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

                {pastNonCancelled.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                      Past
                    </h2>
                    <div 
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                      }}
                    >
                      {pastNonCancelled.map((booking) => (
                        <BookingCard
                          key={booking.id}
                          booking={booking}
                          variant="past"
                          onSeeOnMap={handleSeeOnMapClick}
                          onReBook={handleReBook}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {cancelledBookings.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                      Cancelled
                    </h2>
                    <div 
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                      }}
                    >
                      {cancelledBookings.map((booking) => (
                        <BookingCard
                          key={booking.id}
                          booking={booking}
                          variant="cancelled"
                          onSeeOnMap={handleSeeOnMapClick}
                          onReBook={booking.can_rebook ? handleReBookCancelled : undefined}
                          onDelete={handleDeleteCancelled}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Upcoming Tab - Only future bookings (no active) */}
            {activeTab === 'upcoming' && upcomingNonCancelled.length > 0 && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Upcoming
                </h2>
                <div 
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                  }}
                >
                  {upcomingNonCancelled.map((booking) => (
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

            {/* Past Tab */}
            {activeTab === 'past' && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Past
                </h2>
                <div 
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                  }}
                >
                  {pastNonCancelled.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      variant="past"
                      onSeeOnMap={handleSeeOnMapClick}
                      onReBook={handleReBook}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Cancelled Tab */}
            {activeTab === 'cancelled' && cancelledBookings.length > 0 && (
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--color-text)' }}>
                  Cancelled
                </h2>
                <div 
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                  }}
                >
                  {cancelledBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      variant="cancelled"
                      onSeeOnMap={handleSeeOnMapClick}
                      onReBook={booking.can_rebook ? handleReBookCancelled : undefined}
                      onDelete={handleDeleteCancelled}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        </div>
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

