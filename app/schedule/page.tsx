'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { House, Calendar } from 'phosphor-react';
import { TimeSlot } from '@/lib/types';
import { BUILDING_HOURS } from '@/lib/types';
import { timeOverlaps, addMinutes, getDayOfWeek } from '@/lib/availability';
import RoomMapModal from '@/app/components/RoomMapModal';
import { fetchWithAuth } from '@/lib/api';

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const AVAILABLE_WINGS = ['D-Wing'] as const;

// Generate time slots based on building hours for a specific date
const generateTimeSlots = (date: string): string[] => {
  const dayOfWeek = getDayOfWeek(date);
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  
  if (!hours) {
    return []; // Building is closed (Sunday)
  }

  const slots: string[] = [];
  const [startHour, startMinute] = hours.start.split(':').map(Number);
  const [endHour, endMinute] = hours.end.split(':').map(Number);
  
  for (let hour = startHour; hour <= endHour; hour++) {
    const maxMinute = (hour === endHour) ? endMinute : 60;
    for (let minute = (hour === startHour ? startMinute : 0); minute < maxMinute; minute += 30) {
      if (hour === endHour && minute >= endMinute) break;
      const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      slots.push(timeStr);
    }
  }
  
  return slots;
};

// Convert 24-hour time (HH:mm) to 12-hour format for display
const formatTime12Hour = (time24: string): string => {
  const [hours, mins] = time24.split(':').map(Number);
  const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
  const amPm = hours >= 12 ? 'PM' : 'AM';
  return `${hour12}:${String(mins).padStart(2, '0')} ${amPm}`;
};

// Add 30 minutes to a time string (HH:mm format)
const add30Minutes = (time: string): string => {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + 30;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
};

// Check if a time slot is in the past
const isTimeSlotInPast = (date: string, timeSlot: string): boolean => {
  const today = new Date().toISOString().split('T')[0];
  
  // If the date is in the future, the time slot is not in the past
  if (date > today) {
    return false;
  }
  
  // If the date is in the past, the time slot is definitely in the past
  if (date < today) {
    return true;
  }
  
  // If the date is today, check the time
  const now = new Date();
  const [hours, mins] = timeSlot.split(':').map(Number);
  const slotEnd = add30Minutes(timeSlot);
  const [endHours, endMins] = slotEnd.split(':').map(Number);
  
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  
  // Time slot is in the past if its end time has already passed
  if (endHours < currentHour) {
    return true;
  }
  if (endHours === currentHour && endMins <= currentMinute) {
    return true;
  }
  
  return false;
};

interface BlockState {
  state: 'available' | 'class' | 'booking' | 'unavailable';
  blockedSlot?: TimeSlot;
  isPast?: boolean;
}

interface RoomData {
  id: string;
  name: string;
  capacity: number;
  hasProjector: boolean;
  isAccessible: boolean;
  category: string;
  wing: string;
  floor: number;
}

interface GroupedRooms {
  classrooms: RoomData[];
  labs: RoomData[];
  projectRooms: RoomData[];
}

function SchedulePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Initialize state from URL parameters
  const [wing, setWing] = useState<string>(searchParams.get('wing') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [groupedRooms, setGroupedRooms] = useState<GroupedRooms>({
    classrooms: [],
    labs: [],
    projectRooms: [],
  });
  const [classSlots, setClassSlots] = useState<{ [room: string]: TimeSlot[] }>({});
  const [bookingSlots, setBookingSlots] = useState<{ [room: string]: TimeSlot[] }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);

  // Get today's date in YYYY-MM-DD format for min date
  const today = new Date().toISOString().split('T')[0];
  
  // Update URL when wing or date changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (wing) {
      params.set('wing', wing);
    }
    if (date) {
      params.set('date', date);
    }
    
    const newUrl = params.toString() 
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    
    // Only update if URL is different to avoid unnecessary updates
    const currentUrl = window.location.pathname + window.location.search;
    if (newUrl !== currentUrl) {
      // Use replace to avoid adding to browser history for every change
      router.replace(newUrl, { scroll: false });
    }
  }, [wing, date, router]);

  // Check if a date is Sunday (using timezone-safe parsing)
  const isSunday = (dateStr: string): boolean => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getDay() === 0;
  };

  const addDays = (dateStr: string, days: number): string => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day + days);
    const nextYear = date.getFullYear();
    const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
    const nextDay = String(date.getDate()).padStart(2, '0');
    return `${nextYear}-${nextMonth}-${nextDay}`;
  };

  const previousDate = date ? addDays(date, -1) : '';
  const nextDate = date ? addDays(date, 1) : '';
  const canGoBack = Boolean(date && previousDate >= today);
  const isPastDate = Boolean(date && date < today);
  const isClosedSunday = Boolean(date && isSunday(date));
  const isDateValid = Boolean(date && !isPastDate && !isClosedSunday);

  // Generate time slots based on selected date
  const timeSlots = isDateValid ? generateTimeSlots(date) : [];

  // Fetch rooms from database when wing changes
  useEffect(() => {
    if (!wing) {
      setGroupedRooms({ classrooms: [], labs: [], projectRooms: [] });
      return;
    }

    const fetchRooms = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetchWithAuth(`/api/classrooms?wing=${wing}`);
        const data = await response.json();

        if (data.success) {
          setGroupedRooms({
            classrooms: data.data.classrooms || [],
            labs: data.data.labs || [],
            projectRooms: data.data.projectRooms || [],
          });
        } else {
          setError(data.message || 'Failed to fetch rooms');
          setGroupedRooms({ classrooms: [], labs: [], projectRooms: [] });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch rooms');
        setGroupedRooms({ classrooms: [], labs: [], projectRooms: [] });
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, [wing]);

  // Fetch blocked slots for all rooms in the selected wing
  useEffect(() => {
    if (!wing || !isDateValid) {
      setClassSlots({});
      setBookingSlots({});
      return;
    }

    const allRooms = [
      ...groupedRooms.classrooms,
      ...groupedRooms.labs,
      ...groupedRooms.projectRooms,
    ];

    if (allRooms.length === 0) {
      return;
    }

    const fetchBlockedSlots = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch blocked slots for each room
        const blockedPromises = allRooms.map(async (room) => {
          const response = await fetchWithAuth(`/api/blocked-slots?room=${room.id}&date=${date}`);
          const data = await response.json();
          if (data.success) {
            return { 
              room: room.id, 
              classes: data.data.classes || [],
              bookings: data.data.bookings || [],
            };
          }
          return { room: room.id, classes: [], bookings: [] };
        });

        const blockedResults = await Promise.all(blockedPromises);
        const classMap: { [room: string]: TimeSlot[] } = {};
        const bookingMap: { [room: string]: TimeSlot[] } = {};
        blockedResults.forEach(result => {
          classMap[result.room] = result.classes;
          bookingMap[result.room] = result.bookings;
        });

        setClassSlots(classMap);
        setBookingSlots(bookingMap);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch blocked slots');
        setClassSlots({});
        setBookingSlots({});
      } finally {
        setLoading(false);
      }
    };

    fetchBlockedSlots();
  }, [wing, date, groupedRooms]);

  // Get block state for a specific time slot and room
  const getBlockState = (room: string, timeSlot: string): BlockState => {
    // Check if the time slot is in the past
    const isPast = isTimeSlotInPast(date, timeSlot);

    const classes = classSlots[room] || [];
    const bookings = bookingSlots[room] || [];
    const slotEnd = add30Minutes(timeSlot);

    // Check if this time slot overlaps with any class (priority - classes are checked first)
    for (const classSlot of classes) {
      if (timeOverlaps(timeSlot, slotEnd, classSlot.start, classSlot.end)) {
        return { state: 'class', blockedSlot: classSlot, isPast };
      }
    }

    // Check if this time slot overlaps with any booking
    for (const bookingSlot of bookings) {
      if (timeOverlaps(timeSlot, slotEnd, bookingSlot.start, bookingSlot.end)) {
        return { state: 'booking', blockedSlot: bookingSlot, isPast };
      }
    }

    // Get building hours for this date
    const dayOfWeek = getDayOfWeek(date);
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    if (!hours) {
      return { state: 'unavailable', isPast };
    }

    // Check if within building hours
    if (timeSlot < hours.start || slotEnd > hours.end) {
      return { state: 'unavailable', isPast };
    }

    return { state: 'available', isPast };
  };

  // Handle block click
  const handleBlockClick = (room: string, timeSlot: string) => {
    const blockState = getBlockState(room, timeSlot);
    // Only allow clicking if available AND not in the past
    if (blockState.state === 'available' && !blockState.isPast) {
      const slotEnd = add30Minutes(timeSlot);
      // Navigate to booking page with room, date, and time slot
      router.push(`/book?room=${room}&date=${date}&startTime=${timeSlot}&endTime=${slotEnd}`);
    }
  };

  const handleDateChange = (selectedDate: string) => {
    setDate(selectedDate);
    if (!selectedDate) {
      setDateError(null);
      return;
    }
    if (selectedDate < today) {
      setDateError('Please choose a valid date.');
      return;
    }
    if (isSunday(selectedDate)) {
      setDateError('The building is closed on Sunday. Please select a different day.');
      return;
    }
    setDateError(null);
  };

  useEffect(() => {
    if (!date) {
      setDateError(null);
      return;
    }
    if (date < today) {
      setDateError('Please choose a valid date.');
      return;
    }
    if (isSunday(date)) {
      setDateError('The building is closed on Sunday. Please select a different day.');
      return;
    }
    setDateError(null);
  }, [date, today]);

  const handleRoomMapOpen = (roomId: string) => {
    setMapRoomId(roomId);
    setShowMapModal(true);
  };

  // Render room rows for a category
  const renderRoomRows = (rooms: RoomData[]) => {
    return rooms.map((room) => (
      <tr key={room.id}>
        <td
          className="sticky left-0 z-10 py-3 font-semibold border-r border-b px-2 md:px-4"
          style={{
            backgroundColor: 'var(--color-bg)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text)',
            width: 'auto',
            whiteSpace: 'nowrap',
          }}
        >
          <button
            type="button"
            onClick={() => handleRoomMapOpen(room.id)}
            className="underline underline-offset-4 hover:opacity-80"
            style={{ color: 'var(--color-primary)' }}
            aria-label={`View ${room.id} on map`}
          >
            {room.id}
          </button>
        </td>
                    {timeSlots.map((timeSlot) => {
          const blockState = getBlockState(room.id, timeSlot);
          const isAvailable = blockState.state === 'available';
          const isClass = blockState.state === 'class';
          const isBooking = blockState.state === 'booking';
          const isUnavailable = blockState.state === 'unavailable';
          const isPast = blockState.isPast || false;

          return (
            <td
              key={timeSlot}
              className={`px-1 py-1 border-r border-b transition ${
                isAvailable && !isPast ? 'cursor-pointer hover:opacity-80' : 'cursor-not-allowed'
              }`}
              style={{
                backgroundColor:
                  isClass
                    ? 'var(--color-primary-dark)' // NSCC deep blue for classes
                    : isBooking
                    ? 'var(--color-primary-light)' // Lighter blue for bookings
                    : isUnavailable
                    ? 'var(--color-bg-muted)' // Muted background for unavailable
                    : 'var(--color-surface)', // Surface color for available
                borderColor: 'var(--color-border)',
                minWidth: '60px',
                minHeight: '40px',
                position: 'relative',
              }}
              onClick={() => handleBlockClick(room.id, timeSlot)}
              title={
                isPast
                  ? 'Time has passed'
                  : isClass
                  ? 'Class in Progress'
                  : isBooking
                  ? 'Booking'
                  : isUnavailable
                  ? 'Unavailable'
                  : 'Available'
              }
            >
              <div className="w-full h-full" style={{ minHeight: '38px' }}></div>
              {isPast && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                    pointerEvents: 'none',
                  }}
                ></div>
              )}
            </td>
          );
        })}
      </tr>
    ));
  };

  const hasAnyRooms = groupedRooms.classrooms.length > 0 || 
                      groupedRooms.labs.length > 0 || 
                      groupedRooms.projectRooms.length > 0;

  return (
    <div
      className="p-4 md:p-8"
      style={{
        backgroundColor: 'var(--color-bg-muted)',
      }}
    >
      <div className="max-w-[95vw] mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: 'var(--color-primary)' }}>
            Classroom Schedule
          </h1>
          <p className="text-base" style={{ color: 'var(--color-text-muted)' }}>
            View and book available time slots for classrooms, labs, and project rooms
          </p>
        </div>

        {/* Controls */}
        <div
          className="p-6 rounded-xl shadow-lg mb-8"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Wing Selection */}
            <div>
              <label
                htmlFor="wing"
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--color-text)' }}
              >
                <House size={16} className="inline mr-1" />
                Wing (Required)
              </label>
              <select
                id="wing"
                value={wing}
                onChange={(e) => {
                  const nextWing = e.target.value;
                  setWing(nextWing);
                  if (nextWing && (!date || date < today)) {
                    handleDateChange(today);
                  }
                }}
                className="w-full px-4 py-2 rounded-lg border transition"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                <option value="">Select a wing</option>
                {WINGS.map((w) => (
                  <option
                    key={w}
                    value={w}
                    disabled={!AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number])}
                  >
                    {w} {!AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number])}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Input */}
            <div>
              <label
                htmlFor="date"
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--color-text)' }}
              >
                <Calendar size={16} className="inline mr-1" />
                Date (Required)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  id="date"
                  value={date}
                  min={today}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border transition"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                />
                {canGoBack && (
                  <button
                    type="button"
                    onClick={() => handleDateChange(previousDate)}
                    className="px-3 py-2 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                    aria-label="Go to previous day"
                  >
                    &lt;
                  </button>
                )}
                {date && (
                  <button
                    type="button"
                    onClick={() => handleDateChange(nextDate)}
                    className="px-3 py-2 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--color-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                    aria-label="Go to next day"
                  >
                    &gt;
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {dateError && (
          <div
            className="p-4 rounded-lg mb-6"
            style={{
              backgroundColor: '#fee',
              border: '1px solid #fcc',
              color: '#c33',
            }}
          >
            {dateError}
          </div>
        )}
        {error && (
          <div
            className="p-4 rounded-lg mb-6"
            style={{
              backgroundColor: '#fee',
              border: '1px solid #fcc',
              color: '#c33',
            }}
          >
            {error}
          </div>
        )}

        {/* Schedule Grid */}
        {wing && isDateValid && !loading && hasAnyRooms && (
          <div
            className="rounded-xl shadow-lg overflow-hidden"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse" style={{ minWidth: '800px' }}>
                <thead>
                  <tr>
                    <th
                      className="sticky left-0 z-10 py-3 text-left font-semibold border-r border-b px-2 md:px-4"
                      style={{
                        backgroundColor: 'var(--color-bg)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-text)',
                        width: 'auto',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Room
                    </th>
                    {timeSlots.map((timeSlot) => (
                      <th
                        key={timeSlot}
                        className="px-3 py-2 text-center text-xs font-semibold border-b border-r"
                        style={{
                          backgroundColor: 'var(--color-bg-muted)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-text-muted)',
                          minWidth: '60px',
                        }}
                      >
                        {formatTime12Hour(timeSlot)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Classrooms Section */}
                  {groupedRooms.classrooms.length > 0 && (
                    <>
                      <tr>
                        <td
                          colSpan={timeSlots.length + 1}
                          className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{
                            backgroundColor: 'var(--color-bg-muted)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-primary)',
                          }}
                        >
                          Classrooms
                        </td>
                      </tr>
                      {renderRoomRows(groupedRooms.classrooms)}
                    </>
                  )}

                  {/* Labs Section */}
                  {groupedRooms.labs.length > 0 && (
                    <>
                      <tr>
                        <td
                          colSpan={timeSlots.length + 1}
                          className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{
                            backgroundColor: 'var(--color-bg-muted)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-primary)',
                          }}
                        >
                          Labs
                        </td>
                      </tr>
                      {renderRoomRows(groupedRooms.labs)}
                    </>
                  )}

                  {/* Project Rooms Section */}
                  {groupedRooms.projectRooms.length > 0 && (
                    <>
                      <tr>
                        <td
                          colSpan={timeSlots.length + 1}
                          className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{
                            backgroundColor: 'var(--color-bg-muted)',
                            borderColor: 'var(--color-border)',
                            color: 'var(--color-primary)',
                          }}
                        >
                          Project Rooms
                        </td>
                      </tr>
                      {renderRoomRows(groupedRooms.projectRooms)}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div
            className="p-8 rounded-xl text-center"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <p style={{ color: 'var(--color-text-muted)' }}>Loading schedule data...</p>
          </div>
        )}

        {/* Empty State */}
        {wing && isDateValid && !loading && !hasAnyRooms && (
          <div
            className="p-8 rounded-xl text-center"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <p style={{ color: 'var(--color-text-muted)' }}>
              No rooms found for the selected wing.
            </p>
          </div>
        )}

        {/* Legend */}
        {wing && isDateValid && !loading && hasAnyRooms && (
          <div
            className="mt-6 p-4 rounded-lg"
            style={{
              backgroundColor: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                Legend:
              </span>
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 border rounded"
                  style={{
                    backgroundColor: '#ffffff',
                    borderColor: 'var(--color-border)',
                  }}
                ></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Available (click to book)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded"
                  style={{
                    backgroundColor: '#005daa',
                  }}
                ></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Class in Progress
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded"
                  style={{
                    backgroundColor: '#4da3ff',
                  }}
                ></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Booking
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded"
                  style={{
                    backgroundColor: '#e5e7eb',
                  }}
                ></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Unavailable
                </span>
              </div>
            </div>
          </div>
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
    </div>
  );
}

export default function SchedulePage() {
  return (
    <Suspense fallback={
      <main
        className="min-h-screen p-4 md:p-8"
        style={{
          backgroundColor: 'var(--color-bg-muted)',
        }}
      >
        <div className="max-w-[95vw] mx-auto">
          <div className="p-8 rounded-xl text-center" style={{
            backgroundColor: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
          }}>
            <p style={{ color: 'var(--color-text-muted)' }}>Loading...</p>
          </div>
        </div>
      </main>
    }>
      <SchedulePageContent />
    </Suspense>
  );
}

