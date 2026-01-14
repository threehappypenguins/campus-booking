'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, FadersHorizontal, MapPin, Users, Desktop, ArrowLeft, MapTrifold } from 'phosphor-react';

interface AvailableRoom {
    id: string | number;
    room_number: string;
    floor: string | number;
    wing: string;
    building: string;
    campus: string;
    capacity: number;
    seats_available: number;
    room_type: string;
    is_private: boolean;
    equipment: string[];
    available_until: string;
}

interface SearchResponse {
    success: boolean;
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

export default function SearchPage() {
    const router = useRouter();
    
    // Initialize state from URL params using window.location.search
    const [searchDate, setSearchDate] = useState<string>('');
    const [searchTime, setSearchTime] = useState<string>('09:00');
    const [duration, setDuration] = useState<string>('0.5');
    const [endTime, setEndTime] = useState<string>('09:30');

    const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
    const [roomType, setRoomType] = useState<string[]>(['Classroom', 'Project Room']);
    const [isPrivate, setIsPrivate] = useState<boolean>(false);
    const [equipment, setEquipment] = useState<string[]>([]);
    const [campus, setCampus] = useState<string>('it-campus');
    const [building, setBuilding] = useState<string>('itc');
    const [wing, setWing] = useState<string>('D-Wing');
    const [floor, setFloor] = useState<string>('');

    const [hasAutoSearched, setHasAutoSearched] = useState(false);
    const [results, setResults] = useState<AvailableRoom[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [totalResults, setTotalResults] = useState<number>(0);

    // Initialize state from URL parameters on mount
    useEffect(() => {
        const params = getUrlParams();
        
        if (params.get('date')) setSearchDate(params.get('date')!);
        if (params.get('startTime')) setSearchTime(params.get('startTime')!);
        if (params.get('duration')) setDuration(params.get('duration')!);
        if (params.get('endTime')) setEndTime(params.get('endTime')!);
        if (params.get('roomType')) setRoomType(params.get('roomType')!.split(','));
        if (params.get('isPrivate')) setIsPrivate(params.get('isPrivate') === 'true');
        if (params.get('equipment')) setEquipment(params.get('equipment')!.split(',').filter(Boolean));
        if (params.get('campus')) setCampus(params.get('campus')!);
        if (params.get('building')) setBuilding(params.get('building')!);
        if (params.get('wing')) setWing(params.get('wing')!);
        if (params.get('floor')) setFloor(params.get('floor')!);
    }, []);

    // Sample data for testing
    const getSampleData = (): AvailableRoom[] => {
        // Use the selected date, or default to today
        const selectedDate = searchDate ? new Date(searchDate + 'T00:00:00') : new Date();
        
        // Create base time with the selected date and search time
        const [hours, minutes] = searchTime.split(':').map(Number);
        const baseTime = new Date(selectedDate);
        baseTime.setHours(hours, minutes, 0, 0);
        
        const availableUntil1 = new Date(baseTime);
        availableUntil1.setHours(baseTime.getHours() + 3);
        
        const availableUntil2 = new Date(baseTime);
        availableUntil2.setHours(baseTime.getHours() + 5);
        
        const availableUntil3 = new Date(baseTime);
        availableUntil3.setHours(baseTime.getHours() + 2);

        return [
            {
                id: 1,
                room_number: 'D301',
                floor: 3,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 30,
                seats_available: 30,
                room_type: 'Classroom',
                is_private: false,
                equipment: ['PC Computer', 'Projector', 'Whiteboard'],
                available_until: availableUntil1.toISOString(),
            },
            {
                id: 2,
                room_number: 'D215',
                floor: 2,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 25,
                seats_available: 25,
                room_type: 'Classroom',
                is_private: false,
                equipment: ['Mac', 'Projector', 'Whiteboard'],
                available_until: availableUntil2.toISOString(),
            },
            {
                id: 3,
                room_number: 'D108',
                floor: 1,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 8,
                seats_available: 5,
                room_type: 'Project Room',
                is_private: false,
                equipment: ['Whiteboard', 'PC Computer'],
                available_until: availableUntil3.toISOString(),
            },
            {
                id: 4,
                room_number: 'D312',
                floor: 3,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 6,
                seats_available: 6,
                room_type: 'Project Room',
                is_private: true,
                equipment: ['Whiteboard'],
                available_until: availableUntil1.toISOString(),
            },
            {
                id: 5,
                room_number: 'D220',
                floor: 2,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 40,
                seats_available: 40,
                room_type: 'Classroom',
                is_private: false,
                equipment: ['PC Computer', 'Projector', 'Whiteboard', 'Mac'],
                available_until: availableUntil2.toISOString(),
            },
            {
                id: 6,
                room_number: 'D104',
                floor: 1,
                wing: 'D-Wing',
                building: 'IT Campus - Main Building',
                campus: 'IT Campus',
                capacity: 4,
                seats_available: 4,
                room_type: 'Study Room',
                is_private: true,
                equipment: [],
                available_until: availableUntil3.toISOString(),
            },
        ];
    };

    useEffect(() => {
        if (hasAutoSearched) return;

        const params = getUrlParams();
        const hasSearchParams =
            params.get('date') ||
            params.get('startTime') ||
            params.get('duration') ||
            params.get('roomType') ||
            params.get('equipment') ||
            params.get('floor');

        if (hasSearchParams) {
            fetchResults();
            setHasAutoSearched(true);
        }
    }, [hasAutoSearched]);

    const fetchResults = async () => {
        setLoading(true);
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));

        try {
            // Use sample data instead of API call
            const sampleRooms = getSampleData();
            
            // Filter based on current search criteria
            let filtered = sampleRooms.filter(room => {
                if (roomType.length > 0 && !roomType.includes(room.room_type)) {
                    return false;
                }
                
                if (isPrivate && !room.is_private) {
                    return false;
                }
                
                if (floor && room.floor.toString() !== floor) {
                    return false;
                }
                
                if (equipment.length > 0) {
                    const hasAllEquipment = equipment.every(eq => room.equipment.includes(eq));
                    if (!hasAllEquipment) {
                        return false;
                    }
                }
                
                return true;
            });

            setResults(filtered);
            setTotalResults(filtered.length);
        } catch (error) {
            console.error('Error fetching results:', error);
            setResults([]);
            setTotalResults(0);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async() => {
        const [hours, minutes] = searchTime.split(':').map(Number);
        const durationHours = parseFloat(duration);
        const endHours = hours + Math.floor(durationHours);
        const endMinutes = minutes + ((durationHours % 1) * 60);

        const finalEndHours = endHours + Math.floor(endMinutes / 60);
        const finalEndMinutes = endMinutes % 60;

        const newEndTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;
        setEndTime(newEndTime);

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
                                onChange={(e) => setSearchDate(e.target.value)}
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
                                    <option value="08:00">08:00 AM</option>
                                    <option value="08:30">08:30 AM</option>
                                    <option value="09:00">09:00 AM</option>
                                    <option value="09:30">09:30 AM</option>
                                    <option value="10:00">10:00 AM</option>
                                    <option value="10:30">10:30 AM</option>
                                    <option value="11:00">11:00 AM</option>
                                    <option value="11:30">11:30 AM</option>
                                    <option value="12:00">12:00 PM</option>
                                    <option value="12:30">12:30 PM</option>
                                    <option value="13:00">01:00 PM</option>
                                    <option value="13:30">01:30 PM</option>
                                    <option value="14:00">02:00 PM</option>
                                    <option value="14:30">02:30 PM</option>
                                    <option value="15:00">03:00 PM</option>
                                    <option value="15:30">03:30 PM</option>
                                    <option value="16:00">04:00 PM</option>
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
                                        {['Classroom', 'Project Room', 'Study Room', 'Lab'].map((typeOfRooms) => {
                                            const isSelected = roomType.includes(typeOfRooms);
                                            const isDisabled = typeOfRooms === 'Lab' || typeOfRooms === 'Study Room';
                                            return (
                                                <button
                                                    key={typeOfRooms}
                                                    type="button"
                                                    onClick={() => {
                                                        if (isDisabled) return;
                                                        if (isSelected) {
                                                            setRoomType(roomType.filter(e => e !== typeOfRooms));
                                                        } else {
                                                            setRoomType([...roomType, typeOfRooms]);
                                                        }
                                                    }}
                                                    disabled={isDisabled}
                                                    className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${isDisabled
                                                            ? 'cursor-not-allowed opacity-60'
                                                            : isSelected
                                                                ? 'bg-blue-600 text-white'
                                                                : 'hover:opacity-80'
                                                        }`}
                                                    style={isDisabled ? {
                                                        backgroundColor: 'var(--color-bg-muted)',
                                                        color: 'var(--color-text-muted)',
                                                        border: '1px solid var(--color-border)'
                                                    } : isSelected ? {} : {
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
                                        Equipment Needed
                                    </label>
                                    <div className="ml-2 flex flex-wrap gap-2">
                                        {['PC Computer', 'Mac', 'Projector', 'Whiteboard', 'Dual Monitors', 'Wide-screen Monitor'].map((item) => {
                                            const isSelected = equipment.includes(item);
                                            const isDisabled = item === 'Dual Monitors' || item === 'Wide-screen Monitor';
                                            return (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => {
                                                        if (isDisabled) return;
                                                        if (isSelected) {
                                                            setEquipment(equipment.filter(e => e !== item));
                                                        } else {
                                                            setEquipment([...equipment, item]);
                                                        }
                                                    }}
                                                    disabled={isDisabled}
                                                    className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${isDisabled
                                                            ? 'cursor-not-allowed opacity-60'
                                                            : isSelected
                                                                ? 'bg-blue-600 text-white'
                                                                : 'hover:opacity-80'
                                                        }`}
                                                    style={isDisabled ? {
                                                        backgroundColor: 'var(--color-bg-muted)',
                                                        color: 'var(--color-text-muted)',
                                                        border: '1px solid var(--color-border)'
                                                    } : isSelected ? {} : {
                                                        backgroundColor: 'var(--color-bg-muted)',
                                                        color: 'var(--color-text)',
                                                        border: '1px solid var(--color-border)'
                                                    }}
                                                >
                                                    {item}
                                                </button>
                                            );
                                        })}
                                    </div>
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
                    ) : results.length === 0 ? (
                        <div
                            className="text-center py-12 p-6 rounded-xl"
                            style={{
                                backgroundColor: 'var(--color-bg)',
                                border: '1px solid var(--color-border)',
                            }}
                        >
                            <Desktop size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 1rem' }} />
                            <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>
                                No rooms available
                            </h3>
                            <p style={{ color: 'var(--color-text-muted)' }}>Try adjusting your search filters or selecting a different time.</p>
                        </div>
                    ) : (
                        <div>
                            <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>
                                Available Rooms ({totalResults})
                            </h2>

                            {/* Results Grid - 1 column on mobile, 2 on tablet, 3 on desktop */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {results.map((room) => (
                                    <div
                                        key={room.id}
                                        className="p-6 rounded-xl shadow-md"
                                        style={{
                                            backgroundColor: 'var(--color-bg)',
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
                                                    backgroundColor: room.is_private ? '#E3F2FD' : '#FFF4E6',
                                                    color: room.is_private ? '#1976D2' : '#E67E00',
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

                                        {/* Room Details */}
                                        <div className="space-y-3 mb-4">
                                            <div>
                                                <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                    Capacity
                                                </div>
                                                <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                    <Users size={14} weight="fill" />
                                                    {room.seats_available}/{room.capacity} available
                                                </div>
                                            </div>

                                            <div>
                                                <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                    Available Until
                                                </div>
                                                <div className="font-semibold" style={{ color: 'var(--color-text)' }}>
                                                    {formatTime(room.available_until)}
                                                </div>
                                            </div>

                                            <div>
                                                <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                    Equipment
                                                </div>
                                                <div className="flex flex-wrap gap-1">
                                                    {room.equipment.length > 0 ? (
                                                        room.equipment.map((eq, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="px-2 py-0.5 rounded text-xs"
                                                                style={{
                                                                    backgroundColor: 'var(--color-bg-muted)',
                                                                    color: 'var(--color-text)',
                                                                }}
                                                            >
                                                                {eq}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>None</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="space-y-2">
                                            <button
                                                onClick={() => router.push(`/map?room=${room.room_number}`)}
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
                                                    router.push(`/bookings/new?roomId=${room.id}&date=${searchDate}&startTime=${searchTime}&endTime=${endTime}`)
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
        </div>
    );
}