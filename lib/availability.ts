// Unified availability calculation utilities
// This module provides timezone-safe date parsing and availability calculation
// that can be used for both class schedules and database bookings

import { SCHEDULE_DATA } from './scheduleData';
import { BUILDING_HOURS, TimeSlot, ClassSession } from './types';

// Helper to parse date string (YYYY-MM-DD) and get day of week (0=Sunday, 1=Monday, etc.)
// Uses explicit parsing to avoid timezone issues
export function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getDay();
}

// Helper to add minutes to a time string (HH:MM format)
export function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}

// Check if two time ranges overlap
export function timeOverlaps(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && start2 < end1;
}

// Get all scheduled classes for a specific date and room
// TODO: When database is integrated, also fetch bookings from database
export function getScheduledClassesForDate(room: string, date: string): TimeSlot[] {
  const dayOfWeek = getDayOfWeek(date);
  
  return SCHEDULE_DATA
    .filter(session => {
      if (session.room !== room) return false;
      if (!session.daysOfWeek.includes(dayOfWeek)) return false;
      if (date < session.startDate || date > session.endDate) return false;
      return true;
    })
    .map(session => session.timeSlot)
    .sort((a, b) => a.start.localeCompare(b.start));
}

// Get all booked time slots for a specific date and room
// Currently returns empty array, but will be extended to query database bookings
export async function getBookedSlotsForDate(room: string, date: string): Promise<TimeSlot[]> {
  // TODO: Query database for bookings where:
  // - classroom matches room
  // - booking_date matches date
  // - status is 'active'
  // - is_full_room is true (for now, we only care about full room bookings)
  
  // For now, return empty array
  return [];
}

// Check if a time slot is available (not blocked by classes or bookings)
export async function isTimeSlotAvailable(
  room: string,
  date: string,
  startTime: string,
  endTime: string
): Promise<boolean> {
  const dayOfWeek = getDayOfWeek(date);
  
  // Get building hours for this day
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  if (!hours) {
    return false; // Building is closed
  }

  // Check if within building hours
  if (startTime < hours.start || endTime > hours.end) {
    return false;
  }

  // Get scheduled classes
  const scheduledClasses = getScheduledClassesForDate(room, date);
  
  // Check if any class overlaps
  const classConflict = scheduledClasses.some(cls => 
    timeOverlaps(startTime, endTime, cls.start, cls.end)
  );
  if (classConflict) {
    return false;
  }

  // Block 30 minutes before each class start time (students arrive early)
  // For each class, check if the requested time overlaps with the 30-minute pre-class period
  for (const cls of scheduledClasses) {
    const preClassStart = addMinutes(cls.start, -30);
    const preClassEnd = cls.start;
    // Only block if the pre-class period is valid (not before building hours)
    if (preClassStart >= hours.start && timeOverlaps(startTime, endTime, preClassStart, preClassEnd)) {
      return false;
    }
  }

  // Get booked slots from database
  const bookedSlots = await getBookedSlotsForDate(room, date);
  
  // Check if any booking overlaps
  const bookingConflict = bookedSlots.some(booking =>
    timeOverlaps(startTime, endTime, booking.start, booking.end)
  );
  if (bookingConflict) {
    return false;
  }

  return true;
}

