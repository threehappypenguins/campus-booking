import { Book, Check, MapPin, PaperPlaneTilt, ProjectorScreen, UserPlus, Users, Wheelchair, CalendarCheck, SignOut } from 'phosphor-react';
import type { Booking } from '@/app/api/bookings/route';

type BookingVariant = 'active' | 'upcoming' | 'past' | 'cancelled';

interface BookingCardProps {
    booking: Booking;
    variant: BookingVariant;
    onSeeOnMap: (booking: Booking) => void;
    onInvite?: (booking: Booking) => void;
    onCancel?: (booking: Booking) => void;
    onReBook?: (booking: Booking) => void;
    onDelete?: (booking: Booking) => void;
    onCheckIn?: (booking: Booking) => void;
}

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
        hour12: true,
    });
};

const formatDuration = (startTime: string, endTime: string): string => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours < 1) {
        return `${Math.round(diffHours * 60)} minutes`;
    }
    if (diffHours === 1) {
        return '1 hour';
    }
    return `${diffHours.toFixed(1)} hours`;
};

const getRoomTypeLabel = (category: string | null | undefined): string => {
    switch (category) {
        case 'classroom':
            return 'Classroom';
        case 'lab':
            return 'Lab';
        case 'study_space':
            return 'Project Room';
        default:
            return 'Room';
    }
};

const getHeaderStyle = (variant: BookingVariant) => {
    if (variant === 'active') {
        return { label: 'ACTIVE NOW', backgroundColor: 'var(--color-success)' };
    }
    if (variant === 'cancelled') {
        return { label: 'CANCELLED', backgroundColor: 'var(--color-text-muted)' };
    }
    if (variant === 'past') {
        return { label: 'PAST', backgroundColor: 'var(--color-text-muted)' };
    }
    return { label: 'UPCOMING', backgroundColor: 'var(--color-primary)' };
};

