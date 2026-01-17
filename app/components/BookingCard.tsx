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
        return { label: 'ACTIVE NOW', className: 'bg-[var(--color-success)]' };
    }
    if (variant === 'cancelled') {
        return { label: 'CANCELLED', className: 'bg-[var(--color-text-muted)]' };
    }
    if (variant === 'past') {
        return { label: 'PAST', className: 'bg-[var(--color-text-muted)]' };
    }
    return { label: 'UPCOMING', className: 'bg-[var(--color-primary)]' };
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
        <div className="rounded-2xl shadow-md overflow-hidden bg-[var(--color-surface)]">
            <div className={`px-4 py-1.5 flex items-center justify-between text-white font-bold ${headerStyle.className}`}>
                <span>{headerStyle.label}</span>
                <span>{new Date(booking.start_time).toLocaleDateString('en-CA')}</span>
            </div>

            <div className="p-3">
                <div className="flex gap-3 mb-2 min-h-[120px] items-start">
                    {variant === 'active' ? (
                        <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 bg-[var(--color-bg-muted)]"
                        >
                            <div
                                className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${
                                    booking.status === 'checked-in'
                                        ? 'bg-[var(--color-warning)]'
                                        : 'bg-[var(--color-success)]'
                                }`}
                            >
                                {booking.status === 'checked-in' ? (
                                    <Check size={28} weight="bold" className="text-white" />
                                ) : (
                                    <span className="exclamation-pulse text-[32px] font-bold leading-none text-white">
                                        !
                                    </span>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div
                            className={`flex-shrink-0 rounded-lg flex flex-col items-center justify-center w-12 h-12 min-w-12 min-h-12 max-w-12 max-h-12 ${headerStyle.className}`}
                        >
                            <div className="text-xs font-bold text-white">
                                {month}
                            </div>
                            <div className="text-xl font-bold text-white leading-none">
                                {day}
                            </div>
                        </div>
                    )}
                    <div className="flex-1 flex flex-col min-h-full">
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-lg text-[var(--color-text)]">
                                {booking.room.room_number}
                            </h3>
                            {booking.status === 'checked-in' && (
                                <span
                                    className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-warning)] text-white"
                                >
                                    Checked In
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1 text-sm mb-2 text-[var(--color-text-muted)]">
                            <MapPin size={14} weight="fill" />
                            <span>IT Campus{wingName ? ` • ${wingName}` : ''} • Floor {floor}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 min-h-[32px] mt-auto">
                            {bookingTypeLabel && (
                                <div
                                    className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${
                                        bookingTypeLabel === 'Private'
                                            ? 'bg-[rgba(59,130,246,0.15)] text-[#2563EB] border-[rgba(59,130,246,0.35)]'
                                            : 'bg-[rgba(16,185,129,0.15)] text-[#059669] border-[rgba(16,185,129,0.35)]'
                                    }`}
                                >
                                    <span>{bookingTypeLabel}</span>
                                </div>
                            )}
                            {isProjectRoom && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border bg-[rgba(245,158,11,0.15)] text-[#D97706] border-[rgba(245,158,11,0.35)]"
                                >
                                    <span>Project Room</span>
                                </div>
                            )}
                            {showCapacity && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-bg-muted)] text-[var(--color-text)]"
                                >
                                    <Users size={14} weight="duotone" />
                                    <span>{booking.room.workstations} workstations</span>
                                </div>
                            )}
                            {booking.room.is_accessible && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-bg-muted)] text-[var(--color-text)]"
                                >
                                    <Wheelchair size={14} weight="duotone" />
                                    <span>Accessible</span>
                                </div>
                            )}
                            {booking.room.has_projector && (
                                <div
                                    className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-bg-muted)] text-[var(--color-text)]"
                                >
                                    <ProjectorScreen size={14} weight="duotone" />
                                    <span>Projector</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mb-2 grid grid-cols-2 gap-2">
                    <div>
                        <div className="text-xs font-semibold mb-0.5 text-[var(--color-text-muted)]">
                            Time
                        </div>
                        <div className="font-semibold text-[var(--color-text)]">
                            {startTime} - {endTime}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold mb-0.5 text-[var(--color-text-muted)]">
                            Duration
                        </div>
                        <div className="font-semibold text-[var(--color-text)]">
                            {duration}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold mb-0.5 text-[var(--color-text-muted)]">
                            Available Seats
                        </div>
                        <div className="font-semibold flex items-center gap-1 text-[var(--color-text)]">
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
                        <div className="text-xs font-semibold mb-0.5 text-[var(--color-text-muted)]">
                            Room Type
                        </div>
                        <div className="font-semibold flex items-center gap-1 text-[var(--color-text)]">
                            <Book size={14} weight="fill" />
                            {roomTypeLabel}
                        </div>
                    </div>
                </div>

                <div
                    className={`mb-2 grid gap-3 ${(onInvite || onReBook || onDelete) ? 'grid-cols-2' : 'grid-cols-1'}`}
                >
                    <button
                        onClick={() => onSeeOnMap(booking)}
                        className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition bg-[var(--color-bg-muted)] text-[var(--color-text)] border border-[var(--color-border)]"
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
                            className={`py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition bg-[var(--color-bg-muted)] border border-[var(--color-border)] ${
                                inviteDisabled ? 'text-[var(--color-text-muted)] cursor-not-allowed opacity-60' : 'text-[var(--color-text)]'
                            }`}
                        >
                            <UserPlus size={16} weight="regular" />
                            Invite Friend
                        </button>
                    )}
                    {onReBook && (
                        <button
                            onClick={() => onReBook(booking)}
                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition bg-[var(--color-bg-muted)] text-[var(--color-text)] border border-[var(--color-border)]"
                        >
                            <CalendarCheck size={16} weight="regular" />
                            Re-Book
                        </button>
                    )}
                    {onDelete && booking.status === 'cancelled' && (
                        <button
                            type="button"
                            onClick={() => onDelete(booking)}
                            className="py-2 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition bg-[var(--color-error)] text-white border border-[var(--color-error)]"
                        >
                            Delete Booking
                        </button>
                    )}
                </div>

                {variant === 'active' ? (
                    <button
                        onClick={() => onCheckIn && onCheckIn(booking)}
                        disabled={!onCheckIn}
                        className={`w-full py-3 rounded-xl font-bold text-white transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                            booking.status === 'checked-in'
                                ? 'bg-[var(--color-warning)]'
                                : 'bg-[var(--color-success)]'
                        }`}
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
                                className="w-full py-3 rounded-xl font-bold text-white transition bg-[var(--color-error)]"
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

