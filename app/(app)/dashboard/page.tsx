'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, FadersHorizontal, MapPin, PaperPlaneTilt, UserPlus, Users, Check, Book, MapTrifold, Star, Desktop } from 'phosphor-react';
import { ActionTile } from '../components/ActionTile';
import InviteModal from '../components/InviteFriendModal';
import { useCurrentUser } from '@/app/hooks/useAuth';


interface Room {
    id: string;
    room_number: string;
    capacity?: number | null;
    category?: string;
    floor?: string | number;
    wing?: {
        id: number;
        name: string;
        floor: number;
    } | null;
}

interface Booking {
    id: string | number;
    start_time: string;
    end_time: string;
    booking_type?: 'workstation' | 'entire_room';
    workstations_booked?: number | null;
    room: Room;
}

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

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async (): Promise<void> => {
        try {
            // Get user ID from sessionStorage
            const userId = typeof window !== 'undefined' ? sessionStorage.getItem('user_id') : null;
            
            if (!userId) {
                setLoading(false);
                return;
            }

            const response = await fetch(`/api/bookings?userId=${encodeURIComponent(userId)}`);
            const result: BookingsApiResponse = await response.json();

            if (result.success && result.data) {
                const now = new Date();
                const active: Booking[] = [];
                const upcoming: Booking[] = [];

                // Process upcoming bookings from the API response (past are not shown on dashboard)
                const allBookings = [...(result.data.upcoming || [])];

                // Separate active (currently happening) from upcoming (future)
                allBookings.forEach((booking: any) => {
                    const startTime = new Date(booking.start_time);
                    const endTime = new Date(booking.end_time);
                    
                    // Active: started but not ended yet
                    if (startTime <= now && endTime > now) {
                        active.push(booking as Booking);
                    } else if (startTime > now) {
                        // Upcoming: hasn't started yet
                        upcoming.push(booking as Booking);
                    }
                });

                upcoming.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

                setActiveBookings(active);
                setUpcomingBookings(upcoming.slice(0, 2));
            }
        } catch (error) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString: string): { month: string; day: number } => {
        const date = new Date(dateString);
        const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
        const day = date.getDate();
        return { month, day };
    };

    const formatTime = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const calculateDuration = (startTime: string, endTime: string): string => {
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

    const getBookingTypeLabel = (bookingType?: string): string => {
        return bookingType === 'entire_room' ? 'Full Room' : 'Workstation';
    };

    const getCategoryLabel = (category?: string): string => {
        if (!category) return 'Room';
        const categoryMap: { [key: string]: string } = {
            'classroom': 'Classroom',
            'lab': 'Lab',
            'study_space': 'Study Space',
            'office': 'Office',
            'washroom': 'Washroom'
        };
        return categoryMap[category] || category.charAt(0).toUpperCase() + category.slice(1);
    };

    const handleSeeOnMapClick = (booking: Booking) => {
        const roomNumber = booking.room.room_number;
        router.push(`/locate-room?room=${encodeURIComponent(roomNumber)}`);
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
                    <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name}!</h1>
                    <p className="text-white mt-1">Find your perfect space</p>

                    {/* Search Card */}
                    <div
                        className="mt-6 p-4 rounded-xl shadow-lg"
                        style={{
                            backgroundColor: 'var(--color-bg)',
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
                                                    className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${
                                                        isSelected
                                                            ? 'bg-blue-600 text-white'
                                                            : 'hover:opacity-80'
                                                        }`}
                                                    style={isSelected ? {} : {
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
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ml-2 ${isPrivate ? 'bg-blue-600' : 'bg-gray-300'
                                            }`}
                                    >
                                        <span
                                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPrivate ? 'translate-x-6' : 'translate-x-1'
                                                }`}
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
                    ) : (
                        <>
                            {activeBookings.length === 0 && upcomingBookings.length === 0 ? (
                                <div
                                    className="p-6 rounded-2xl text-center"
                                    style={{ backgroundColor: 'var(--color-bg)' }}
                                >
                                    <p style={{ color: 'var(--color-text-muted)' }}>
                                        No bookings yet. Book a space to get started!
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-3">
                                    {/* Active Bookings */}
                                    {activeBookings.map((booking) => {
                                        const { month, day } = formatDate(booking.start_time);
                                        const startTime = formatTime(booking.start_time);
                                        const endTime = formatTime(booking.end_time);
                                        const bookingDate = new Date(booking.start_time);
                                        const duration = calculateDuration(booking.start_time, booking.end_time);
                                        const bookingTypeLabel = getBookingTypeLabel(booking.booking_type);
                                        const categoryLabel = getCategoryLabel(booking.room.category);
                                        const workstationsBooked = booking.workstations_booked || 0;
                                        const capacity = booking.room.capacity || 0;
                                        const wingName = booking.room.wing?.name || 'Unknown';
                                        const floor = booking.room.wing?.floor || 'Unknown';

                                        return (
                                            <div
                                                key={booking.id}
                                                className="rounded-2xl shadow-md overflow-hidden flex-1 min-w-[340px] max-w-full"
                                                style={{
                                                    backgroundColor: 'var(--color-bg)'
                                                }}
                                            >
                                                {/* Green header */}
                                                <div
                                                    className="px-4 py-1.5 flex items-center justify-between text-white font-bold"
                                                    style={{ backgroundColor: 'var(--color-success)' }}
                                                >

                                                    <span>ACTIVE NOW</span>
                                                    <span>{bookingDate.toLocaleDateString('en-CA')}</span>
                                                </div>

                                                {/* Content */}
                                                <div className="p-3">
                                                    <div className="flex gap-3 mb-2">
                                                        <div
                                                            className="w-12 h-12 rounded-lg flex items-center justify-center"
                                                            style={{ backgroundColor: 'var(--color-bg-muted)' }}
                                                        >
                                                            <div
                                                                className="w-12 h-12 rounded-lg flex items-center justify-center"
                                                                style={{ backgroundColor: 'var(--color-success)' }}
                                                            >
                                                                <span className="exclamation-pulse" style={{
                                                                    color: 'white',
                                                                    fontSize: '32px',
                                                                    fontWeight: 'bold',
                                                                    lineHeight: '1'
                                                                }}>
                                                                    !
                                                                </span>
                                                            </div>

                                                        </div>
                                                        <div className="flex-1">
                                                            <h3 className="font-bold text-lg mb-1" style={{ color: 'var(--color-text)' }}>
                                                                {booking.room.room_number}
                                                            </h3>
                                                            <div className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                                                                <MapPin size={14} weight="fill" />
                                                                <span>IT Campus • {wingName} • Floor {floor}</span>
                                                            </div>
                                                            <span
                                                                className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                                                                style={{
                                                                    backgroundColor: '#FFF4E6',
                                                                    color: '#E67E00',
                                                                }}
                                                            >
                                                                {bookingTypeLabel}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Time and Duration Grid - Using inline styles */}
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }} className="mb-2">
                                                        <div>
                                                            <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                                                Time
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {startTime} - {endTime}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                                                Duration
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {duration}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                                                Capacity
                                                            </div>
                                                            <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                                <Users size={14} weight="fill" />
                                                                {capacity > 0 ? `${workstationsBooked}/${capacity} booked` : 'N/A'}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                                                Room Type
                                                            </div>
                                                            <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                                <Book size={14} weight="fill" />
                                                                {categoryLabel}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Action Buttons */}
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
                                                        <button
                                                        onClick={() => handleSeeOnMapClick(booking)}
                                                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <PaperPlaneTilt size={16} weight="regular" />
                                                            See on Map
                                                        </button>
                                                        <button
                                                        onClick={() => handleInviteClick(booking)}
                                                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <UserPlus size={16} weight="regular" />
                                                            Invite Friend
                                                        </button>
                                                    </div>

                                                    {/* Check In Button */}
                                                    <button
                                                        onClick={() => {
                                                            // Handle check in
                                                        }}
                                                        className="w-full py-3 rounded-xl font-bold text-white transition flex items-center justify-center gap-2"
                                                        style={{ backgroundColor: 'var(--color-success)' }}
                                                    >
                                                        <Check size={20} weight="bold" />
                                                        Check In Now
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* Upcoming Bookings */}
                                    {upcomingBookings.map((booking) => {
                                        const { month, day } = formatDate(booking.start_time);
                                        const startTime = formatTime(booking.start_time);
                                        const endTime = formatTime(booking.end_time);
                                        const bookingDate = new Date(booking.start_time);
                                        const duration = calculateDuration(booking.start_time, booking.end_time);
                                        const bookingTypeLabel = getBookingTypeLabel(booking.booking_type);
                                        const categoryLabel = getCategoryLabel(booking.room.category);
                                        const workstationsBooked = booking.workstations_booked || 0;
                                        const capacity = booking.room.capacity || 0;
                                        const wingName = booking.room.wing?.name || 'Unknown';
                                        const floor = booking.room.wing?.floor || 'Unknown';

                                        return (
                                            <div
                                                key={booking.id}
                                                className="rounded-2xl shadow-md overflow-hidden flex-1 min-w-[340px] max-w-full"
                                                style={{
                                                    backgroundColor: 'var(--color-bg)'
                                                }}
                                            >
                                                {/* Blue header */}
                                                <div
                                                    className="px-4 py-1.5 flex items-center justify-between text-white font-bold"
                                                    style={{ backgroundColor: 'var(--color-primary)' }}
                                                >
                                                    <span>UPCOMING</span>
                                                    <span>{bookingDate.toLocaleDateString('en-CA')}</span>
                                                </div>

                                                {/* Content */}
                                                <div className="p-3">
                                                    <div className="flex gap-3 mb-2">
                                                        <div
                                                            className="flex-shrink-0 rounded-lg flex flex-col items-center justify-center"
                                                            style={{
                                                                backgroundColor: 'var(--color-primary)',
                                                                width: '48px',
                                                                height: '48px',
                                                                minWidth: '48px',
                                                                minHeight: '48px',
                                                                maxWidth: '48px',
                                                                maxHeight: '48px'
                                                            }}
                                                        >
                                                            <div className="text-xs font-bold" style={{ color: 'white' }}>
                                                                {month}
                                                            </div>
                                                            <div className="text-xl font-bold" style={{ color: 'white', lineHeight: '1' }}>
                                                                {day}
                                                            </div>
                                                        </div>
                                                        <div className="flex-1">
                                                            <h3 className="font-bold text-lg mb-1" style={{ color: 'var(--color-text)' }}>
                                                                {booking.room.room_number}
                                                            </h3>
                                                            <div className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                                                                <MapPin size={14} weight="fill" />
                                                                <span>IT Campus • {wingName} • Floor {floor}</span>
                                                            </div>
                                                            <span
                                                                className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                                                                style={{
                                                                    backgroundColor: '#FFF4E6',
                                                                    color: '#E67E00',
                                                                }}
                                                            >
                                                                {bookingTypeLabel}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Time and Duration Grid - Using inline styles */}
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }} className="mb-2">
                                                        <div>
                                                            <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                                                Time
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {startTime} - {endTime}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Duration
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {duration}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Capacity
                                                            </div>
                                                            <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                                <Users size={14} weight="fill" />
                                                                {capacity > 0 ? `${workstationsBooked}/${capacity} booked` : 'N/A'}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Room Type
                                                            </div>
                                                            <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                                <Book size={14} weight="fill" />
                                                                {categoryLabel}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Action Buttons */}
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
                                                        <button
                                                            onClick={() => handleSeeOnMapClick(booking)}
                                                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <PaperPlaneTilt size={16} weight="regular" />
                                                            See on Map
                                                        </button>
                                                        <button
                                                            onClick={() => handleInviteClick(booking)}
                                                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <UserPlus size={16} weight="regular" />
                                                            Invite Friend
                                                        </button>
                                                    </div>

                                                    {/* Cancel Button */}
                                                    <button
                                                        onClick={() => {
                                                            if (confirm(`Cancel booking for ${booking.room.room_number}?`)) {
                                                                // Handle cancel
                                                            }
                                                        }}
                                                        className="w-full py-3 rounded-xl font-bold text-white transition"
                                                        style={{ backgroundColor: 'var(--color-error)' }}
                                                    >
                                                        Cancel Booking
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* View All Button - Mobile Only */}
                                    {(activeBookings.length > 0 || upcomingBookings.length > 0) && (
                                        <button
                                            onClick={() => router.push('/bookings')}
                                            className="md:hidden w-full py-3 rounded-xl font-semibold text-sm"
                                            style={{
                                                backgroundColor: 'var(--color-bg)',
                                                color: 'var(--color-primary)',
                                                border: '1px solid var(--color-border)',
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
        </div>
    );
}