// Calculate available time slots for a classroom on a given date
// Returns all available 30-minute slots, or checks specific slots if filterStartTime/filterEndTime provided
export async function calculateAvailableSlots(
  room: string,
  date: string,
  filterStartTime?: string,
  filterEndTime?: string
): Promise<TimeSlot[]> {
  const dayOfWeek = getDayOfWeek(date);
  
  // Get building hours for this day
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  if (!hours) {
    return []; // Building is closed
  }

  const scheduledClasses = getScheduledClassesForDate(room, date);
  const bookedSlots = await getBookedSlotsForDate(room, date);
  
  // Create pre-class blocking slots (30 minutes before each class)
  const preClassSlots: TimeSlot[] = scheduledClasses
    .map(cls => {
      const preClassStart = addMinutes(cls.start, -30);
      // Only add pre-class slot if it's within building hours
      if (preClassStart >= hours.start) {
        return { start: preClassStart, end: cls.start };
      }
      return null;
    })
    .filter((slot): slot is TimeSlot => slot !== null);
  
  // Combine all blocked slots: classes, pre-class periods, and bookings
  const allBlockedSlots = [...scheduledClasses, ...preClassSlots, ...bookedSlots].sort((a, b) => 
    a.start.localeCompare(b.start)
  );

  const buildingOpenTime = hours.start;
  const buildingCloseTime = hours.end;

  // If filtering by specific time slot, check if that slot is available
  if (filterStartTime && filterEndTime) {
    // Check if within building hours
    if (filterStartTime < buildingOpenTime || filterEndTime > buildingCloseTime) {
      return [];
    }

    // Check if overlaps with any blocked slot (includes pre-class periods)
    const conflicts = allBlockedSlots.some(blocked =>
      timeOverlaps(filterStartTime, filterEndTime, blocked.start, blocked.end)
    );

    if (conflicts) {
      return [];
    }

    // The slot is available
    return [{ start: filterStartTime, end: filterEndTime }];
  }

  // If filtering by start time only, calculate a 30-minute slot
  if (filterStartTime) {
    const filterEndTimeCalc = addMinutes(filterStartTime, 30);

    // Check if within building hours
    if (filterStartTime < buildingOpenTime || filterEndTimeCalc > buildingCloseTime) {
      return [];
    }

    // Check if overlaps with any blocked slot (includes pre-class periods)
    const conflicts = allBlockedSlots.some(blocked =>
      timeOverlaps(filterStartTime, filterEndTimeCalc, blocked.start, blocked.end)
    );

    if (conflicts) {
      return [];
    }

    // The slot is available
    return [{ start: filterStartTime, end: filterEndTimeCalc }];
  }

  // No filter - return all available slots for the day
  const availableSlots: TimeSlot[] = [];
  let currentStart = buildingOpenTime;

  for (const blocked of allBlockedSlots) {
    // If there's a gap before this blocked slot, add it as available
    if (currentStart < blocked.start) {
      availableSlots.push({
        start: currentStart,
        end: blocked.start,
      });
    }
    // Move currentStart to the end of this blocked slot
    currentStart = blocked.end;
  }

  // Add remaining time until building closes
  if (currentStart < buildingCloseTime) {
    availableSlots.push({
      start: currentStart,
      end: buildingCloseTime,
    });
  }

  // Filter out slots with zero duration
  return availableSlots.filter(slot => slot.start < slot.end);
}

// Blocked slot with type information
export interface BlockedSlot extends TimeSlot {
  type: 'class' | 'booking';
}

// Get all blocked time slots (classes + bookings) for a specific date and room with type information
export async function getAllBlockedSlots(room: string, date: string): Promise<BlockedSlot[]> {
  const scheduledClasses = getScheduledClassesForDate(room, date);
  const bookedSlots = await getBookedSlotsForDate(room, date);
  
  const classBlocks: BlockedSlot[] = scheduledClasses.map(slot => ({ ...slot, type: 'class' as const }));
  const bookingBlocks: BlockedSlot[] = bookedSlots.map(slot => ({ ...slot, type: 'booking' as const }));
  
  return [...classBlocks, ...bookingBlocks].sort((a, b) => a.start.localeCompare(b.start));
}

// Get classes and bookings separately (for API endpoints that need them separately)
export async function getBlockedSlotsSeparated(room: string, date: string): Promise<{ classes: TimeSlot[]; bookings: TimeSlot[] }> {
  const scheduledClasses = getScheduledClassesForDate(room, date);
  const bookedSlots = await getBookedSlotsForDate(room, date);
  return {
    classes: scheduledClasses,
    bookings: bookedSlots,
  };
}

// Check if a room has a class starting at 08:30 on a given date
// (Kept for backward compatibility with schedule page)
export function has0830Class(room: string, date: string): boolean {
  const scheduledClasses = getScheduledClassesForDate(room, date);
  return scheduledClasses.some(cls => cls.start === '08:30');
}

// Get all pre-class blocking slots (30 minutes before each class) for a room on a date
export function getPreClassBlockingSlots(room: string, date: string): TimeSlot[] {
  const dayOfWeek = getDayOfWeek(date);
  const hours = BUILDING_HOURS.getHours(dayOfWeek);
  if (!hours) {
    return []; // Building is closed
  }
  
  const scheduledClasses = getScheduledClassesForDate(room, date);
  return scheduledClasses
    .map(cls => {
      const preClassStart = addMinutes(cls.start, -30);
      // Only add pre-class slot if it's within building hours
      if (preClassStart >= hours.start) {
        return { start: preClassStart, end: cls.start };
      }
      return null;
    })
    .filter((slot): slot is TimeSlot => slot !== null);
}
