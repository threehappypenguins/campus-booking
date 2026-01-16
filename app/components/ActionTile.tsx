'use client';

import { ReactNode } from 'react';

interface ActionTileProps {
    label: string;
    icon: ReactNode;       // anything you can render as a React child
    bgColor: string;
    iconColor?: string;    // optional
    onClick?: () => void;
    disabled?: boolean;
}

export function ActionTile({
    label,
    icon,
    bgColor,
    iconColor,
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
            "
            style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: bgColor, color: iconColor }}
            >
                {icon}
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                {label}
            </span>
        </button>
    );
}

