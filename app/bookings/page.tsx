'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, DotsThreeVertical, House, MapTrifold, Bookmark, Gear, Pencil, X } from 'phosphor-react';
import { Booking } from '@/app/api/bookings/route';

interface BookingsData {
  upcoming: Booking[];
  past: Booking[];
}

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [bookings, setBookings] = useState<BookingsData>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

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
      // TODO: Add userId parameter when authentication is implemented
      const response = await fetch('/api/bookings');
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

  const getBuildingName = (wing: { name: string } | null) => {
    if (!wing) return 'IT Campus';
    // Extract building name from wing (e.g., "D-Wing" -> "IT Campus")
    return 'IT Campus';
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
    <main
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--color-bg)',
      }}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 p-4 pb-2" style={{ backgroundColor: 'var(--color-bg)' }}>
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => window.history.back()}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            style={{ color: 'var(--color-text)' }}
          >
            <ArrowLeft size={24} weight="bold" />
          </button>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            My Bookings
          </h1>
        </div>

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
      <div className="flex-1 p-4 pb-20">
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
          <div className="space-y-4">
            {currentBookings.map((booking) => {
              const { month, day } = formatDate(booking.start_time);
              const startTime = formatTime(booking.start_time);
              const duration = calculateDuration(booking.start_time, booking.end_time);
              const building = getBuildingName(booking.room.wing);

              return (
                <div
                  key={booking.id}
                  className="p-4 rounded-xl shadow-sm"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div className="flex gap-4">
                    {/* Date Indicator */}
                    <div
                      className="shrink-0 w-16 h-16 rounded-lg flex flex-col items-center justify-center text-white font-bold"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      <div className="text-xs leading-tight">{month}</div>
                      <div className="text-2xl leading-none">{day}</div>
                    </div>

                    {/* Booking Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2 relative">
                        <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)' }}>
                          {booking.room.room_number}
                        </h3>
                        <div className="relative" ref={(el) => { menuRefs.current[booking.id] = el; }}>
                          <button
                            onClick={() => handleMenuToggle(booking.id)}
                            className="p-1 rounded hover:bg-gray-100 transition"
                            style={{ color: 'var(--color-text-muted)' }}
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
                      </div>

                      <div className="space-y-1 mb-3">
                        <div className="flex items-center gap-1.5 text-sm">
                          <MapPin size={14} weight="fill" style={{ color: 'var(--color-text-muted)' }} />
                          <span style={{ color: 'var(--color-text-muted)' }}>{building}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm">
                          <Clock size={14} weight="fill" style={{ color: 'var(--color-text-muted)' }} />
                          <span style={{ color: 'var(--color-text-muted)' }}>
                            {startTime} • {duration}
                          </span>
                        </div>
                      </div>

                      {/* Status Tags */}
                      <div className="flex gap-2 flex-wrap">
                        <span
                          className="px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1"
                          style={{
                            backgroundColor: 'var(--color-primary-light)',
                            color: 'var(--color-primary-dark)',
                          }}
                        >
                          <Calendar size={12} weight="fill" />
                          {activeTab === 'upcoming' ? 'Upcoming' : 'Past'}
                        </span>
                        <span
                          className="px-2.5 py-1 rounded-full text-xs font-medium"
                          style={{
                            backgroundColor: 'var(--color-primary-light)',
                            color: 'var(--color-primary-dark)',
                          }}
                        >
                          Full Room
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 border-t flex items-center justify-around py-2"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderColor: 'var(--color-border)',
        }}
      >
        <a
          href="/"
          className="flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <House size={24} weight="regular" />
          <span className="text-xs">Home</span>
        </a>
        <a
          href="/map"
          className="flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <MapTrifold size={24} weight="regular" />
          <span className="text-xs">Map</span>
        </a>
        <a
          href="/bookings"
          className="flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition"
          style={{ color: 'var(--color-primary)' }}
        >
          <Bookmark size={24} weight="fill" />
          <span className="text-xs font-semibold">Bookings</span>
        </a>
        <a
          href="/settings"
          className="flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <Gear size={24} weight="regular" />
          <span className="text-xs">Settings</span>
        </a>
      </nav>
    </main>
  );
}
