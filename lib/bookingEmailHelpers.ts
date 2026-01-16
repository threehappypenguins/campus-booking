// lib/bookingEmailHelpers.ts
export interface BookingDetails {
  bookingId: string;
  roomId: string | number;
  roomNumber: string;
  date: string;
  startTime: string;
  endTime: string;
  startDateTime?: string;
  endDateTime?: string;
  wing: string;
  floor: string | number;
  hostName?: string;
  companyName?: string;
  logoUrl?: string;
}

/**
 * Generate a full URL for the booking link
 * This is safe to use in the frontend
 */
export const createShareLink = (token: string): string => {
  return `${window.location.origin}/share/booking/${token}`;
};
