'use client';

import { useState } from 'react';
import { MagnifyingGlass, Calendar, Clock, House } from 'phosphor-react';
import { TimeSlot } from '@/lib/types';

interface AvailableClassroom {
  room: string;
  category: string;
  availableSlots: TimeSlot[];
}

interface GroupedResults {
  classrooms: AvailableClassroom[];
  labs: AvailableClassroom[];
  projectRooms: AvailableClassroom[];
}

const WINGS = ['A-Wing', 'B-Wing', 'C-Wing', 'D-Wing'] as const;
const AVAILABLE_WINGS = ['D-Wing'] as const;

// Generate time options from 8:00 AM to 4:00 PM in 30-minute increments
const generateTimeOptions = (): string[] => {
  const options: string[] = [];
  // Start at 8:00 AM (08:00) and go to 4:00 PM (16:00)
  for (let hour = 8; hour <= 16; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      if (hour === 16 && minute > 0) break; // Stop at 4:00 PM
      
      const hour12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const amPm = hour >= 12 ? 'PM' : 'AM';
      const timeStr = `${hour12}:${String(minute).padStart(2, '0')} ${amPm}`;
      options.push(timeStr);
    }
  }
  return options;
};

const TIME_OPTIONS = generateTimeOptions();

export default function AvailablePage() {
  const [wing, setWing] = useState<string>('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GroupedResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Get today's date in YYYY-MM-DD format for min date
  const today = new Date().toISOString().split('T')[0];

  // Check if a date is a weekend (Saturday=6, Sunday=0)
  const isWeekend = (dateStr: string): boolean => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  // Convert 12-hour format string (e.g., "8:00 AM") to 24-hour format (HH:mm)
  const convertTo24Hour = (time12: string): string => {
    if (!time12) return '';
    
    const [timePart, amPm] = time12.split(' ');
    const [hour12, minute] = timePart.split(':').map(Number);
    
    let hour24 = hour12;
    if (amPm === 'PM' && hour12 !== 12) {
      hour24 = hour12 + 12;
    } else if (amPm === 'AM' && hour12 === 12) {
      hour24 = 0;
    }
    
    return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  };

  // Add 30 minutes to a time string (12-hour format)
  const add30Minutes = (time12: string): string => {
    if (!time12) return '';
    
    const time24 = convertTo24Hour(time12);
    const [hours, mins] = time24.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + 30;
    const newHours = Math.floor(totalMinutes / 60);
    const newMins = totalMinutes % 60;
    const newTime24 = `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
    
    // Convert back to 12-hour format
    const hour12 = newHours > 12 ? newHours - 12 : newHours === 0 ? 12 : newHours;
    const amPm = newHours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(newMins).padStart(2, '0')} ${amPm}`;
  };

  const handleSearch = async () => {
    if (!wing) {
      setError('Please select a wing');
      return;
    }

    if (!date) {
      setError('Please select a date');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ date, wing });
      
      // Convert to 24-hour format for API
      const startTime24 = startTime ? convertTo24Hour(startTime) : '';
      const endTime24 = endTime ? convertTo24Hour(endTime) : '';
      
      if (startTime24) {
        params.append('startTime', startTime24);
      }
      if (endTime24) {
        params.append('endTime', endTime24);
      }

      const response = await fetch(`/api/available?${params.toString()}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch available classrooms');
      }

      // Group results by category
      const grouped: GroupedResults = {
        classrooms: data.data.filter((room: AvailableClassroom) => room.category === 'classroom'),
        labs: data.data.filter((room: AvailableClassroom) => room.category === 'lab'),
        projectRooms: data.data.filter((room: AvailableClassroom) => room.category === 'study_space'),
      };

      setResults(grouped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTimeChange = (value: string) => {
    setStartTime(value);
    // Auto-calculate end time (+30 minutes) if end time is not set or was auto-calculated
    if (value) {
      const newEndTime = add30Minutes(value);
      if (!endTime || endTime === add30Minutes(startTime)) {
        setEndTime(newEndTime);
      }
    } else {
      setEndTime('');
    }
  };

  const formatTimeSlot = (slot: TimeSlot) => {
    return `${slot.start} - ${slot.end}`;
  };

  const renderRoomCards = (rooms: AvailableClassroom[]) => {
    if (rooms.length === 0) return null;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((classroom) => (
          <div
            key={classroom.room}
            className="p-6 rounded-xl shadow-md"
            style={{
              backgroundColor: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
            }}
          >
            <h3
              className="text-xl font-bold mb-4"
              style={{ color: 'var(--color-primary)' }}
            >
              {classroom.room}
            </h3>
            <div className="space-y-2">
              <p
                className="text-sm font-semibold mb-2"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Available Time Slots:
              </p>
              {classroom.availableSlots.map((slot, index) => (
                <div
                  key={index}
                  className="px-3 py-2 rounded-lg"
                  style={{
                    backgroundColor: 'var(--color-bg-muted)',
                  }}
                >
                  <span
                    className="text-sm font-mono"
                    style={{ color: 'var(--color-text)' }}
                  >
                    {formatTimeSlot(slot)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const totalCount = results 
    ? results.classrooms.length + results.labs.length + results.projectRooms.length 
    : 0;

  return (
    <div className="p-4 md:p-8" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: 'var(--color-primary)' }}>
            Find Available Rooms
          </h1>
          <p className="text-base text-gray-600" style={{ color: 'var(--color-text-muted)' }}>
            Search for classrooms, labs, and project rooms that are available at your desired time
          </p>
        </div>

        {/* Search Form */}
        <div
          className="p-6 rounded-xl shadow-lg mb-8"
          style={{
            backgroundColor: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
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
                onChange={(e) => setWing(e.target.value)}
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
              <input
                type="date"
                id="date"
                value={date}
                min={today}
                onChange={(e) => {
                  const selectedDate = e.target.value;
                  if (selectedDate && isWeekend(selectedDate)) {
                    setDate('');
                    setError('The building is closed on weekends (Saturday and Sunday). Please select a weekday.');
                  } else {
                    setDate(selectedDate);
                    setError(null);
                  }
                }}
                className="w-full px-4 py-2 rounded-lg border transition"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              />
            </div>

            {/* Start Time Dropdown */}
            <div>
              <label
                htmlFor="startTime"
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--color-text)' }}
              >
                <Clock size={16} className="inline mr-1" />
                Start Time (Optional)
              </label>
              <select
                id="startTime"
                value={startTime}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border transition"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                <option value="">Select start time</option>
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>

            {/* End Time Dropdown */}
            <div>
              <label
                htmlFor="endTime"
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--color-text)' }}
              >
                <Clock size={16} className="inline mr-1" />
                End Time (Optional)
              </label>
              <select
                id="endTime"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border transition"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                <option value="">Select end time</option>
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Button - Full width on its own row */}
          <div className="mt-4">
            <button
              onClick={handleSearch}
              disabled={loading || !date || !wing}
              className="w-full py-2 px-4 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
              onMouseEnter={(e) => {
                if (!loading && date && wing) {
                  e.currentTarget.style.opacity = '0.9';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
            >
              <MagnifyingGlass size={20} weight="bold" />
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Info Text */}
          <p className="text-sm mt-4" style={{ color: 'var(--color-text-muted)' }}>
            {startTime && !endTime
              ? `Showing rooms available starting at ${startTime} (30-minute duration)`
              : startTime && endTime
              ? `Showing rooms available from ${startTime} to ${endTime}`
              : 'Showing all available time slots for the selected date'}
          </p>
        </div>

        {/* Error Message */}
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

        {/* Results */}
        {results !== null && (
          <div>
            <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-text)' }}>
              Available Rooms ({totalCount})
            </h2>

            {totalCount === 0 ? (
              <div
                className="p-8 rounded-xl text-center"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <p style={{ color: 'var(--color-text-muted)' }}>
                  No rooms are available for the selected criteria.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Classrooms Section */}
                {results.classrooms.length > 0 && (
                  <div>
                    <h3 
                      className="text-xl font-bold mb-4 pb-2 border-b"
                      style={{ 
                        color: 'var(--color-primary)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      Classrooms ({results.classrooms.length})
                    </h3>
                    {renderRoomCards(results.classrooms)}
                  </div>
                )}

                {/* Labs Section */}
                {results.labs.length > 0 && (
                  <div>
                    <h3 
                      className="text-xl font-bold mb-4 pb-2 border-b"
                      style={{ 
                        color: 'var(--color-primary)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      Labs ({results.labs.length})
                    </h3>
                    {renderRoomCards(results.labs)}
                  </div>
                )}

                {/* Project Rooms Section */}
                {results.projectRooms.length > 0 && (
                  <div>
                    <h3 
                      className="text-xl font-bold mb-4 pb-2 border-b"
                      style={{ 
                        color: 'var(--color-primary)',
                        borderColor: 'var(--color-border)',
                      }}
                    >
                      Project Rooms ({results.projectRooms.length})
                    </h3>
                    {renderRoomCards(results.projectRooms)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}