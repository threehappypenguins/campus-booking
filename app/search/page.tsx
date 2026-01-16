'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, FadersHorizontal, MapPin, Users, Desktop, ArrowLeft, MapTrifold, ProjectorScreen, Wheelchair } from 'phosphor-react';
import { BUILDING_HOURS } from '@/lib/types';
import { getDayOfWeek } from '@/lib/availability';
import RoomMapModal from '@/app/components/RoomMapModal';
import { fetchWithAuth } from '@/lib/api';

interface AvailableRoom {
    id: string | number;
    room_number: string;
    floor: string | number;
    wing: string;
    building: string;
    campus: string;
    workstations: number | null;
    seats_available: number | null;
    room_type: string;
    is_private: boolean;
    equipment: string[];
    available_until: string;
    isAccessible: boolean;
    hasProjector: boolean;
}

interface SearchResponse {
    success: boolean;
    message?: string;
    data: {
        rooms: AvailableRoom[];
        total: number;
    };
}

// Helper function to get URL parameters
const getUrlParams = () => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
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

// Helper function to check if a date is in the past
const isPastDate = (dateStr: string): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const [year, month, day] = dateStr.split('-').map(Number);
    const checkDate = new Date(year, month - 1, day);
    checkDate.setHours(0, 0, 0, 0);
    
    return checkDate < today;
};

// Helper function to check if time is in the past for today
const isPastTime = (dateStr: string, timeStr: string): boolean => {
    const today = new Date().toISOString().split('T')[0];
    
    if (dateStr !== today) {
        return false; // Future dates are never in the past
    }
    
    const now = new Date();
    const [hour, minute] = timeStr.split(':').map(Number);
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    if (hour < currentHour) return true;
    if (hour === currentHour && minute <= currentMinute) return true;
    
    return false;
};

