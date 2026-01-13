'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, Funnel, MapPin, PaperPlaneTilt, UserPlus, Users, Check, Book, MapTrifold, Star, Desktop } from 'phosphor-react';

export default function DashboardPage() {
    const router = useRouter();
    const [searchDate, setSearchDate] = useState(() => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    });
    const [searchTime, setSearchTime] = useState('09:00');
    const [duration, setDuration] = useState('2');

    const [showMoreFilters, setShowMoreFilters] = useState(false);
    const [roomType, setRoomType] = useState('');
    const [bookingType, setBookingType] = useState('');
    const [equipment, setEquipment] = useState('');
    const [campus, setCampus] = useState('it-campus');
    const [building, setBuilding] = useState('itc');
    const [wing, setWing] = useState('D-Wing');
    const [floor, setFloor] = useState('');

    const handleSearch = () => {
        const [hours, minutes] = searchTime.split(':').map(Number);
        const durationHours = parseFloat(duration);
        const endHours = hours + Math.floor(durationHours);
        const endMinutes = minutes + ((durationHours % 1) * 60);

        const finalEndHours = endHours + Math.floor(endMinutes / 60);
        const finalEndMinutes = endMinutes % 60;

        const endTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;

        router.push(`/available?date=${searchDate}&startTime=${searchTime}&endTime=${endTime}&wing=${wing}`);
    };

    const [activeBookings, setActiveBookings] = useState([]);
    const [upcomingBookings, setUpcomingBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {
            const response = await fetch('/api/bookings?sample=true');
            const result = await response.json();

            if (result.success && result.data.upcoming) {
                const now = new Date();
                const active = [];
                const upcoming = [];

                result.data.upcoming.forEach(booking => {
                    const startTime = new Date(booking.start_time);
                    const endTime = new Date(booking.end_time);


                    //for testing the first booking is active the rest are upcoming
                    if (active.length === 0) {
                        active.push(booking);
                    } else {
                        upcoming.push(booking);
                    }

                    // if (now >= startTime && now <= endTime) {
                    //     active.push(booking);
                    // } else if (startTime > now) {
                    //     upcoming.push(booking);
                    // }


                });

                upcoming.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

                setActiveBookings(active);
                setUpcomingBookings(upcoming.slice(0, 3));
            }
        } catch (error) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
        const day = date.getDate();
        return { month, day };
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div style={{ backgroundColor: 'var(--color-bg-muted)', margin: '-1px' }}>
            {/* Header Section */}
            <div
                className="p-6"
                style={{
                    backgroundColor: 'var(--color-primary-dark)',
                    borderBottomLeftRadius: '24px',
                    borderBottomRightRadius: '24px'
                }}
            >
                <h1 className="text-2xl font-bold text-white">Welcome back, Alex!</h1>
                <p className="text-white mt-1">Find your perfect space</p>

                {/* Search Card */}
                <div
                    className="mt-6 p-4 rounded-2xl"
                    style={{
                        backgroundColor: 'var(--color-bg)',
                        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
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
                        <Funnel size={16} />More Filters
                    </button>
                    {showMoreFilters && (
                        <div className="mt-3 pt-3 border-t space-y-3" style={{ borderColor: 'var(--color-border)' }}>
                            <select
                                value={roomType}
                                onChange={(e) => setRoomType(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Room Type</option>
                                <option value="classroom">Classroom</option>
                                <option value="study-room">Study Room</option>
                                <option value="lab">Lab</option>
                                <option value="conference">Conference Room</option>
                            </select>

                            <select
                                value={bookingType}
                                onChange={(e) => setBookingType(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Booking Type</option>
                                <option value="full-room">Full Room (Private)</option>
                                <option value="desk">Just a Spot (Desk)</option>
                            </select>

                            <select
                                value={equipment}
                                onChange={(e) => setEquipment(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Equipment Needed</option>
                                <option value="projector">Projector</option>
                                <option value="whiteboard">Whiteboard</option>
                                <option value="computers">Computers</option>
                                <option value="av-equipment">AV Equipment</option>
                            </select>

                            <select
                                value={campus}
                                onChange={(e) => setCampus(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Campus</option>
                                <option value="it-campus">IT Campus</option>
                                <option value="waterfront">Waterfront Campus</option>
                                <option value="ivany">Ivany Campus</option>
                            </select>

                            <select
                                value={building}
                                onChange={(e) => setBuilding(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Building</option>
                                <option value="itc">IT Campus - Main Building</option>
                                <option value="annex">IT Campus - Annex</option>
                            </select>

                            <select
                                value={wing}
                                onChange={(e) => setWing(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Wing</option>
                                <option value="A-Wing">A-Wing</option>
                                <option value="B-Wing">B-Wing</option>
                                <option value="C-Wing">C-Wing</option>
                                <option value="D-Wing">D-Wing</option>
                            </select>

                            <select
                                value={floor}
                                onChange={(e) => setFloor(e.target.value)}
                                className="w-full outline-none text-base py-2 px-3 rounded-lg"
                                style={{
                                    backgroundColor: 'var(--color-bg-muted)',
                                    color: 'var(--color-text)',
                                    border: '1px solid var(--color-border)'
                                }}
                            >
                                <option value="">Floor</option>
                                <option value="1">Floor 1</option>
                                <option value="2">Floor 2</option>
                                <option value="3">Floor 3</option>
                            </select>
                        </div>
                    )}
                    <button
                        onClick={handleSearch}
                        className="w-full mt-4 py-3 rounded-xl font-bold text-base text-white transition-all"
                        style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                        Search Available Spaces
                    </button>
                </div>
            </div>

            {/* Your Bookings Section */}
            <div className="p-4">
                <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>
                    Your Bookings
                </h2>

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
                            <div className="space-y-3">
                                {/* Active Bookings */}
                                {activeBookings.map((booking) => {
                                    const { month, day } = formatDate(booking.start_time);
                                    const startTime = formatTime(booking.start_time);
                                    const endTime = formatTime(booking.end_time);
                                    const bookingDate = new Date(booking.start_time);

                                    return (
                                        <div
                                            key={booking.id}
                                            className="rounded-2xl shadow-md overflow-hidden"
                                            style={{ backgroundColor: 'var(--color-bg)' }}
                                        >
                                            {/* Green header */}
                                            <div
                                                className="px-4 py-2 flex items-center justify-between text-white font-bold"
                                                style={{ backgroundColor: 'var(--color-success)' }}
                                            >

                                                <span>ACTIVE NOW</span>
                                                <span>{bookingDate.toLocaleDateString('en-CA')}</span>
                                            </div>

                                            {/* Content */}
                                            <div className="p-4">
                                                <div className="flex gap-3 mb-4">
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
                                                            <span>IT Campus • Floor {booking.room.floor || '1'}</span>
                                                        </div>
                                                        <span
                                                            className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                                                            style={{
                                                                backgroundColor: '#FFF4E6',
                                                                color: '#E67E00',
                                                            }}
                                                        >
                                                            Full Room
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Time and Duration Grid - Using inline styles */}
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-4">
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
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
                                                            2 hours
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                            Capacity
                                                        </div>
                                                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                            <Users size={14} weight="fill" />
                                                            1/8 booked
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                            Room Type
                                                        </div>
                                                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                            <Users size={14} weight="fill" />
                                                            Study Room
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action Buttons */}
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-3">
                                                    <button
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

                                    return (
                                        <div
                                            key={booking.id}
                                            className="rounded-2xl shadow-md overflow-hidden"
                                            style={{ backgroundColor: 'var(--color-bg)' }}
                                        >
                                            {/* Blue header */}
                                            <div
                                                className="px-4 py-2 flex items-center justify-between text-white font-bold"
                                                style={{ backgroundColor: 'var(--color-primary)' }}
                                            >
                                                <span>UPCOMING</span>
                                                <span>{bookingDate.toLocaleDateString('en-CA')}</span>
                                            </div>

                                            {/* Content */}
                                            <div className="p-4">
                                                <div className="flex gap-3 mb-4">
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
                                                            <span>IT Campus • Floor {booking.room.floor || '1'}</span>
                                                        </div>
                                                        <span
                                                            className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold"
                                                            style={{
                                                                backgroundColor: '#FFF4E6',
                                                                color: '#E67E00',
                                                            }}
                                                        >
                                                            Full Room
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Time and Duration Grid - Using inline styles */}
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }} className="mb-4">
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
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
                                                            1.5 hours
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                            Capacity
                                                        </div>
                                                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                            <Users size={14} weight="fill" />
                                                            1/4 booked
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-muted)' }}>
                                                            Room Type
                                                        </div>
                                                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                                                            <Book size={14} weight="fill" />
                                                            Quiet Room
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action Buttons */}
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-3">
                                                    <button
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

                                {/* View All Button */}
                                {(activeBookings.length > 0 || upcomingBookings.length > 0) && (
                                    <button
                                        onClick={() => router.push('/bookings')}
                                        className="w-full py-3 rounded-xl font-semibold text-sm"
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

                {/* Quick Actions Grid */}
<div className="p-4">
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Campus Map */}
        <button
            onClick={() => router.push('/map')}
            className="p-6 rounded-2xl flex flex-col items-center gap-3 transition"
            style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: '#E3F2FD' }}
            >
                <MapTrifold size={24} weight="duotone" style={{ color: '#2196F3' }} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                Campus Map
            </span>
        </button>

        {/* Available Now */}
        <button
            onClick={() => router.push('/available')}
            className="p-6 rounded-2xl flex flex-col items-center gap-3 transition"
            style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: '#E8F5E9' }}
            >
                <Desktop size={24} weight="duotone" style={{ color: '#4CAF50' }} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                Available Now
            </span>
        </button>

        {/* Favorites */}
        <button
            onClick={() => router.push('/favorites')}
            className="p-6 rounded-2xl flex flex-col items-center gap-3 transition"
            style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: '#FFF9C4' }}
            >
                <Star size={24} weight="duotone" style={{ color: '#FBC02D' }} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                Favorites
            </span>
        </button>

        {/* Recent */}
        <button
            onClick={() => router.push('/recent')}
            className="p-6 rounded-2xl flex flex-col items-center gap-3 transition"
            style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: '#F3E5F5' }}
            >
                <Clock size={24} weight="duotone" style={{ color: '#9C27B0' }} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                Recent
            </span>
        </button>
    </div>
</div>

        </div>
    );
}