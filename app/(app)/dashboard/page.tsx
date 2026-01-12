'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MagnifyingGlass, CalendarBlank, Clock, Funnel } from 'phosphor-react';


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
  // Calculate end time based on start time + duration
  const [hours, minutes] = searchTime.split(':').map(Number);
  const durationHours = parseFloat(duration);
  const endHours = hours + Math.floor(durationHours);
  const endMinutes = minutes + ((durationHours % 1) * 60);
  
  const finalEndHours = endHours + Math.floor(endMinutes / 60);
  const finalEndMinutes = endMinutes % 60;
  
  const endTime = `${String(finalEndHours).padStart(2, '0')}:${String(finalEndMinutes).padStart(2, '0')}`;
  
  // Navigate to available page with search params
  router.push(`/available?date=${searchDate}&startTime=${searchTime}&endTime=${endTime}&wing=${wing}`);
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

            <div className="p-6">
                <p>Rest of content goes here</p>
            </div>
        </div>
    );
}