export default function BookingCard({
    booking,
    variant,
    onSeeOnMap,
    onInvite,
    onCancel,
    onReBook,
    onDelete,
    onCheckIn,
}: BookingCardProps) {
    const { month, day } = formatDate(booking.start_time);
    const startTime = formatTime(booking.start_time);
    const endTime = formatTime(booking.end_time);
    const duration = formatDuration(booking.start_time, booking.end_time);
    const roomTypeLabel = getRoomTypeLabel(booking.room.category);
    const headerStyle = getHeaderStyle(variant);
    const wingName = booking.room.wing?.name;
    const floor = booking.room.wing?.floor ?? 1;
    const showCapacity = booking.room.workstations !== null && booking.room.workstations !== undefined && booking.room.category !== 'study_space';
    const isProjectRoom = booking.room.category === 'project_room' || booking.room.category === 'study_space';
    const bookingTypeLabel = booking.booking_type === 'entire_room' && !isProjectRoom
        ? 'Private'
        : booking.booking_type === 'workstation'
          ? 'Workstation'
          : null;
    const inviteDisabled = booking.status === 'cancelled';

    return (
        <div
            className="rounded-2xl shadow-md overflow-hidden"
            style={{
                backgroundColor: 'var(--color-surface)',
            }}
        >
            <div
                className="px-4 py-1.5 flex items-center justify-between text-white font-bold"
                style={{ backgroundColor: headerStyle.backgroundColor }}
            >
                <span>{headerStyle.label}</span>
                <span>{new Date(booking.start_time).toLocaleDateString('en-CA')}</span>
            </div>

            <div className="p-3">
                <div className="flex gap-3 mb-2" style={{ minHeight: '120px', alignItems: 'flex-start' }}>
                    {variant === 'active' ? (
                        <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: 'var(--color-bg-muted)' }}
                        >
                            <div
                                className="w-12 h-12 rounded-lg flex items-center justify-center"
                                style={{ backgroundColor: booking.status === 'checked-in' ? 'var(--color-warning)' : 'var(--color-success)' }}
                            >
                                {booking.status === 'checked-in' ? (
                                    <Check size={28} weight="bold" style={{ color: 'white' }} />
                                ) : (
                                    <span
                                        className="exclamation-pulse"
                                        style={{
                                            color: 'white',
                                            fontSize: '32px',
                                            fontWeight: 'bold',
                                            lineHeight: '1',
                                        }}
                                    >
                                        !
                                    </span>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div
                            className="flex-shrink-0 rounded-lg flex flex-col items-center justify-center"
                            style={{
                                backgroundColor: headerStyle.backgroundColor,
                                width: '48px',
                                height: '48px',
                                minWidth: '48px',
                                minHeight: '48px',
                                maxWidth: '48px',
                                maxHeight: '48px',
                            }}
                        >
                            <div className="text-xs font-bold" style={{ color: 'white' }}>
                                {month}
                            </div>
                            <div className="text-xl font-bold" style={{ color: 'white', lineHeight: '1' }}>
                                {day}
                            </div>
                        </div>
                    )}
                    <div className="flex-1 flex flex-col" style={{ minHeight: '100%' }}>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)' }}>
                                {booking.room.room_number}
                            </h3>
                            {booking.status === 'checked-in' && (
                                <span
                                    className="px-2 py-0.5 rounded-full text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--color-warning)',
                                        color: 'white',
                                    }}
                                >
                                    Checked In
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1 text-sm mb-2" style={{ color: 'var(--color-text-muted)' }}>
                            <MapPin size={14} weight="fill" />
                            <span>IT Campus{wingName ? ` • ${wingName}` : ''} • Floor {floor}</span>
                        </div>
                        <div 
                            className="flex flex-wrap gap-2"
                            style={{ minHeight: '32px', marginTop: 'auto' }}
                        >
                            {bookingTypeLabel && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={
                                        bookingTypeLabel === 'Private'
                                            ? {
                                                  backgroundColor: 'rgba(59, 130, 246, 0.15)',
                                                  color: '#2563EB',
                                                  border: '1px solid rgba(59, 130, 246, 0.35)',
                                              }
                                            : {
                                                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                                                  color: '#059669',
                                                  border: '1px solid rgba(16, 185, 129, 0.35)',
                                              }
                                    }
                                >
                                    <span>{bookingTypeLabel}</span>
                                </div>
                            )}
                            {isProjectRoom && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'rgba(245, 158, 11, 0.15)',
                                        color: '#D97706',
                                        border: '1px solid rgba(245, 158, 11, 0.35)',
                                    }}
                                >
                                    <span>Project Room</span>
                                </div>
                            )}
                            {showCapacity && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--color-bg-muted)',
                                        color: 'var(--color-text)',
                                    }}
                                >
                                    <Users size={14} weight="duotone" />
                                    <span>{booking.room.workstations} workstations</span>
                                </div>
                            )}
                            {booking.room.is_accessible && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--color-bg-muted)',
                                        color: 'var(--color-text)',
                                    }}
                                >
                                    <Wheelchair size={14} weight="duotone" />
                                    <span>Accessible</span>
                                </div>
                            )}
                            {booking.room.has_projector && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={{
                                        backgroundColor: 'var(--color-bg-muted)',
                                        color: 'var(--color-text)',
                                    }}
                                >
                                    <ProjectorScreen size={14} weight="duotone" />
                                    <span>Projector</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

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
                            Available Seats
                        </div>
                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                            <Users size={14} weight="fill" />
                            {booking.room.workstations !== null && booking.room.workstations > 0
                                ? (() => {
                                    const capacity = booking.room.workstations;
                                    const used = booking.used_seats ?? 1; // Default to 1 if not set (at least this booking)
                                    const remaining = Math.max(0, capacity - used);
                                    return `${remaining}/${capacity}`;
                                  })()
                                : 'N/A'}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--color-text-muted)' }}>
                            Room Type
                        </div>
                        <div className="font-semibold flex items-center gap-1" style={{ color: 'var(--color-text)' }}>
                            <Book size={14} weight="fill" />
                            {roomTypeLabel}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: (onInvite || onReBook || onDelete) ? '1fr 1fr' : '1fr', gap: '0.75rem' }} className="mb-2">
                    <button
                        onClick={() => onSeeOnMap(booking)}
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
                    {onInvite && (
                        <button
                            onClick={() => {
                                if (!inviteDisabled) {
                                    onInvite(booking);
                                }
                            }}
                            disabled={inviteDisabled}
                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                            style={{
                                backgroundColor: 'var(--color-bg-muted)',
                                color: inviteDisabled ? 'var(--color-text-muted)' : 'var(--color-text)',
                                border: '1px solid var(--color-border)',
                                cursor: inviteDisabled ? 'not-allowed' : 'pointer',
                                opacity: inviteDisabled ? 0.6 : 1,
                            }}
                        >
                            <UserPlus size={16} weight="regular" />
                            Invite Friend
                        </button>
                    )}
                    {onReBook && (
                        <button
                            onClick={() => onReBook(booking)}
                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                            style={{
                                backgroundColor: 'var(--color-bg-muted)',
                                color: 'var(--color-text)',
                                border: '1px solid var(--color-border)',
                            }}
                        >
                            <CalendarCheck size={16} weight="regular" />
                            Re-Book
                        </button>
                    )}
                    {onDelete && booking.status === 'cancelled' && (
                        <button
                            type="button"
                            onClick={() => onDelete(booking)}
                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition"
                            style={{
                                backgroundColor: 'var(--color-error)',
                                color: 'white',
                                border: '1px solid var(--color-error)',
                            }}
                        >
                            Delete Booking
                        </button>
                    )}
                </div>

                {variant === 'active' ? (
                    <button
                        onClick={() => onCheckIn && onCheckIn(booking)}
                        disabled={!onCheckIn}
                        className="w-full py-3 rounded-xl font-bold text-white transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ 
                            backgroundColor: booking.status === 'checked-in' 
                                ? 'var(--color-warning)' 
                                : 'var(--color-success)' 
                        }}
                    >
                        {booking.status === 'checked-in' ? (
                            <SignOut size={20} weight="bold" />
                        ) : (
                            <Check size={20} weight="bold" />
                        )}
                        {booking.status === 'checked-in' ? 'Leave Early' : 'Check In Now'}
                    </button>
                ) : (
                    <>
                        {onCancel && booking.status === 'active' && (
                            <button
                                type="button"
                                onClick={() => onCancel(booking)}
                                className="w-full py-3 rounded-xl font-bold text-white transition"
                                style={{ backgroundColor: 'var(--color-error)' }}
                            >
                                Cancel Booking
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

