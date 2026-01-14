// lib/bookingEmailHelpers.ts
export interface BookingDetails {
  roomId: string | number;
  roomNumber: string;
  date: string;
  startTime: string;
  endTime: string;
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
export const createInviteLink = (booking: BookingDetails): string => {
  const params = new URLSearchParams({
    roomId: String(booking.roomId),
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
  });

  return `${window.location.origin}/bookings/new?${params.toString()}`;
};
