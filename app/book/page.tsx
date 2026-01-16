'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CalendarBlank, Clock, MapPin, Users, CheckCircle, XCircle, Lock, MapTrifold } from 'phosphor-react';
import { supabase } from '@/lib/supabase';
import { fetchWithAuth } from '@/lib/api';
import { BUILDING_HOURS } from '@/lib/types';
import { getDayOfWeek } from '@/lib/availability';
import RoomMapModal from '@/app/components/RoomMapModal';
import CheckInModal from '@/app/components/CheckInModal';

interface RoomDetails {
  id: string;
  room_number: string;
  workstations: number | null;
  category: string;
  has_projector: boolean;
  is_accessible: boolean;
  wing: {
    name: string;
    floor: number;
  } | null;
}

interface AvailabilityData {
  canBookSpace: boolean;
  canBookPrivate: boolean;
  workstations: number;
  availableSpaces: number;
  hasAnyBookings: boolean;
  hasClassConflict?: boolean;
  classConflictMessage?: string;
  hasUserConflict?: boolean;
  userConflictMessage?: string;
}

function NewBookingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  
  // Support both roomId (UUID) and room (room number) parameters
  const roomIdParam = safeSearchParams.get('roomId') || '';
  const roomNumberParam = safeSearchParams.get('room') || '';
  const dateParam = safeSearchParams.get('date') || '';
  const startTimeParam = safeSearchParams.get('startTime') || '';
  const endTimeParam = safeSearchParams.get('endTime') || '';
  const cancelIdParam = safeSearchParams.get('cancelId') || '';

  const [roomId, setRoomId] = useState<string>('');
  const [roomDetails, setRoomDetails] = useState<RoomDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [date, setDate] = useState(dateParam);
  const [startTime, setStartTime] = useState(startTimeParam);
  const [endTime, setEndTime] = useState(endTimeParam);
  const [availableTimeOptions, setAvailableTimeOptions] = useState<string[]>([]);
  
  const [availability, setAvailability] = useState<AvailabilityData | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [creatingBooking, setCreatingBooking] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [newBookingId, setNewBookingId] = useState<string | null>(null);

  const deleteCancelledBooking = async () => {
    if (!cancelIdParam) {
      return;
    }

    try {
      await fetchWithAuth(`/api/bookings/${cancelIdParam}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.warn('Failed to delete cancelled booking after rebook:', err);
    }
  };

  // Fetch room details - handle both roomId (UUID) and room (room number)
  useEffect(() => {
    if (!roomIdParam && !roomNumberParam) {
      setError('Room ID or room number is required');
      setLoading(false);
      return;
    }

    const fetchRoomDetails = async () => {
      try {
        let query = supabase
          .from('rooms')
          .select(`
            id,
            room_number,
            workstations,
            category,
            has_projector,
            is_accessible,
            wings!inner (
              name,
              floor
            )
          `);

        // Query by roomId (UUID) or room_number
        if (roomIdParam) {
          query = query.eq('id', roomIdParam);
        } else if (roomNumberParam) {
          query = query.eq('room_number', roomNumberParam.toUpperCase());
        }

        const { data, error: roomError } = await query.single();

        if (roomError || !data) {
          throw new Error('Room not found');
        }

        // Transform the data to match RoomDetails interface
        const roomData = data as any;
        // When using !inner, wings is returned as a single object, not an array
        const wingData = roomData.wings 
          ? (Array.isArray(roomData.wings) ? roomData.wings[0] : roomData.wings)
          : null;

        // Store the roomId for later use
        setRoomId(roomData.id);

        setRoomDetails({
          id: roomData.id,
          room_number: roomData.room_number,
          workstations: roomData.workstations,
          category: roomData.category,
          has_projector: roomData.has_projector,
          is_accessible: roomData.is_accessible,
          wing: wingData ? {
            name: wingData.name,
            floor: wingData.floor,
          } : null,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load room details');
      } finally {
        setLoading(false);
      }
    };

    fetchRoomDetails();
  }, [roomIdParam, roomNumberParam]);

  // Generate available time options based on selected date
  useEffect(() => {
    if (!date) {
      setAvailableTimeOptions([]);
      return;
    }

    const dayOfWeek = getDayOfWeek(date);
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    
    if (!hours) {
      setAvailableTimeOptions([]);
      return;
    }

    const allTimes: string[] = [];
    const [startHour, startMinute] = hours.start.split(':').map(Number);
    const [endHour, endMinute] = hours.end.split(':').map(Number);
    
    for (let hour = startHour; hour <= endHour; hour++) {
      const maxMinute = (hour === endHour) ? endMinute : 60;
      for (let minute = (hour === startHour ? startMinute : 0); minute < maxMinute; minute += 30) {
        if (hour === endHour && minute >= endMinute) break;
        allTimes.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
      }
    }

    const today = new Date().toISOString().split('T')[0];
    
    if (date === today) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      // Round down to current 30-minute block (e.g., 4:07 -> 4:00, 4:37 -> 4:30)
      const currentBlockMinute = Math.floor(currentMinute / 30) * 30;
      
      // Filter out past times - allow current 30-minute block
      const filteredTimes = allTimes.filter(time => {
        const [hour, minute] = time.split(':').map(Number);
        if (hour > currentHour) return true;
        if (hour === currentHour && minute >= currentBlockMinute) return true; // Allow current 30-minute block
        return false;
      });
      
      setAvailableTimeOptions(filteredTimes);
      
      // If current start time is in the past, reset it
      if (startTime) {
        const [startHour, startMin] = startTime.split(':').map(Number);
        if (startHour < currentHour || (startHour === currentHour && startMin < currentBlockMinute)) {
          if (filteredTimes.length > 0) {
            setStartTime(filteredTimes[0]);
            setEndTime(''); // Reset end time
          }
        }
      }
    } else {
      setAvailableTimeOptions(allTimes);
    }
  }, [date]);

  // Check availability when date, startTime, or endTime changes
  useEffect(() => {
    if (!roomId || !date || !startTime || !endTime) {
      setAvailability(null);
      return;
    }

    const checkAvailability = async () => {
      setCheckingAvailability(true);
      try {
        const params = new URLSearchParams({
          roomId,
          date,
          startTime,
          endTime,
        });

        const response = await fetchWithAuth(`/api/bookings/check-availability?${params.toString()}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Failed to check availability');
        }

        setAvailability(result.data);
      } catch (err) {
        console.error('Error checking availability:', err);
        setError(err instanceof Error ? err.message : 'Failed to check availability');
      } finally {
        setCheckingAvailability(false);
      }
    };

    // Debounce the check
    const timeoutId = setTimeout(checkAvailability, 300);
    return () => clearTimeout(timeoutId);
  }, [roomId, date, startTime, endTime]);

  // Calculate end time options based on start time
  const getEndTimeOptions = (): string[] => {
    if (!startTime || availableTimeOptions.length === 0) return [];
    
    const startIndex = availableTimeOptions.indexOf(startTime);
    if (startIndex === -1) return [];
    
    return availableTimeOptions.slice(startIndex + 1);
  };

  const formatTime = (time: string): string => {
    const [hours, minutes] = time.split(':').map(Number);
    const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    const amPm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(minutes).padStart(2, '0')} ${amPm}`;
  };

  const formatDate = (dateStr: string): string => {
    // Parse YYYY-MM-DD format correctly to avoid timezone issues
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month is 0-indexed
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleBookSpace = async () => {
    if (!roomId || !date || !startTime || !endTime || !availability?.canBookSpace || creatingBooking) {
      return;
    }

    // Validate that booking is not in the past
    // Allow booking if start time is within the current 30-minute block
    const startDateTime = new Date(`${date}T${startTime}:00`);
    const now = new Date();
    
    // Round current time down to the nearest 30-minute block
    const currentMinutes = now.getMinutes();
    const roundedMinutes = Math.floor(currentMinutes / 30) * 30;
    const roundedTime = new Date(now);
    roundedTime.setMinutes(roundedMinutes, 0, 0);
    
    // Allow booking if start time is at or after the current 30-minute block
    // This allows booking a block that has already started (e.g., at 11:05, can book 11:00-12:00)
    if (startDateTime < roundedTime) {
      alert('Cannot create a booking in the past. Please select a current or future time slot.');
      return;
    }

    setCreatingBooking(true);
    try {
      // Redundancy check: Verify availability one more time before booking
      // This prevents double bookings if someone else booked while the user was on the page
      const checkParams = new URLSearchParams({
        roomId,
        date,
        startTime,
        endTime,
      });
      
      const checkResponse = await fetchWithAuth(`/api/bookings/check-availability?${checkParams.toString()}`);
      const checkResult = await checkResponse.json();
      
      if (!checkResponse.ok || !checkResult.success) {
        throw new Error(checkResult.message || 'Failed to verify availability');
      }
      
      if (!checkResult.data.canBookSpace) {
        alert('This space is no longer available. It may have been booked by someone else. Please refresh the page and try again.');
        // Refresh availability to show current state
        const refreshParams = new URLSearchParams({
          roomId,
          date,
          startTime,
          endTime,
        });
        const refreshResponse = await fetchWithAuth(`/api/bookings/check-availability?${refreshParams.toString()}`);
        const refreshResult = await refreshResponse.json();
        if (refreshResponse.ok && refreshResult.success) {
          setAvailability(refreshResult.data);
        }
        setCreatingBooking(false);
        return;
      }

      // Convert date and time to full ISO timestamps
      const endDateTime = new Date(`${date}T${endTime}:00`);

      const response = await fetchWithAuth('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomId,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString(),
          bookingType: 'workstation',
          title: `Booking for ${roomDetails?.room_number}`,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // Log full error details for debugging
        console.error('Booking creation failed:', {
          status: response.status,
          result,
          error: result.error,
        });
        throw new Error(result.message || result.error || 'Failed to create booking');
      }

      await deleteCancelledBooking();

      // Check if booking is for current time slot (within current 30-minute block)
      const bookingStartTime = new Date(result.data.start_time);
      const currentTime = new Date();
      const currentBlockMinute = Math.floor(currentTime.getMinutes() / 30) * 30;
      const currentBlockTime = new Date(currentTime);
      currentBlockTime.setMinutes(currentBlockMinute, 0, 0);
      currentBlockTime.setSeconds(0, 0);
      
      // Compare dates and times (ignore seconds/milliseconds)
      const bookingDate = new Date(bookingStartTime);
      bookingDate.setSeconds(0, 0);
      bookingDate.setMilliseconds(0);
      
      const isCurrentTimeSlot = bookingDate.getTime() === currentBlockTime.getTime();

      if (isCurrentTimeSlot && result.data.id) {
        // Show check-in modal for current time slot
        setNewBookingId(result.data.id);
        setShowCheckInModal(true);
      } else {
        // Show success message and redirect
        alert('Booking created successfully!');
        router.push('/bookings');
      }
    } catch (error) {
      console.error('Error creating booking:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create booking';
      alert(errorMessage);
    } finally {
      setCreatingBooking(false);
    }
  };

  const handleBookPrivate = async () => {
    if (!roomId || !date || !startTime || !endTime || !availability?.canBookPrivate || creatingBooking) {
      return;
    }

    // Validate that booking is not in the past
    // Allow booking if start time is within the current 30-minute block
    const startDateTime = new Date(`${date}T${startTime}:00`);
    const now = new Date();
    
    // Round current time down to the nearest 30-minute block
    const currentMinutes = now.getMinutes();
    const roundedMinutes = Math.floor(currentMinutes / 30) * 30;
    const roundedTime = new Date(now);
    roundedTime.setMinutes(roundedMinutes, 0, 0);
    
    // Allow booking if start time is at or after the current 30-minute block
    // This allows booking a block that has already started (e.g., at 11:05, can book 11:00-12:00)
    if (startDateTime < roundedTime) {
      alert('Cannot create a booking in the past. Please select a current or future time slot.');
      return;
    }

    setCreatingBooking(true);
    try {
      // Redundancy check: Verify availability one more time before booking
      // This prevents double bookings if someone else booked while the user was on the page
      const checkParams = new URLSearchParams({
        roomId,
        date,
        startTime,
        endTime,
      });
      
      const checkResponse = await fetchWithAuth(`/api/bookings/check-availability?${checkParams.toString()}`);
      const checkResult = await checkResponse.json();
      
      if (!checkResponse.ok || !checkResult.success) {
        throw new Error(checkResult.message || 'Failed to verify availability');
      }
      
      if (!checkResult.data.canBookPrivate) {
        alert('This room is no longer available for private booking. It may have been booked by someone else. Please refresh the page and try again.');
        // Refresh availability to show current state
        const refreshParams = new URLSearchParams({
          roomId,
          date,
          startTime,
          endTime,
        });
        const refreshResponse = await fetchWithAuth(`/api/bookings/check-availability?${refreshParams.toString()}`);
        const refreshResult = await refreshResponse.json();
        if (refreshResponse.ok && refreshResult.success) {
          setAvailability(refreshResult.data);
        }
        setCreatingBooking(false);
        return;
      }

      // Convert date and time to full ISO timestamps
      const endDateTime = new Date(`${date}T${endTime}:00`);

      const response = await fetchWithAuth('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomId,
          startTime: startDateTime.toISOString(),
          endTime: endDateTime.toISOString(),
          bookingType: 'entire_room',
          title: `Private booking for ${roomDetails?.room_number}`,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // Log full error details for debugging
        console.error('Private booking creation failed:', {
          status: response.status,
          result,
          error: result.error,
        });
        throw new Error(result.message || result.error || 'Failed to create booking');
      }

      await deleteCancelledBooking();

      // Check if booking is for current time slot (within current 30-minute block)
      const bookingStartTime = new Date(result.data.start_time);
      const currentTime = new Date();
      const currentBlockMinute = Math.floor(currentTime.getMinutes() / 30) * 30;
      const currentBlockTime = new Date(currentTime);
      currentBlockTime.setMinutes(currentBlockMinute, 0, 0);
      currentBlockTime.setSeconds(0, 0);
      
      // Compare dates and times (ignore seconds/milliseconds)
      const bookingDate = new Date(bookingStartTime);
      bookingDate.setSeconds(0, 0);
      bookingDate.setMilliseconds(0);
      
      const isCurrentTimeSlot = bookingDate.getTime() === currentBlockTime.getTime();

      if (isCurrentTimeSlot && result.data.id) {
        // Show check-in modal for current time slot
        setNewBookingId(result.data.id);
        setShowCheckInModal(true);
      } else {
        // Show success message and redirect
        alert('Private booking created successfully!');
        router.push('/bookings');
      }
    } catch (error) {
      console.error('Error creating private booking:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create booking';
      alert(errorMessage);
    } finally {
      setCreatingBooking(false);
    }
  };

  const handleCheckIn = async () => {
    if (!newBookingId) return;

    try {
      const response = await fetchWithAuth(`/api/bookings/${newBookingId}/checkin`, {
        method: 'PATCH',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to check in');
      }

      // Show success and redirect
      alert('Checked in successfully!');
      router.push('/bookings');
    } catch (error) {
      console.error('Error checking in:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to check in';
      alert(errorMessage);
      throw error; // Re-throw so modal can handle it
    }
  };

  const handleCloseCheckInModal = () => {
    setShowCheckInModal(false);
    setNewBookingId(null);
    // Redirect to bookings page
    router.push('/bookings');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 mx-auto mb-4" style={{ borderColor: 'var(--color-primary)' }}></div>
          <p className="font-medium" style={{ color: 'var(--color-text)' }}>Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (error && !roomDetails) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        <div 
          className="border-2 rounded-xl p-8 max-w-md"
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'var(--color-error)',
          }}
        >
          <div className="text-4xl mb-4" style={{ color: 'var(--color-error)' }}>⚠️</div>
          <h2 className="font-bold text-xl mb-2" style={{ color: 'var(--color-error)' }}>Error</h2>
          <p className="mb-4" style={{ color: 'var(--color-error)' }}>{error}</p>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-lg text-white transition-colors"
            style={{
              backgroundColor: 'var(--color-error)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'var(--color-bg-muted)', minHeight: '100vh' }}>
      {/* Header */}
      <div 
        className="border-b px-4 sm:px-6 py-4 shadow-sm"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg transition-colors mb-4"
            style={{ 
              color: 'var(--color-primary)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <ArrowLeft size={20} weight="bold" />
            <span className="text-sm font-medium">Back</span>
          </button>

          <h1 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: 'var(--color-primary)' }}>
            Book {roomDetails?.room_number}
          </h1>
          {roomDetails?.wing && (
            <p style={{ color: 'var(--color-text-muted)' }}>
              {roomDetails.wing.name ? `${roomDetails.wing.name} • Floor ${roomDetails.wing.floor}` : `Floor ${roomDetails.wing.floor}`}
            </p>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Room Details Card */}
          {roomDetails && (
            <div 
              className="rounded-xl shadow-md p-6 mb-6 border"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Room Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Users size={24} style={{ color: 'var(--color-primary)' }} />
                  <div>
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>workstations</div>
                    <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                      {roomDetails.workstations && roomDetails.workstations > 0 
                        ? `${roomDetails.workstations} workstations` 
                        : 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin size={24} style={{ color: 'var(--color-primary)' }} />
                  <div className="flex-1">
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Location</div>
                    <div className="font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                      {roomDetails.wing?.name ? `${roomDetails.wing.name} • Floor ${roomDetails.wing.floor}` : roomDetails.wing?.floor ? `Floor ${roomDetails.wing.floor}` : 'N/A'}
                    </div>
                    <button
                      onClick={() => {
                        setMapRoomId(roomDetails.room_number);
                        setShowMapModal(true);
                      }}
                      className="py-1.5 px-3 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                      style={{
                        backgroundColor: 'var(--color-bg-muted)',
                        color: 'var(--color-text)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <MapTrifold size={16} weight="regular" />
                      See on Map
                    </button>
                  </div>
                </div>

                {roomDetails.has_projector && (
                  <div className="flex items-center gap-3">
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Features</div>
                    <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                      Projector Available
                    </div>
                  </div>
                )}

                {roomDetails.is_accessible && (
                  <div className="flex items-center gap-3">
                    <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Accessibility</div>
                    <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                      Wheelchair Accessible
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Booking Time Selection */}
          <div 
            className="rounded-xl shadow-md p-6 mb-6 border"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Select Time</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                  Date
                </label>
                <div className="flex items-center gap-3">
                  <CalendarBlank size={20} style={{ color: 'var(--color-text-muted)' }} />
                  <input
                    type="date"
                    value={date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDate(e.target.value)}
                    className="flex-1 outline-none text-base py-2 px-3 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--color-bg-muted)',
                      color: 'var(--color-text)',
                      borderColor: 'var(--color-border)',
                    }}
                  />
                </div>
                {date && (
                  <p className="text-sm mt-1 ml-8" style={{ color: 'var(--color-text-muted)' }}>{formatDate(date)}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                    Start Time
                  </label>
                  <div className="flex items-center gap-3">
                    <Clock size={20} style={{ color: 'var(--color-text-muted)' }} />
                    <select
                      value={startTime}
                      onChange={(e) => {
                        setStartTime(e.target.value);
                        // Auto-set end time to 30 minutes later if not set
                        if (!endTime) {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const endMinutes = minutes + 30;
                          const endHours = hours + Math.floor(endMinutes / 60);
                          const finalMinutes = endMinutes % 60;
                          setEndTime(`${String(endHours).padStart(2, '0')}:${String(finalMinutes).padStart(2, '0')}`);
                        }
                      }}
                      className="flex-1 outline-none text-base py-2 px-3 rounded-lg border"
                      style={{
                        backgroundColor: 'var(--color-bg-muted)',
                        color: 'var(--color-text)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <option value="">Select start time</option>
                      {availableTimeOptions.map(time => (
                        <option key={time} value={time}>
                          {formatTime(time)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                    End Time
                  </label>
                  <div className="flex items-center gap-3">
                    <Clock size={20} style={{ color: 'var(--color-text-muted)' }} />
                    <select
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      disabled={!startTime}
                      className="flex-1 outline-none text-base py-2 px-3 rounded-lg border disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--color-bg-muted)',
                        color: 'var(--color-text)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      <option value="">Select end time</option>
                      {getEndTimeOptions().map(time => (
                        <option key={time} value={time}>
                          {formatTime(time)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Availability Status */}
          {checkingAvailability && (
            <div 
              className="rounded-xl shadow-md p-6 mb-6 border"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2" style={{ borderColor: 'var(--color-primary)' }}></div>
                <span style={{ color: 'var(--color-text)' }}>Checking availability...</span>
              </div>
            </div>
          )}

          {availability && !checkingAvailability && (
            <div 
              className="rounded-xl shadow-md p-6 mb-6 border"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Availability</h2>
              
              <div className="space-y-3">
                {availability.hasUserConflict ? (
                  <div 
                    className="flex items-center gap-3 p-4 rounded-lg border"
                    style={{ 
                      backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                      borderColor: 'var(--color-error)' 
                    }}
                  >
                    <XCircle size={24} weight="fill" style={{ color: 'var(--color-error)' }} />
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--color-error)' }}>
                        {availability.userConflictMessage || 'You already have a booking during this time'}
                      </div>
                      <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        Please choose a different time slot
                      </div>
                    </div>
                  </div>
                ) : availability.hasClassConflict ? (
                  <div 
                    className="flex items-center gap-3 p-4 rounded-lg border"
                    style={{ 
                      backgroundColor: 'rgba(245, 158, 11, 0.1)', 
                      borderColor: 'var(--color-warning)' 
                    }}
                  >
                    <XCircle size={24} weight="fill" style={{ color: 'var(--color-warning)' }} />
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--color-warning)' }}>
                        {availability.classConflictMessage || 'Class in session during this time'}
                      </div>
                      <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        Room is unavailable due to scheduled class
                      </div>
                    </div>
                  </div>
                ) : (
                  // Only show availability status for rooms with workstations (not project rooms)
                  roomDetails?.workstations && roomDetails.workstations > 0 && (
                    <div className="flex items-center gap-3">
                      {availability.canBookSpace ? (
                        <CheckCircle size={24} weight="fill" style={{ color: 'var(--color-success)' }} />
                      ) : (
                        <XCircle size={24} weight="fill" style={{ color: 'var(--color-error)' }} />
                      )}
                      <div>
                        <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                          {availability.canBookSpace ? 'Spaces Available' : 'No Spaces Available'}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                          {availability.availableSpaces} of {availability.workstations} workstations available
                        </div>
                      </div>
                    </div>
                  )
                )}

                {availability.canBookPrivate && !availability.hasClassConflict && (
                  <div className="flex items-center gap-3">
                    <CheckCircle size={24} weight="fill" style={{ color: 'var(--color-success)' }} />
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                        Room Available for Private Booking
                      </div>
                      <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        No bookings during this time
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Booking Summary */}
          {date && startTime && endTime && (
            <div 
              className="rounded-xl shadow-md p-6 mb-6 border"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Booking Summary</h2>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Room:</span>
                  <span className="font-semibold" style={{ color: 'var(--color-text)' }}>{roomDetails?.room_number}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Date:</span>
                  <span className="font-semibold" style={{ color: 'var(--color-text)' }}>{formatDate(date)}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Time:</span>
                  <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
                    {formatTime(startTime)} - {formatTime(endTime)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Only show "Book Now" button for rooms with workstations (not project rooms) */}
            {roomDetails?.workstations && roomDetails.workstations > 0 && (
              <button
                onClick={handleBookSpace}
                disabled={!availability?.canBookSpace || creatingBooking}
                className="w-full py-4 px-6 rounded-lg font-bold text-white text-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  backgroundColor: availability?.canBookSpace && !creatingBooking ? 'var(--color-primary)' : '#9CA3AF',
                }}
              >
                {creatingBooking ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Creating Booking...
                  </>
                ) : (
                  <>
                    {availability?.canBookSpace ? (
                      <CheckCircle size={24} weight="fill" />
                    ) : (
                      <Lock size={24} weight="fill" />
                    )}
                    Book Space Now
                  </>
                )}
              </button>
            )}

            {availability?.canBookPrivate && (
              <button
                onClick={handleBookPrivate}
                disabled={creatingBooking}
                className="w-full py-4 px-6 rounded-lg font-bold text-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'var(--color-bg-muted)',
                  color: 'var(--color-primary)',
                  border: '2px solid var(--color-primary)',
                }}
              >
                {creatingBooking ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2" style={{ borderColor: 'var(--color-primary)' }}></div>
                    Creating Booking...
                  </>
                ) : (
                  <>
                    <Lock size={24} weight="fill" />
                    Book Room as Private
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Room Map Modal */}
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

      {/* Check-In Modal */}
      {roomDetails && (
        <CheckInModal
          isOpen={showCheckInModal}
          onClose={handleCloseCheckInModal}
          onCheckIn={handleCheckIn}
          roomNumber={roomDetails.room_number}
        />
      )}
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 mx-auto mb-4" style={{ borderColor: 'var(--color-primary)' }}></div>
          <p className="font-medium" style={{ color: 'var(--color-text)' }}>Loading...</p>
        </div>
      </div>
    }>
      <NewBookingPageContent />
    </Suspense>
  );
}

