'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, FadersHorizontal, MapTrifold, Star, Desktop } from 'phosphor-react';
import { ActionTile } from '@/app/components/ActionTile';
import InviteModal from '@/app/components/InviteFriendModal';
import RoomMapModal from '@/app/components/RoomMapModal';
import { useCurrentUser } from '@/app/hooks/useAuth';
import { fetchWithAuth } from '@/lib/api';
import BookingCard from '@/app/components/BookingCard';
import type { Booking } from '@/app/api/bookings/route';


interface BookingsApiResponse {
    success: boolean;
    data: {
        upcoming: Booking[];
        past: Booking[];
    };
}

// Helper function to get next available 30-minute time slot
const getNextTimeSlot = (): string => {
    const now = new Date();
    const minutes = now.getMinutes();
    const hours = now.getHours();
    
    // Round up to next 30-minute mark
    let nextMinutes = minutes <= 30 ? 30 : 60;
    let nextHours = hours;
    
    if (nextMinutes === 60) {
        nextMinutes = 0;
        nextHours = hours + 1;
    }
    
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

export default function DashboardPage(){
    const router = useRouter();
    const user = useCurrentUser();
    const [searchDate, setSearchDate] = useState<string>(() => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    });
    const [searchTime, setSearchTime] = useState<string>(() => getNextTimeSlot());
    const [duration, setDuration] = useState<string>('0.5');
    const [availableTimeOptions, setAvailableTimeOptions] = useState<string[]>([]);

    // Generate available time options based on selected date
    useEffect(() => {
        const allTimes = [
            '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
            '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
            '14:00', '14:30', '15:00', '15:30', '16:00'
        ];

        const today = new Date().toISOString().split('T')[0];
        
        if (searchDate === today) {
            // Only show times from current time onwards
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            
            const filteredTimes = allTimes.filter(time => {
                const [hour, minute] = time.split(':').map(Number);
                if (hour > currentHour) return true;
                if (hour === currentHour && minute > currentMinute) return true;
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
            if (filteredTimes.length > 0) {
                setSearchTime(filteredTimes[0]);
            }
        } else {
            // Future date - show all times
            setAvailableTimeOptions(allTimes);
            // Set to earliest available time (08:00)
            setSearchTime(allTimes[0]);
        }
    }, [searchDate]);

    const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
    const [roomType, setRoomType] = useState<string[]>(['Classroom', 'Lab', 'Project Room']);
    const [isPrivate, setIsPrivate] = useState<boolean>(false);
    const [equipment, setEquipment] = useState<string[]>([]);
    const [campus, setCampus] = useState<string>('it-campus');
    const [building, setBuilding] = useState<string>('itc');
    const [wing, setWing] = useState<string>('D-Wing');
    const [floor, setFloor] = useState<string>('');

    // Invite Modal State
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
    const [showMapModal, setShowMapModal] = useState(false);
    const [mapRoomId, setMapRoomId] = useState<string | null>(null);

    const handleSearch = (): void => {
        const [hours, minutes] = searchTime.split(':').map(Number);
        const durationHours = parseFloat(duration);
        const endHours = hours + Math.floor(durationHours);
        const endMinutes = minutes + ((durationHours % 1) * 60);

        const finalEndHours = endHours + Math.floor(endMinutes / 60);
        const finalEndMinutes = endMinutes % 60;

        const endTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;

        // Build query params
        const params = new URLSearchParams({
            date: searchDate,
            startTime: searchTime,
            endTime: endTime,
            wing,
            roomType: roomType.join(','),
        });

        // Only add optional params if they have values
        if (floor) params.append('floor', floor);
        if (isPrivate) params.append('isPrivate', 'true');

        router.push(`/search?${params.toString()}`);
    };

    const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
    const [upcomingBookings, setUpcomingBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [bookingError, setBookingError] = useState<string | null>(null);

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async (): Promise<void> => {
        try {
            setLoading(true);
            setBookingError(null);
            const response = await fetchWithAuth('/api/bookings');
            const result: BookingsApiResponse = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result?.message || 'Failed to fetch bookings');
            }

            // Handle case where data might be undefined or empty
            if (!result.data) {
                setActiveBookings([]);
                setUpcomingBookings([]);
                return;
            }

            const now = new Date();
            const active: Booking[] = [];
            const upcoming: Booking[] = [];

            // Process upcoming bookings (bookings that haven't ended yet)
            const upcomingBookings = result.data.upcoming || [];

            upcomingBookings.forEach(booking => {
                const startTime = new Date(booking.start_time);
                const endTime = new Date(booking.end_time);

                // Active: currently happening (started and not ended)
                if (startTime <= now && endTime > now) {
                    active.push(booking);
                } 
                // Upcoming: future bookings (not started yet)
                else if (startTime > now) {
                    upcoming.push(booking);
                }
                // If booking has ended but is still in "upcoming" array, skip it
            });

            // Sort upcoming by start time
            upcoming.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
            // Sort active by start time
            active.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

            // Limit to 3 cards total (prioritize active, then fill with upcoming)
            const maxCards = 3;
            const activeLimited = active.slice(0, maxCards);
            const remainingSlots = Math.max(maxCards - activeLimited.length, 0);
            const upcomingLimited = remainingSlots > 0 ? upcoming.slice(0, remainingSlots) : [];

            setActiveBookings(activeLimited);
            setUpcomingBookings(upcomingLimited);
        } catch (error) {
            setBookingError(error instanceof Error ? error.message : 'Failed to fetch bookings');
            setActiveBookings([]);
            setUpcomingBookings([]);
        } finally {
            setLoading(false);
        }
    };

    const formatTime = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const handleSeeOnMapClick = (booking: Booking) => {
        const roomNumber = booking.room.room_number;
        setMapRoomId(roomNumber);
        setShowMapModal(true);
    }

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

    const handleCancel = async (booking: Booking) => {
        if (!confirm(`Are you sure you want to cancel your booking for ${booking.room.room_number}?`)) {
            return;
        }

        // Optimistically update the UI
        setActiveBookings((prev) => prev.filter((b) => b.id !== booking.id));
        setUpcomingBookings((prev) => prev.filter((b) => b.id !== booking.id));

        try {
            const response = await fetchWithAuth(`/api/bookings/${booking.id}`, {
                method: 'DELETE',
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to cancel booking');
            }

            // Refetch bookings to ensure consistency
            await fetchBookings();
        } catch (err) {
            // Refetch on error to restore correct state
            await fetchBookings();
            setBookingError(err instanceof Error ? err.message : 'Failed to cancel booking');
        }
    };

    return (
        <div style={{ backgroundColor: 'var(--color-bg-muted)', margin: -1 }}>
            {/* Header Section */}
            <div
                className="p-6 md:px-8 lg:px-20 xl:px-32"
                style={{
                    backgroundColor: 'var(--color-primary-dark)'
                }}
            >
                <div className="mx-auto max-w-6xl">
                    <h1 className="text-2xl font-bold text-white">
                        Welcome back, {user?.user_metadata?.full_name || user?.email || 'there'}!
                    </h1>
                    <p className="text-white mt-1">Find your perfect space</p>

                    {/* Search Card */}
                    <div
                        className="mt-6 p-4 rounded-xl shadow-lg"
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
                </div>
            </div>

            {/* Your Bookings Section */}
            <div className="p-4 md:px-8 lg:px-20 xl:px-32">
                <div className="mx-auto max-w-6xl">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
                            Your Bookings
                        </h2>
                        {(activeBookings.length > 0 || upcomingBookings.length > 0) && (
                            <button
                                onClick={() => router.push('/bookings')}
                                className="hidden md:block text-sm font-semibold hover:underline"
                                style={{ color: 'var(--color-primary)' }}
                            >
                                View All Bookings
                            </button>
                        )}
                    </div>

                    {loading ? (
                        <div className="text-center py-8" style={{ color: 'var(--color-text-muted)' }}>
                            Loading bookings...
                        </div>
                    ) : bookingError ? (
                        <div
                            className="p-6 rounded-2xl text-center border"
                            style={{ 
                                backgroundColor: 'var(--color-surface)',
                                borderColor: 'var(--color-border)',
                            }}
                        >
                            <p style={{ color: 'var(--color-error)' }}>
                                {bookingError}
                            </p>
                        </div>
                    ) : (
                        <>
                            {activeBookings.length === 0 && upcomingBookings.length === 0 ? (
                                <div
                                    className="p-6 rounded-2xl text-center border"
                                    style={{ 
                                        backgroundColor: 'var(--color-surface)',
                                        borderColor: 'var(--color-border)',
                                    }}
                                >
                                    <p style={{ color: 'var(--color-text-muted)' }}>
                                        No bookings yet. Book a space to get started!
                                    </p>
                                </div>
                            ) : (
                                <div 
                                    className="grid gap-3"
                                    style={{
                                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                                    }}
                                >
                                    {/* Active Bookings */}
                                    {activeBookings.map((booking) => (
                                        <BookingCard
                                            key={booking.id}
                                            booking={booking}
                                            variant="active"
                                            onSeeOnMap={handleSeeOnMapClick}
                                            onInvite={handleInviteClick}
                                        />
                                    ))}

                                    {/* Upcoming Bookings */}
                                    {upcomingBookings.map((booking) => (
                                        <BookingCard
                                            key={booking.id}
                                            booking={booking}
                                            variant="upcoming"
                                            onSeeOnMap={handleSeeOnMapClick}
                                            onInvite={handleInviteClick}
                                            onCancel={handleCancel}
                                        />
                                    ))}

                                    {/* View All Button - Mobile Only */}
                                    {(activeBookings.length > 0 || upcomingBookings.length > 0) && (
                                        <button
                                            onClick={() => router.push('/bookings')}
                                            className="md:hidden w-full py-3 rounded-xl font-semibold text-sm border"
                                            style={{
                                                backgroundColor: 'var(--color-surface)',
                                                color: 'var(--color-primary)',
                                                borderColor: 'var(--color-border)',
                                            }}
                                        >
                                            View All Bookings
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="p-4 md:px-8 lg:px-20 xl:px-32">
                <div className="mx-auto max-w-6xl" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    {/* Campus Map */}
                    <ActionTile
                        label="Map Search"
                        icon={<MapTrifold size={24} weight="duotone" style={{ color: '#2196F3' }} />}
                        bgColor="#E3F2FD"
                        onClick={() => router.push('/map')}

                    />

                    {/* Available Now */}
                    <ActionTile
                        label="Search By Time Block"
                        icon={<Desktop size={24} weight="duotone" style={{ color: '#4CAF50' }} />}
                        bgColor="#E8F5E9"
                        onClick={() => router.push('/schedule')}
                    />


                    {/* Favorites */}
                    <ActionTile
                        label="Favourites"
                        icon={<Star size={24} weight="duotone" style={{ color: '#FBC02D' }} />}
                        bgColor="#F3E5F5"
                        onClick={() => router.push('/favorites')}
                        disabled
                    />

                    {/* Recent */}
                    <ActionTile
                        label="Recent"
                        icon={<Clock size={24} weight="duotone" style={{ color: '#9C27B0' }} />}
                        bgColor="#F3E5F5"
                        onClick={() => router.push('/recent')}
                        disabled
                    />
                </div>
            </div>
            {/* Invite Modal */}
            {selectedBooking && (
                <InviteModal
                    isOpen={showInviteModal}
                    onClose={() => setShowInviteModal(false)}
                    booking={selectedBooking}
                />
            )}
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
        </div>
    );
}

