export function ActionTile({
    label,
    icon,
    bgColor,
    iconColor,
    onClick,
    disabled = false,
}) {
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
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
            }}
        >
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: bgColor }}
            >
                {icon}
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                {label}
            </span>
        </button>
    );
}
