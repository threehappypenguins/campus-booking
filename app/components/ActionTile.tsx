'use client';

import { ReactNode } from 'react';

interface ActionTileProps {
    label: string;
    icon: ReactNode;
    bgClassName: string;
    onClick?: () => void;
    disabled?: boolean;
}

export function ActionTile({
    label,
    icon,
    bgClassName,
    onClick,
    disabled = false,
}: ActionTileProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="
                p-6 rounded-2xl flex flex-col items-center gap-3 transition
                disabled:opacity-50
                disabled:cursor-not-allowed
                disabled:pointer-events-none
                bg-[var(--color-surface)] border border-[var(--color-border)]
            "
        >
            <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${bgClassName}`}
            >
                {icon}
            </div>
            <span className="text-sm font-semibold text-[var(--color-text)]">
                {label}
            </span>
        </button>
    );
}

