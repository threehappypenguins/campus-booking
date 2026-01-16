'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { House, Calendar } from 'phosphor-react';
import { TimeSlot } from '@/lib/types';
import { BUILDING_HOURS } from '@/lib/types';
import { timeOverlaps, getDayOfWeek } from '@/lib/availability';
import RoomMapModal from '@/app/components/RoomMapModal';
import { fetchWithAuth } from '@/lib/api';

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const AVAILABLE_WINGS = ['D-Wing'] as const;

const generateTimeSlots = (date: string): string[] => {
  const dayOfWeek = getDayOfWeek(date);
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  
  if (!hours) return [];

  const slots: string[] = [];
  const [startHour, startMinute] = hours.start.split(':').map(Number);
  const [endHour, endMinute] = hours.end.split(':').map(Number);
  
  for (let hour = startHour; hour <= endHour; hour++) {
    const maxMinute = (hour === endHour) ? endMinute : 60;
    for (let minute = (hour === startHour ? startMinute : 0); minute < maxMinute; minute += 30) {
      if (hour === endHour && minute >= endMinute) break;
      slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
  }
  return slots;
};

const formatTime12Hour = (time24: string): string => {
  const [hours, mins] = time24.split(':').map(Number);
  const hour12 = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
  const amPm = hours >= 12 ? 'PM' : 'AM';
  return `${hour12}:${String(mins).padStart(2, '0')} ${amPm}`;
};

const add30Minutes = (time: string): string => {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + 30;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
};

const isTimeSlotInPast = (date: string, timeSlot: string): boolean => {
  const today = new Date().toISOString().split('T')[0];
  if (date > today) return false;
  if (date < today) return true;
  
  const now = new Date();
  const [hours, mins] = timeSlot.split(':').map(Number);
  const slotEnd = add30Minutes(timeSlot);
  const [endHours, endMins] = slotEnd.split(':').map(Number);
  
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  
  if (endHours < currentHour) return true;
  if (endHours === currentHour && endMins <= currentMinute) return true;
  return false;
};

interface BlockState {
  state: 'available' | 'class' | 'partially_booked' | 'fully_booked' | 'unavailable';
  availableWorkstations?: number;
  isPast?: boolean;
}

interface RoomData {
  id: string;
  workstations: number | null;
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

interface ClassSchedule {
  room: string;
  timeSlot: { start: string; end: string };
}

interface Booking {
  id: string;
  room_id: string;
  start_time: string;
  end_time: string;
  booking_type: 'workstation' | 'entire_room';
}

function SchedulePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeSearchParams = searchParams ?? new URLSearchParams();
  
  const [wing, setWing] = useState<string>(safeSearchParams.get('wing') || '');
  const [date, setDate] = useState(safeSearchParams.get('date') || '');
  const [groupedRooms, setGroupedRooms] = useState<GroupedRooms>({
    classrooms: [], labs: [], projectRooms: [],
  });
  const [classSchedules, setClassSchedules] = useState<ClassSchedule[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapRoomId, setMapRoomId] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];
  
  useEffect(() => {
    const params = new URLSearchParams();
    if (wing) params.set('wing', wing);
    if (date) params.set('date', date);
    
    const newUrl = params.toString() 
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    
    const currentUrl = window.location.pathname + window.location.search;
    if (newUrl !== currentUrl) {
      router.replace(newUrl, { scroll: false });
    }
  }, [wing, date, router]);

  const isSunday = (dateStr: string): boolean => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getDay() === 0;
  };

  const addDays = (dateStr: string, days: number): string => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const previousDate = date ? addDays(date, -1) : '';
  const nextDate = date ? addDays(date, 1) : '';
  const canGoBack = Boolean(date && previousDate >= today);
  const isPastDate = Boolean(date && date < today);
  const isClosedSunday = Boolean(date && isSunday(date));
  const isDateValid = Boolean(date && !isPastDate && !isClosedSunday);
  const timeSlots = isDateValid ? generateTimeSlots(date) : [];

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

  useEffect(() => {
    if (!wing || !isDateValid) {
      setClassSchedules([]);
      setBookings([]);
      return;
    }

    const allRooms = [...groupedRooms.classrooms, ...groupedRooms.labs, ...groupedRooms.projectRooms];
    if (allRooms.length === 0) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [scheduleResponse, bookingsResponse] = await Promise.all([
          fetchWithAuth(`/api/schedule?date=${date}`),
          fetchWithAuth(`/api/bookings?date=${date}&wing=${wing}`)
        ]);
        
        const scheduleData = await scheduleResponse.json();
        const bookingsData = await bookingsResponse.json();

        setClassSchedules(scheduleData.success ? (scheduleData.data || []) : []);
        setBookings(bookingsData.success ? (bookingsData.bookings || []) : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch schedule data');
        setClassSchedules([]);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [wing, date, groupedRooms, isDateValid]);

  const getBlockState = (room: RoomData, timeSlot: string): BlockState => {
    const isPast = isTimeSlotInPast(date, timeSlot);
    const slotEnd = add30Minutes(timeSlot);

    // Check for class in progress
    const hasClass = classSchedules.some(schedule => {
      if (schedule.room !== room.id) return false;
      return timeOverlaps(timeSlot, slotEnd, schedule.timeSlot.start, schedule.timeSlot.end);
    });
    if (hasClass) return { state: 'class', isPast };

    // Check for morning blackout (8:00-8:30 for 8:30 classes)
    const has830Class = classSchedules.some(s => s.room === room.id && s.timeSlot.start === '08:30');
    if (has830Class && timeSlot >= '08:00' && slotEnd <= '08:30') {
      return { state: 'unavailable', isPast };
    }

    // Check building hours
    const dayOfWeek = getDayOfWeek(date);
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    if (!hours || timeSlot < hours.start || slotEnd > hours.end) {
      return { state: 'unavailable', isPast };
    }

    // Check bookings
    const overlappingBookings = bookings.filter(booking => {
      if (booking.room_id !== room.id) return false;
      const bookingStart = booking.start_time.split('T')[1].substring(0, 5);
      const bookingEnd = booking.end_time.split('T')[1].substring(0, 5);
      return timeOverlaps(timeSlot, slotEnd, bookingStart, bookingEnd);
    });

    const hasEntireRoomBooking = overlappingBookings.some(b => b.booking_type === 'entire_room');
    if (hasEntireRoomBooking) {
      return { state: 'fully_booked', availableWorkstations: 0, isPast };
    }

    if (room.workstations && room.workstations > 0) {
      const bookedCount = overlappingBookings.filter(b => b.booking_type === 'workstation').length;
      const availableCount = room.workstations - bookedCount;
      
      if (availableCount === 0) {
        return { state: 'fully_booked', availableWorkstations: 0, isPast };
      } else if (availableCount < room.workstations) {
        return { state: 'partially_booked', availableWorkstations: availableCount, isPast };
      }
    }

    if (!room.workstations || room.workstations === 0) {
      if (overlappingBookings.length > 0) {
        return { state: 'fully_booked', availableWorkstations: 0, isPast };
      }
    }

    return { state: 'available', isPast };
  };

  const handleBlockClick = (room: RoomData, timeSlot: string) => {
    const blockState = getBlockState(room, timeSlot);
    if ((blockState.state === 'available' || blockState.state === 'partially_booked') && !blockState.isPast) {
      const slotEnd = add30Minutes(timeSlot);
      router.push(`/book?room=${room.id}&date=${date}&startTime=${timeSlot}&endTime=${slotEnd}`);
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

  const renderRoomRows = (rooms: RoomData[]) => {
    return rooms.map((room) => (
      <tr key={room.id}>
        <td
          className="sticky left-0 z-10 py-3 font-semibold border-r border-b px-2 md:px-4"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text)',
            whiteSpace: 'nowrap',
          }}
        >
          <button
            type="button"
            onClick={() => handleRoomMapOpen(room.id)}
            className="underline underline-offset-4 hover:opacity-80"
            style={{ color: 'var(--color-primary)' }}
          >
            {room.id}
          </button>
        </td>
        {timeSlots.map((timeSlot) => {
          const blockState = getBlockState(room, timeSlot);
          const canClick = (blockState.state === 'available' || blockState.state === 'partially_booked') && !blockState.isPast;

          return (
            <td
              key={timeSlot}
              className={`px-1 py-1 border-r border-b transition ${canClick ? 'cursor-pointer hover:opacity-80' : 'cursor-not-allowed'}`}
              style={{
                backgroundColor:
                  blockState.state === 'class' ? 'var(--color-primary-dark)' :
                  blockState.state === 'fully_booked' ? 'var(--color-error)' :
                  blockState.state === 'partially_booked' ? 'var(--color-warning)' :
                  blockState.state === 'unavailable' ? 'var(--color-bg-muted)' : 'var(--color-surface)',
                borderColor: 'var(--color-border)',
                minWidth: '60px',
                minHeight: '40px',
                position: 'relative',
              }}
              onClick={() => handleBlockClick(room, timeSlot)}
              title={
                blockState.isPast ? 'Time has passed' :
                blockState.state === 'class' ? 'Class in Progress' :
                blockState.state === 'fully_booked' ? 'Fully Booked' :
                blockState.state === 'partially_booked' ? `${blockState.availableWorkstations} workstation${blockState.availableWorkstations === 1 ? '' : 's'} available` :
                blockState.state === 'unavailable' ? 'Unavailable' : 'Available'
              }
            >
              {blockState.state === 'partially_booked' && !blockState.isPast && (
                <div className="flex items-center justify-center h-full">
                  <span className="text-white font-bold text-xs">{blockState.availableWorkstations}</span>
                </div>
              )}
              {blockState.state !== 'partially_booked' && <div className="w-full h-full" style={{ minHeight: '38px' }}></div>}
              {blockState.isPast && (
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.3)', pointerEvents: 'none',
                }}></div>
              )}
            </td>
          );
        })}
      </tr>
    ));
  };

  const hasAnyRooms = groupedRooms.classrooms.length > 0 || groupedRooms.labs.length > 0 || groupedRooms.projectRooms.length > 0;

  return (
    <div className="p-4 md:p-8" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
      <div className="max-w-[95vw] mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: 'var(--color-primary)' }}>
            Classroom Schedule
          </h1>
          <p className="text-base" style={{ color: 'var(--color-text-muted)' }}>
            View and book available time slots for classrooms, labs, and project rooms
          </p>
        </div>

        <div className="p-6 rounded-xl shadow-lg mb-8" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wing" className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                <House size={16} className="inline mr-1" />
                Wing (Required)
              </label>
              <select
                id="wing"
                value={wing}
                onChange={(e) => {
                  const nextWing = e.target.value;
                  setWing(nextWing);
                  if (nextWing && (!date || date < today)) handleDateChange(today);
                }}
                className="w-full px-4 py-2 rounded-lg border transition"
                style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
              >
                <option value="">Select a wing</option>
                {WINGS.map((w) => (
                  <option key={w} value={w} disabled={!AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number])}>
                    {w} {!AVAILABLE_WINGS.includes(w as typeof AVAILABLE_WINGS[number]) ? '(Coming Soon)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="date" className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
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
                  style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
                />
                {canGoBack && (
                  <button type="button" onClick={() => handleDateChange(previousDate)} className="px-3 py-2 rounded-lg border"
                    style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}>
                    &lt;
                  </button>
                )}
                {date && (
                  <button type="button" onClick={() => handleDateChange(nextDate)} className="px-3 py-2 rounded-lg border"
                    style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)', color: 'var(--color-text)' }}>
                    &gt;
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {dateError && (
          <div 
            className="p-4 rounded-lg mb-6 border"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'var(--color-error)',
              color: 'var(--color-error)',
            }}
          >
            {dateError}
          </div>
        )}
        {error && (
          <div 
            className="p-4 rounded-lg mb-6 border"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: 'var(--color-error)',
              color: 'var(--color-error)',
            }}
          >
            {error}
          </div>
        )}

        {wing && isDateValid && !loading && hasAnyRooms && (
          <div className="rounded-xl shadow-lg overflow-hidden" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse" style={{ minWidth: '800px' }}>
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 py-3 text-left font-semibold border-r border-b px-2 md:px-4"
                      style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', color: 'var(--color-text)', whiteSpace: 'nowrap' }}>
                      Room
                    </th>
                    {timeSlots.map((timeSlot) => (
                      <th key={timeSlot} className="px-3 py-2 text-center text-xs font-semibold border-b border-r"
                        style={{ backgroundColor: 'var(--color-bg-muted)', borderColor: 'var(--color-border)', color: 'var(--color-text-muted)', minWidth: '60px' }}>
                        {formatTime12Hour(timeSlot)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groupedRooms.classrooms.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={timeSlots.length + 1} className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{ backgroundColor: 'var(--color-bg-muted)', borderColor: 'var(--color-border)', color: 'var(--color-primary)' }}>
                          Classrooms
                        </td>
                      </tr>
                      {renderRoomRows(groupedRooms.classrooms)}
                    </>
                  )}
                  {groupedRooms.labs.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={timeSlots.length + 1} className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{ backgroundColor: 'var(--color-bg-muted)', borderColor: 'var(--color-border)', color: 'var(--color-primary)' }}>
                          Labs
                        </td>
                      </tr>
                      {renderRoomRows(groupedRooms.labs)}
                    </>
                  )}
                  {groupedRooms.projectRooms.length > 0 && (
                    <>
                      <tr>
                        <td colSpan={timeSlots.length + 1} className="py-2 px-2 md:px-4 font-bold border-b"
                          style={{ backgroundColor: 'var(--color-bg-muted)', borderColor: 'var(--color-border)', color: 'var(--color-primary)' }}>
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

        {loading && (
          <div className="p-8 rounded-xl text-center" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <p style={{ color: 'var(--color-text-muted)' }}>Loading schedule data...</p>
          </div>
        )}

        {wing && isDateValid && !loading && !hasAnyRooms && (
          <div className="p-8 rounded-xl text-center" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <p style={{ color: 'var(--color-text-muted)' }}>No rooms found for the selected wing.</p>
          </div>
        )}

        {wing && isDateValid && !loading && hasAnyRooms && (
          <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Legend:</span>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 border rounded" style={{ backgroundColor: '#ffffff', borderColor: 'var(--color-border)' }}></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ backgroundColor: '#005daa' }}></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Class in Progress</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ backgroundColor: '#f39c12' }}></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Partially Booked</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ backgroundColor: '#e74c3c' }}></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Fully Booked</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ backgroundColor: '#e5e7eb' }}></div>
                <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Unavailable</span>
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
      <main className="min-h-screen p-4 md:p-8" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
        <div className="max-w-[95vw] mx-auto">
          <div className="p-8 rounded-xl text-center" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <p style={{ color: 'var(--color-text-muted)' }}>Loading...</p>
          </div>
        </div>
      </main>
    }>
      <SchedulePageContent />
    </Suspense>
  );
}