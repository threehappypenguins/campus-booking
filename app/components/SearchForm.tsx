'use client';

import { useState, useEffect } from 'react';
import { MagnifyingGlass, CalendarBlank, Clock, FadersHorizontal } from 'phosphor-react';
import { BUILDING_HOURS } from '@/lib/types';
import { getDayOfWeek } from '@/lib/availability';

interface SearchFormProps {
  initialDate?: string;
  initialTime?: string;
  initialDuration?: string;
  initialWing?: string;
  initialFloor?: string;
  initialRoomType?: string[];
  initialIsPrivate?: boolean;
  onSearch: (params: SearchParams) => void;
  showResults?: boolean;
}

export interface SearchParams {
  date: string;
  startTime: string;
  endTime: string;
  wing: string;
  floor?: string;
  roomType: string[];
  isPrivate: boolean;
}

// Helper function to get current 30-minute time slot
const getNextTimeSlot = (): string => {
  const now = new Date();
  const minutes = now.getMinutes();
  const hours = now.getHours();
  
  // Round down to current 30-minute block (e.g., 4:07 -> 4:00, 4:37 -> 4:30)
  const currentBlockMinutes = Math.floor(minutes / 30) * 30;
  let nextMinutes = currentBlockMinutes;
  let nextHours = hours;
  
  // If it's past 4:00 PM or would go past 4:00 PM, default to 9:00 AM tomorrow
  if (nextHours >= 16) {
    nextHours = 9;
    nextMinutes = 0;
  }
  
  return `${String(nextHours).padStart(2, '0')}:${String(nextMinutes).padStart(2, '0')}`;
};

// Helper function to get next open day (skip Sunday only)
const getNextOpenDay = (date: Date): string => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  // Skip Sunday (day 0)
  while (nextDay.getDay() === 0) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  return nextDay.toISOString().split('T')[0];
};

