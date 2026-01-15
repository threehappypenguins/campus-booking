'use client';

import { useState, useEffect, useRef } from 'react';
import { Calendar, Clock, MapPin, DotsThreeVertical, Pencil, X, Users, Book, PaperPlaneTilt, UserPlus, Check } from 'phosphor-react';
import { useRouter } from 'next/navigation';
import { Booking } from '@/app/api/bookings/route';
import InviteModal from '../components/InviteFriendModal';

interface BookingsData {
  upcoming: Booking[];
  past: Booking[];
}

export default function BookingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [bookings, setBookings] = useState<BookingsData>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId && menuRefs.current[openMenuId]) {
        const menuElement = menuRefs.current[openMenuId];
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setOpenMenuId(null);
        }
      }
    };

    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMenuId]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get user ID from sessionStorage
      const userId = typeof window !== 'undefined' ? sessionStorage.getItem('user_id') : null;
      
      if (!userId) {
        setError('Please log in to view your bookings');
        setLoading(false);
        return;
      }

      const response = await fetch(`/api/bookings?userId=${encodeURIComponent(userId)}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch bookings');
      }

      setBookings(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const day = date.getDate();
    return { month, day };
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const calculateDuration = (startTime: string, endTime: string) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 1) {
      return `${Math.round(diffHours * 60)} minutes`;
    } else if (diffHours === 1) {
      return '1 hour';
    } else {
      return `${diffHours.toFixed(1)} hours`;
    }
  };

  const getBookingTypeLabel = (bookingType?: string): string => {
    return bookingType === 'entire_room' ? 'Full Room' : 'Workstation';
  };

  const getCategoryLabel = (category?: string): string => {
    if (!category) return 'Room';
    const categoryMap: { [key: string]: string } = {
      'classroom': 'Classroom',
      'lab': 'Lab',
      'study_space': 'Study Space',
      'office': 'Office',
      'washroom': 'Washroom'
    };
    return categoryMap[category] || category.charAt(0).toUpperCase() + category.slice(1);
  };

  const handleSeeOnMapClick = (booking: Booking) => {
    const roomNumber = booking.room.room_number;
    router.push(`/locate-room?room=${encodeURIComponent(roomNumber)}`);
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

  const handleMenuToggle = (bookingId: string) => {
    setOpenMenuId(openMenuId === bookingId ? null : bookingId);
  };

  const handleEdit = (booking: Booking) => {
    setOpenMenuId(null);
    // TODO: Navigate to edit page or open edit modal
    console.log('Edit booking:', booking);
    alert(`Edit booking: ${booking.room.room_number}\nThis feature will be implemented soon.`);
  };

  const handleCancel = async (booking: Booking) => {
    setOpenMenuId(null);
    
    if (!confirm(`Are you sure you want to cancel your booking for ${booking.room.room_number}?`)) {
      return;
    }

    // Optimistically remove from UI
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

      // Refresh bookings list to ensure consistency
      await fetchBookings();
    } catch (err) {
      // Revert optimistic update on error
      await fetchBookings();
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    }
  };

  const currentBookings = activeTab === 'upcoming' ? bookings.upcoming : bookings.past;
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
        ) : currentBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar size={48} weight="light" style={{ color: 'var(--color-text-muted)' }} />
            <p className="mt-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
              {activeTab === 'upcoming'
                ? "You don't have any upcoming bookings"
                : "You don't have any past bookings"}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {currentBookings.map((booking) => {
              const { month, day } = formatDate(booking.start_time);
              const startTime = formatTime(booking.start_time);
              const endTime = formatTime(booking.end_time);
              const bookingDate = new Date(booking.start_time);
              const duration = calculateDuration(booking.start_time, booking.end_time);
              const bookingTypeLabel = getBookingTypeLabel(booking.booking_type);
              const categoryLabel = getCategoryLabel(booking.room.category);
              const workstationsBooked = booking.workstations_booked || 0;
              const capacity = booking.room.capacity || 0;
              const wingName = booking.room.wing?.name || 'Unknown';
              const floor = booking.room.wing?.floor || 'Unknown';
              
              // Determine if this booking is currently active (for upcoming tab)
              const now = new Date();
              const startDateTime = new Date(booking.start_time);
              const endDateTime = new Date(booking.end_time);
              const isActive = activeTab === 'upcoming' && startDateTime <= now && endDateTime > now;
              const headerColor = isActive ? 'var(--color-success)' : 'var(--color-primary)';
              const headerText = isActive ? 'ACTIVE NOW' : activeTab === 'upcoming' ? 'UPCOMING' : 'PAST';

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl shadow-md overflow-hidden flex-1 min-w-[340px] max-w-full relative"
                  style={{
                    backgroundColor: 'var(--color-bg)'
                  }}
                >
                  {/* Colored header */}
                  <div
                    className="px-4 py-1.5 flex items-center justify-between text-white font-bold"
                    style={{ backgroundColor: headerColor }}
                  >
                    <span>{headerText}</span>
                    <span>{bookingDate.toLocaleDateString('en-CA')}</span>
                  </div>

                  {/* Menu button (absolute positioned) */}
                  <div className="absolute top-3 right-3 z-10" ref={(el) => { menuRefs.current[booking.id] = el; }}>
                    <button
                      onClick={() => handleMenuToggle(booking.id)}
                      className="p-1 rounded transition"
                      style={{ 
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        color: 'white'
                      }}
                    >
                      <DotsThreeVertical size={20} weight="bold" />
                    </button>
                    
                    {/* Dropdown Menu */}
                    {openMenuId === booking.id && (
                      <div
                        className="absolute right-0 mt-1 w-40 rounded-lg shadow-lg z-20 py-1"
                        style={{
                          backgroundColor: 'var(--color-bg)',
                          border: '1px solid var(--color-border)',
                        }}
                      >
                        {activeTab === 'upcoming' && (
                          <>
                            <button
                              onClick={() => handleEdit(booking)}
                              className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-gray-100 transition"
                              style={{ color: 'var(--color-text)' }}
                            >
                              <Pencil size={16} weight="regular" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleCancel(booking)}
                              className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-gray-100 transition"
                              style={{ color: 'var(--color-error)' }}
                            >
                              <X size={16} weight="regular" />
                              <span>Cancel</span>
                            </button>
                          </>
                        )}
                        {activeTab === 'past' && (
                          <button
                            onClick={() => handleEdit(booking)}
                            className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-gray-100 transition"
                            style={{ color: 'var(--color-text)' }}
                          >
                            <Pencil size={16} weight="regular" />
                            <span>View Details</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-3">
                    <div className="flex gap-3 mb-2">
                      {/* Icon/Date Box */}
                      {isActive ? (
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: 'var(--color-bg-muted)' }}
                        >
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: 'var(--color-success)' }}
                          >
                            <span className="exclamation-pulse" style={{
                              color: 'white',
                              fontSize: '32px',
                              fontWeight: 'bold',
                              lineHeight: '1'
                            }}>
                              !
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="flex-shrink-0 rounded-lg flex flex-col items-center justify-center"
                          style={{
                            backgroundColor: 'var(--color-primary)',
                            width: '48px',
                            height: '48px',
                            minWidth: '48px',
                            minHeight: '48px',
                            maxWidth: '48px',
                            maxHeight: '48px'
                          }}
                        >
                          <div className="text-xs font-bold" style={{ color: 'white' }}>
                            {month}
                          </div>
                          <div className="text-xl font-bold" style={{ color: 'white', lineHeight: '1' }}>
                            {day}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex-1">
                        <h3 className="font-bold text-lg mb-1" style={{ color: 'var(--color-text)' }}>
                          {booking.room.room_number}
                        </h3>
                        <div className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                          <MapPin size={14} weight="fill" />
                          <span>IT Campus • {wingName} • Floor {floor}</span>
                        </div>
                        <span
                          className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: '#FFF4E6',
                            color: '#E67E00',
                          }}
                        >
                          {bookingTypeLabel}
                        </span>
                      </div>
                    </div>

                    {/* Time and Duration Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }} className="mb-2">
                      <div>
                        <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          Time
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                          {startTime} - {endTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          Duration
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                          {duration}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          Capacity
                        </div>
                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                          <Users size={14} weight="fill" />
                          {capacity > 0 ? `${workstationsBooked}/${capacity} booked` : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          Room Type
                        </div>
                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                          <Book size={14} weight="fill" />
                          {categoryLabel}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
                      <button
                        onClick={() => handleSeeOnMapClick(booking)}
                        className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                        style={{
                          backgroundColor: 'var(--color-bg-muted)',
                          color: 'var(--color-text)',
                          border: '1px solid var(--color-border)',
                        }}
                      >
                        <PaperPlaneTilt size={16} weight="regular" />
                        See on Map
                      </button>
                      {activeTab === 'upcoming' && (
                        <button
                          onClick={() => handleInviteClick(booking)}
                          className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                          style={{
                            backgroundColor: 'var(--color-bg-muted)',
                            color: 'var(--color-text)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          <UserPlus size={16} weight="regular" />
                          Invite Friend
                        </button>
                      )}
                      {activeTab === 'past' && (
                        <div></div>
                      )}
                    </div>

                    {/* Action Button - Check In or Cancel */}
                    {activeTab === 'upcoming' && (
                      isActive ? (
                        <button
                          onClick={() => {
                            // Handle check in
                          }}
                          className="w-full py-3 rounded-xl font-bold text-white transition flex items-center justify-center gap-2"
                          style={{ backgroundColor: 'var(--color-success)' }}
                        >
                          <Check size={20} weight="bold" />
                          Check In Now
                        </button>
                      ) : (
                        <button
                          onClick={() => handleCancel(booking)}
                          className="w-full py-3 rounded-xl font-bold text-white transition"
                          style={{ backgroundColor: 'var(--color-error)' }}
                        >
                          Cancel Booking
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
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
    </div>
  );
}