export default function SearchPage() {
    const router = useRouter();
    
    // Initialize state from URL params using window.location.search
    const [searchDate, setSearchDate] = useState<string>('');
    const [searchTime, setSearchTime] = useState<string>('09:00');
    const [duration, setDuration] = useState<string>('0.5');
    const [endTime, setEndTime] = useState<string>('09:30');
    const [availableTimeOptions, setAvailableTimeOptions] = useState<string[]>([]);

    const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
    const [roomType, setRoomType] = useState<string[]>(['Classroom', 'Lab', 'Project Room']);
    const [isPrivate, setIsPrivate] = useState<boolean>(false);
    const [hasProjector, setHasProjector] = useState<boolean>(false);
    const [campus, setCampus] = useState<string>('it-campus');
    const [building, setBuilding] = useState<string>('itc');
    const [wing, setWing] = useState<string>('D-Wing');
    const [floor, setFloor] = useState<string>('');

    const [hasAutoSearched, setHasAutoSearched] = useState(false);
    const [results, setResults] = useState<AvailableRoom[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [totalResults, setTotalResults] = useState<number>(0);
    const [error, setError] = useState<string | null>(null);
    const [showMapModal, setShowMapModal] = useState(false);
    const [mapRoomId, setMapRoomId] = useState<string | null>(null);

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Check if a date is Sunday (0 = Sunday)
    const isSunday = (dateStr: string): boolean => {
        const [year, month, day] = dateStr.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.getDay() === 0;
    };

    // Initialize state from URL parameters on mount
    useEffect(() => {
        const params = getUrlParams();
        
        const dateFromUrl = params.get('date');
        
        if (dateFromUrl) setSearchDate(dateFromUrl);
        if (params.get('startTime')) setSearchTime(params.get('startTime')!);
        if (params.get('duration')) setDuration(params.get('duration')!);
        if (params.get('endTime')) setEndTime(params.get('endTime')!);
        if (params.get('roomType')) setRoomType(params.get('roomType')!.split(','));
        if (params.get('isPrivate')) setIsPrivate(params.get('isPrivate') === 'true');
        if (params.get('hasProjector')) setHasProjector(params.get('hasProjector') === 'true');
        if (params.get('campus')) setCampus(params.get('campus')!);
        if (params.get('building')) setBuilding(params.get('building')!);
        if (params.get('wing')) setWing(params.get('wing')!);
        if (params.get('floor')) setFloor(params.get('floor')!);

        // Check if we should auto-search (has required params)
        const hasRequiredParams = dateFromUrl && params.get('startTime') && params.get('endTime') && params.get('wing');
        if (hasRequiredParams) {
            // Trigger search after state is set
            setTimeout(() => {
                setHasAutoSearched(true);
            }, 50);
        }
    }, []);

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
            
            const filteredTimes = allTimes.filter(time => {
                const [hour, minute] = time.split(':').map(Number);
                if (hour > currentHour) return true;
                if (hour === currentHour && minute > currentMinute) return true;
                return false;
            });
            
            setAvailableTimeOptions(filteredTimes);
            
            // Set to earliest available time
            if (filteredTimes.length > 0) {
                setSearchTime(filteredTimes[0]);
            }
        } else if (searchDate) {
            // Future date - show all times
            setAvailableTimeOptions(allTimes);
            // Set to earliest available time
            setSearchTime(allTimes[0]);
        }
    }, [searchDate]);

    // Auto-search when hasAutoSearched flag is set
    useEffect(() => {
        if (hasAutoSearched && searchDate && wing) {
            fetchResults();
        }
    }, [hasAutoSearched]);

    const fetchResults = async () => {
        if (!searchDate) {
            setError('Please select a date');
            return;
        }

        if (!wing) {
            setError('Please select a wing');
            return;
        }

        // Validate that the date is not in the past
        if (isPastDate(searchDate)) {
            setError('Cannot search for past dates. Please select today or a future date.');
            setResults([]);
            setTotalResults(0);
            setLoading(false);
            return;
        }

        // Check if selected date/time is in the past
        if (isPastTime(searchDate, searchTime)) {
            setError('Cannot search for times in the past. Please select a future time.');
            setResults([]);
            setTotalResults(0);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // Recalculate end time based on start time and duration
            const [hours, minutes] = searchTime.split(':').map(Number);
            const durationHours = parseFloat(duration);
            const endHours = hours + Math.floor(durationHours);
            const endMinutes = minutes + ((durationHours % 1) * 60);

            const finalEndHours = endHours + Math.floor(endMinutes / 60);
            const finalEndMinutes = endMinutes % 60;

            const calculatedEndTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;

            const params = new URLSearchParams({
                date: searchDate,
                wing: wing,
                startTime: searchTime,
                endTime: calculatedEndTime,
            });

            if (floor) params.append('floor', floor);
            if (roomType.length > 0) params.append('roomType', roomType.join(','));
            if (isPrivate) params.append('isPrivate', 'true');
            if (hasProjector) params.append('hasProjector', 'true');

            const response = await fetchWithAuth(`/api/search?${params.toString()}`);
            const data: SearchResponse = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to fetch available rooms');
            }

            setResults(data.data.rooms);
            setTotalResults(data.data.total);
            setEndTime(calculatedEndTime); // Update state with calculated end time
        } catch (error) {
            console.error('Error fetching results:', error);
            setError(error instanceof Error ? error.message : 'An error occurred');
            setResults([]);
            setTotalResults(0);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        await fetchResults();
    };

    const formatTime = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const handleSeeOnMap = (roomNumber: string) => {
        setMapRoomId(roomNumber);
        setShowMapModal(true);
    };

    return (
        <div style={{ backgroundColor: 'var(--color-bg-muted)', minHeight: '100vh' }}>
            {/* Header Section with Blue Background */}
            <div className="p-6 md:px-8 lg:px-20 xl:px-32" style={{ backgroundColor: 'var(--color-primary-dark)' }}>
                <div className="mx-auto max-w-6xl">
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="flex items-center gap-2 text-white mb-4 hover:opacity-80"
                    >
                        <ArrowLeft size={20} />
                        <span>Back to Dashboard</span>
                    </button>

                    <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                        Search Available Spaces
                    </h1>
                    <p className="text-white">
                        {totalResults > 0 ? `Found ${totalResults} available room${totalResults !== 1 ? 's' : ''}` : 'Modify your search to find rooms'}
                    </p>

                    {/* Search Card */}
                    <div
                        className="mt-6 p-4 rounded-xl shadow-lg "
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
                                min={today}
                                onChange={(e) => {
                                    const selectedDate = e.target.value;
                                    if (selectedDate && isSunday(selectedDate)) {
                                        setSearchDate('');
                                        setError('The building is closed on Sunday. Please select a different day.');
                                    } else {
                                        setSearchDate(selectedDate);
                                        setError(null);
                                    }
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
                                        <option value="">No times available</option>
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
                                        Projector Required
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setHasProjector(!hasProjector)}
                                        className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors ml-2"
                                        style={{
                                            backgroundColor: hasProjector ? 'var(--color-primary)' : '#d1d5db',
                                        }}
                                    >
                                        <span
                                            className="inline-block h-4 w-4 transform rounded-full transition-transform"
                                            style={{
                                                backgroundColor: 'white',
                                                transform: hasProjector ? 'translateX(1.25rem)' : 'translateX(0.25rem)',
                                            }}
                                        />
                                    </button>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                                        Campus
                                    </label>
                                    <select
                                        value={campus}
                                        onChange={(e) => setCampus(e.target.value)}
                                        className="w-full outline-none text-base py-2 px-3 rounded-lg ml-2"
                                        style={{
                                            backgroundColor: 'var(--color-bg-muted)',
                                            color: 'var(--color-text)',
                                            border: '1px solid var(--color-border)'
                                        }}
                                    >
                                        <option value="it-campus">IT Campus</option>
                                        <option value="waterfront" disabled>Waterfront Campus</option>
                                        <option value="ivany" disabled>Ivany Campus</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                                        Building
                                    </label>
                                    <select
                                        value={building}
                                        onChange={(e) => setBuilding(e.target.value)}
                                        className="w-full outline-none text-base py-2 px-3 rounded-lg ml-2"
                                        style={{
                                            backgroundColor: 'var(--color-bg-muted)',
                                            color: 'var(--color-text)',
                                            border: '1px solid var(--color-border)'
                                        }}
                                    >
                                        <option value="itc">IT Campus - Main Building</option>
                                        <option value="annex" disabled>IT Campus - Annex</option>
                                    </select>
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
                            disabled={loading || !searchDate || !wing || availableTimeOptions.length === 0}
                            className="w-full py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 mt-3 disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{
                                backgroundColor: 'var(--color-primary)',
                                color: 'white',
                            }}
                        >
                            <MagnifyingGlass size={20} weight="bold" />
                            {loading ? 'Searching...' : 'Search Available Spaces'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="p-4 md:px-8 lg:px-20 xl:px-32">
                    <div className="mx-auto max-w-6xl">
                        <div
                            className="p-4 rounded-lg mt-4 border"
                            style={{
                                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                borderColor: 'var(--color-error)',
                                color: 'var(--color-error)',
                            }}
                        >
                            {error}
                        </div>
                    </div>
                </div>
            )}

            {/* Results Section */}
            <div className="p-4 md:px-8 lg:px-20 xl:px-32">
                <div className="mx-auto max-w-6xl">
                    {loading ? (
                        <div className="text-center py-12">
                            <div
                                className="inline-block animate-spin rounded-full h-12 w-12 border-b-2"
                                style={{ borderColor: 'var(--color-primary)' }}
                            ></div>
                            <p className="mt-4" style={{ color: 'var(--color-text-muted)' }}>
                                Searching for available rooms...
                            </p>
                        </div>
                    ) : results.length === 0 && !error ? (
                        <div
                            className="text-center py-12 p-6 rounded-xl"
                            style={{
                                backgroundColor: 'var(--color-surface)',
                                border: '1px solid var(--color-border)',
                            }}
                        >
                            <Desktop size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 1rem' }} />
                            <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>
                                No rooms available
                            </h3>
                            <p style={{ color: 'var(--color-text-muted)' }}>Try adjusting your search filters or selecting a different time.</p>
                        </div>
                    ) : results.length > 0 ? (
                        <div>
                            <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>
                                Available Rooms ({totalResults})
                            </h2>

                            {/* Group results by room type */}
                            <div className="space-y-8">
                                {/* Classrooms Section */}
                                {results.filter(r => r.room_type === 'Classroom').length > 0 && (
                                    <div>
                                        <h3 
                                            className="text-xl font-bold mb-4 pb-2 border-b"
                                            style={{ 
                                                color: 'var(--color-primary)',
                                                borderColor: 'var(--color-border)',
                                            }}
                                        >
                                            Classrooms ({results.filter(r => r.room_type === 'Classroom').length})
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {results.filter(r => r.room_type === 'Classroom').map((room) => (
                                                <div
                                                    key={room.id}
                                                    className="p-6 rounded-xl shadow-md"
                                                    style={{
                                                        backgroundColor: 'var(--color-surface)',
                                                        border: '1px solid var(--color-border)',
                                                    }}
                                                >
                                                    {/* Room Header */}
                                                    <div className="flex items-start justify-between mb-3">
                                                        <h3 className="text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                                                            {room.room_number}
                                                        </h3>
                                                        <span
                                                            className="px-3 py-1 rounded-full text-xs font-semibold"
                                                            style={{
                                                                backgroundColor: room.is_private 
                                                                    ? 'rgba(0, 166, 214, 0.1)' 
                                                                    : 'rgba(230, 161, 0, 0.1)',
                                                                color: room.is_private 
                                                                    ? 'var(--color-accent)' 
                                                                    : 'var(--color-warning)',
                                                            }}
                                                        >
                                                            {room.room_type}
                                                        </span>
                                                    </div>

                                                    {/* Location */}
                                                    <div className="flex items-center gap-1 text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                                                        <MapPin size={14} weight="fill" />
                                                        <span>
                                                            {room.wing} • Floor {room.floor}
                                                        </span>
                                                    </div>

                                                    {/* Room Features - Badges */}
                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {room.workstations !== null && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Users size={16} weight="duotone" />
                                                                <span>{room.workstations} workstations</span>
                                                            </div>
                                                        )}
                                                        {room.isAccessible && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Wheelchair size={16} weight="duotone" />
                                                                <span>Accessible</span>
                                                            </div>
                                                        )}
                                                        {room.hasProjector && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <ProjectorScreen size={16} weight="duotone" />
                                                                <span>Projector</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Room Details */}
                                                    <div className="space-y-3 mb-4">
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Available Until
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {formatTime(room.available_until)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Action Buttons */}
                                                    <div className="space-y-2">
                                                        <button
                                                            onClick={() => handleSeeOnMap(room.room_number)}
                                                            className="w-full py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <MapTrifold size={16} weight="regular" />
                                                            See on Map
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                router.push(`/book?roomId=${room.id}&date=${searchDate}&startTime=${searchTime}&endTime=${endTime}`)
                                                            }
                                                            className="w-full py-2 px-4 rounded-lg font-bold text-white text-sm transition"
                                                            style={{ backgroundColor: 'var(--color-primary)' }}
                                                        >
                                                            Book Room
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Labs Section */}
                                {results.filter(r => r.room_type === 'Lab').length > 0 && (
                                    <div>
                                        <h3 
                                            className="text-xl font-bold mb-4 pb-2 border-b"
                                            style={{ 
                                                color: 'var(--color-primary)',
                                                borderColor: 'var(--color-border)',
                                            }}
                                        >
                                            Labs ({results.filter(r => r.room_type === 'Lab').length})
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {results.filter(r => r.room_type === 'Lab').map((room) => (
                                                <div
                                                    key={room.id}
                                                    className="p-6 rounded-xl shadow-md"
                                                    style={{
                                                        backgroundColor: 'var(--color-surface)',
                                                        border: '1px solid var(--color-border)',
                                                    }}
                                                >
                                                    {/* Same structure as Classroom */}
                                                    <div className="flex items-start justify-between mb-3">
                                                        <h3 className="text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                                                            {room.room_number}
                                                        </h3>
                                                        <span
                                                            className="px-3 py-1 rounded-full text-xs font-semibold"
                                                            style={{
                                                                backgroundColor: room.is_private 
                                                                    ? 'rgba(0, 166, 214, 0.1)' 
                                                                    : 'rgba(230, 161, 0, 0.1)',
                                                                color: room.is_private 
                                                                    ? 'var(--color-accent)' 
                                                                    : 'var(--color-warning)',
                                                            }}
                                                        >
                                                            {room.room_type}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center gap-1 text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                                                        <MapPin size={14} weight="fill" />
                                                        <span>
                                                            {room.wing} • Floor {room.floor}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {room.workstations !== null && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Users size={16} weight="duotone" />
                                                                <span>{room.workstations} workstations</span>
                                                            </div>
                                                        )}
                                                        {room.isAccessible && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Wheelchair size={16} weight="duotone" />
                                                                <span>Accessible</span>
                                                            </div>
                                                        )}
                                                        {room.hasProjector && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <ProjectorScreen size={16} weight="duotone" />
                                                                <span>Projector</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-3 mb-4">
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Available Until
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {formatTime(room.available_until)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <button
                                                            onClick={() => handleSeeOnMap(room.room_number)}
                                                            className="w-full py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <MapTrifold size={16} weight="regular" />
                                                            View on Map
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                router.push(`/book?roomId=${room.id}&date=${searchDate}&startTime=${searchTime}&endTime=${endTime}`)
                                                            }
                                                            className="w-full py-2 px-4 rounded-lg font-bold text-white text-sm transition"
                                                            style={{ backgroundColor: 'var(--color-primary)' }}
                                                        >
                                                            Book Room
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Project Rooms Section */}
                                {results.filter(r => r.room_type === 'Project Room').length > 0 && (
                                    <div>
                                        <h3 
                                            className="text-xl font-bold mb-4 pb-2 border-b"
                                            style={{ 
                                                color: 'var(--color-primary)',
                                                borderColor: 'var(--color-border)',
                                            }}
                                        >
                                            Project Rooms ({results.filter(r => r.room_type === 'Project Room').length})
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {results.filter(r => r.room_type === 'Project Room').map((room) => (
                                                <div
                                                    key={room.id}
                                                    className="p-6 rounded-xl shadow-md"
                                                    style={{
                                                        backgroundColor: 'var(--color-surface)',
                                                        border: '1px solid var(--color-border)',
                                                    }}
                                                >
                                                    {/* Same structure as above */}
                                                    <div className="flex items-start justify-between mb-3">
                                                        <h3 className="text-xl font-bold" style={{ color: 'var(--color-primary)' }}>
                                                            {room.room_number}
                                                        </h3>
                                                        <span
                                                            className="px-3 py-1 rounded-full text-xs font-semibold"
                                                            style={{
                                                                backgroundColor: room.is_private 
                                                                    ? 'rgba(0, 166, 214, 0.1)' 
                                                                    : 'rgba(230, 161, 0, 0.1)',
                                                                color: room.is_private 
                                                                    ? 'var(--color-accent)' 
                                                                    : 'var(--color-warning)',
                                                            }}
                                                        >
                                                            {room.room_type}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center gap-1 text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
                                                        <MapPin size={14} weight="fill" />
                                                        <span>
                                                            {room.wing} • Floor {room.floor}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {room.workstations !== null && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Users size={16} weight="duotone" />
                                                                <span>{room.workstations} workstations</span>
                                                            </div>
                                                        )}
                                                        {room.isAccessible && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <Wheelchair size={16} weight="duotone" />
                                                                <span>Accessible</span>
                                                            </div>
                                                        )}
                                                        {room.hasProjector && (
                                                            <div
                                                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                <ProjectorScreen size={16} weight="duotone" />
                                                                <span>Projector</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-3 mb-4">
                                                        <div>
                                                            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                                Available Until
                                                            </div>
                                                            <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                                {formatTime(room.available_until)}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <button
                                                            onClick={() => handleSeeOnMap(room.room_number)}
                                                            className="w-full py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                                                            style={{
                                                                backgroundColor: 'var(--color-bg-muted)',
                                                                color: 'var(--color-text)',
                                                                border: '1px solid var(--color-border)',
                                                            }}
                                                        >
                                                            <MapTrifold size={16} weight="regular" />
                                                            View on Map
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                router.push(`/book?roomId=${room.id}&date=${searchDate}&startTime=${searchTime}&endTime=${endTime}`)
                                                            }
                                                            className="w-full py-2 px-4 rounded-lg font-bold text-white text-sm transition"
                                                            style={{ backgroundColor: 'var(--color-primary)' }}
                                                        >
                                                            Book Room
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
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