export default function SearchForm({
  initialDate,
  initialTime,
  initialDuration = '0.5',
  initialWing = 'D-Wing',
  initialFloor = '',
  initialRoomType = ['Classroom', 'Lab', 'Project Room'],
  initialIsPrivate = false,
  onSearch,
  showResults = false,
}: SearchFormProps) {
  const [searchDate, setSearchDate] = useState<string>(() => {
    if (initialDate) return initialDate;
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [searchTime, setSearchTime] = useState<string>(() => {
    if (initialTime) return initialTime;
    return getNextTimeSlot();
  });
  const [duration, setDuration] = useState<string>(initialDuration);
  const [availableTimeOptions, setAvailableTimeOptions] = useState<string[]>([]);

  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
  const [roomType, setRoomType] = useState<string[]>(initialRoomType);
  const [isPrivate, setIsPrivate] = useState<boolean>(initialIsPrivate);
  const [wing, setWing] = useState<string>(initialWing);
  const [floor, setFloor] = useState<string>(initialFloor);

  // Generate available time options based on selected date
  useEffect(() => {
    if (!searchDate) {
      setAvailableTimeOptions([]);
      return;
    }

    const dayOfWeek = getDayOfWeek(searchDate);
    const hours = BUILDING_HOURS.getHours(dayOfWeek);
    
    if (!hours) {
      // Building is closed (Sunday)
      setAvailableTimeOptions([]);
      return;
    }

    // Generate time slots based on building hours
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
    
    if (searchDate === today) {
      // Only show times from current time onwards
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      // Round down to current 30-minute block (e.g., 4:07 -> 4:00, 4:37 -> 4:30)
      const currentBlockMinute = Math.floor(currentMinute / 30) * 30;
      
      const filteredTimes = allTimes.filter(time => {
        const [hour, minute] = time.split(':').map(Number);
        if (hour > currentHour) return true;
        if (hour === currentHour && minute >= currentBlockMinute) return true;
        return false;
      });
      
      setAvailableTimeOptions(filteredTimes);
      
      // If no times available today, move to next open day
      if (filteredTimes.length === 0) {
        const nextDay = getNextOpenDay(now);
        setSearchDate(nextDay);
        return; // useEffect will run again with new date
      }
      
      // Set to earliest available time
      if (filteredTimes.length > 0 && !initialTime) {
        setSearchTime(filteredTimes[0]);
      }
    } else {
      // Future date - show all times
      setAvailableTimeOptions(allTimes);
      // Set to earliest available time if no initial time
      if (!initialTime) {
        setSearchTime(allTimes[0]);
      }
    }
  }, [searchDate, initialTime]);

  const handleSearch = (): void => {
    const [hours, minutes] = searchTime.split(':').map(Number);
    const durationHours = parseFloat(duration);
    const endHours = hours + Math.floor(durationHours);
    const endMinutes = minutes + ((durationHours % 1) * 60);

    const finalEndHours = endHours + Math.floor(endMinutes / 60);
    const finalEndMinutes = endMinutes % 60;

    const endTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;

    onSearch({
      date: searchDate,
      startTime: searchTime,
      endTime,
      wing,
      floor: floor || undefined,
      roomType,
      isPrivate,
    });
  };

  return (
    <div
      className="p-4 rounded-xl shadow-lg"
      style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)'
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <MagnifyingGlass size={20} style={{ color: 'var(--color-text-muted)' }} />
        <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
          Book a Space
        </h2>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <CalendarBlank size={20} style={{ color: 'var(--color-text-muted)' }} />
        <input
          type="date"
          value={searchDate}
          min={new Date().toISOString().split('T')[0]}
          onChange={(e) => {
            const selectedDate = e.target.value;
            if (selectedDate) {
              const date = new Date(selectedDate + 'T00:00:00');
              const dayOfWeek = date.getDay();
              if (dayOfWeek === 0) {
                alert('The campus is closed on Sunday. Please select a different day.');
                return;
              }
            }
            setSearchDate(selectedDate);
          }}
          className="flex-1 outline-none text-base py-2 px-3 rounded-lg"
          style={{
            backgroundColor: 'var(--color-bg-muted)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)'
          }}
        />
      </div>

      <div className="flex gap-3 mb-3">
        <div className="flex items-center gap-3 flex-1">
          <Clock size={20} style={{ color: 'var(--color-text-muted)' }} />
          <select
            value={searchTime}
            onChange={(e) => setSearchTime(e.target.value)}
            className="flex-1 outline-none text-base py-2 px-3 rounded-lg"
            style={{
              backgroundColor: 'var(--color-bg-muted)',
              color: 'var(--color-text)',
              border: '1px solid var(--color-border)'
            }}
          >
            {availableTimeOptions.length === 0 ? (
              <option value="">No times available today</option>
            ) : (
              availableTimeOptions.map(time => {
                const [hour, minute] = time.split(':');
                const hour12 = parseInt(hour) > 12 ? parseInt(hour) - 12 : parseInt(hour) === 0 ? 12 : parseInt(hour);
                const amPm = parseInt(hour) >= 12 ? 'PM' : 'AM';
                return (
                  <option key={time} value={time}>
                    {hour12}:{minute} {amPm}
                  </option>
                );
              })
            )}
          </select>
        </div>

        <select
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          className="flex-1 outline-none text-base py-2 px-3 rounded-lg"
          style={{
            backgroundColor: 'var(--color-bg-muted)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)'
          }}
        >
          <option value="0.5">30 minutes</option>
          <option value="1">1 hour</option>
          <option value="1.5">1.5 hours</option>
          <option value="2">2 hours</option>
          <option value="2.5">2.5 hours</option>
          <option value="3">3 hours</option>
        </select>
      </div>

      <button
        onClick={() => setShowMoreFilters(!showMoreFilters)}
        className="flex items-center gap-2 text-sm font-semibold py-1 cursor-pointer"
        style={{ color: 'var(--color-primary)' }}
      >
        <FadersHorizontal size={16} />{showMoreFilters ? 'Less' : 'More'} Filters
      </button>
      {showMoreFilters && (
        <div className="mt-3 pt-3 border-t space-y-3" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
              Room Type
            </label>
            <div className="ml-2 flex flex-wrap gap-2">
              {['Classroom', 'Lab', 'Project Room'].map((typeOfRooms) => {
                const isSelected = roomType.includes(typeOfRooms);
                return (
                  <button
                    key={typeOfRooms}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setRoomType(roomType.filter(e => e !== typeOfRooms));
                      } else {
                        setRoomType([...roomType, typeOfRooms]);
                      }
                    }}
                    className="px-3 py-1.5 rounded-full text-sm font-semibold transition"
                    style={isSelected ? {
                      backgroundColor: 'var(--color-primary)',
                      color: 'white',
                    } : {
                      backgroundColor: 'var(--color-bg-muted)',
                      color: 'var(--color-text)',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    {typeOfRooms}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
              Private
            </label>
            <button
              type="button"
              onClick={() => setIsPrivate(!isPrivate)}
              className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors ml-2"
              style={{
                backgroundColor: isPrivate ? 'var(--color-primary)' : '#d1d5db',
              }}
            >
              <span
                className="inline-block h-4 w-4 transform rounded-full transition-transform"
                style={{
                  backgroundColor: 'white',
                  transform: isPrivate ? 'translateX(1.25rem)' : 'translateX(0.25rem)',
                }}
              />
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
              Wing
            </label>
            <select
              value={wing}
              onChange={(e) => setWing(e.target.value)}
              className="w-full outline-none text-base py-2 px-3 rounded-lg ml-2"
              style={{
                backgroundColor: 'var(--color-bg-muted)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)'
              }}
            >
              <option value="A-Wing" disabled>A-Wing</option>
              <option value="B-Wing" disabled>B-Wing</option>
              <option value="C-Wing" disabled>C-Wing</option>
              <option value="D-Wing">D-Wing</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
              Floor
            </label>
            <select
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
              className="w-full outline-none text-base py-2 px-3 rounded-lg ml-2"
              style={{
                backgroundColor: 'var(--color-bg-muted)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)'
              }}
            >
              <option value="">All</option>
              <option value="1">Floor 1</option>
              <option value="2">Floor 2</option>
              <option value="3">Floor 3</option>
            </select>
          </div>
        </div>
      )}
      <button
        onClick={handleSearch}
        className="w-full py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 mt-3"
        style={{
          backgroundColor: 'var(--color-primary)',
          color: 'white',
        }}
      >
        <MagnifyingGlass size={20} weight="bold" />
        Search Available Spaces
      </button>
    </div>
  );
}

