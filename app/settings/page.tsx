"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {User, Shield, Bell, Moon, Globe, Question, SignOut,} from "phosphor-react";

export default function SettingsPage() {
    const router = useRouter();

    return (
        <div className="mx-auto max-w-md px-4 py-6 space-y-6">
            {/* Page Title */}
            <h1 className="text-xl font-semibold text-color-text">Settings</h1>

            {/* Profile Card (Read-only) */}
            <section className="bg-bg rounded-xl border border-border p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#005daa] flex items-center justify-center text-white font-semibold text-lg">
                    A
                </div>

                <div className="flex flex-col">
                    <span className="font-medium text-color-text">
                        Alex Student
                    </span>
                    <span className="text-sm text-(--color-text-muted)">
                        michael.chudnovsky@gmail.com
                    </span>
                    <span className="text-xs text-(--color-text-muted)">
                        Student ID: W0123456
                    </span>
                </div>
            </section>

            {/* ACCOUNT */}
            <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-(--color-text-muted)">
                    Account
                </h2>

                <div className="bg-bg rounded-xl border border-border divide-y">
                    <SettingsRow
                        icon={User}
                        label="Profile Information"
                        onClick={() => router.push("/settings/profile")}
                    />

                    <SettingsRow
                        icon={Shield}
                        label="Privacy & Security"
                        disabled
                        onClick={() => router.push("/settings/privacy")}
                    />
                </div>
            </section>

            {/* PREFERENCES */}
            <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-(--color-text-muted)">
                    Preferences
                </h2>

                <div className="bg-bg rounded-xl border border-border divide-y">
                    <ToggleRow icon={Bell} label="Notifications" defaultOn />
                    <ToggleRow icon={Moon} label="Dark Mode" />

                    <SettingsRow
                        icon={Globe}
                        label="Language"
                        value="English"
                        disabled
                        onClick={() => router.push("/settings/preferences")}
                    />
                </div>
            </section>

            {/* SUPPORT */}
            <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-(--color-text-muted)">
                    Support
                </h2>

                <div className="bg-bg rounded-xl border border-border">
                    <SettingsRow
                        icon={Question}
                        label="Help Center"
                        onClick={() => router.push("/help")}
                    />
                </div>
            </section>

            {/* SIGN OUT */}
            <section className="pt-4">
                <button
                    type="button"
                    onClick={() => router.push("/")}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-500 text-red-600 py-3 font-medium hover:bg-red-50 transition-colors"
                >
                    <SignOut size={20} />
                    Sign Out
                </button>
            </section>

            {/* Footer */}
            <p className="text-center text-xs text-(--color-text-muted) pt-2">
                Spacebook v1.0.0 <br />
                Made for NSCC students
            </p>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Reusable Rows */
/* ------------------------------------------------------------------ */

function SettingsRow({
    icon: Icon,
    label,
    value,
    onClick,
    disabled = false
}: {
    icon: React.ElementType;
    label: string;
    value?: string;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={!disabled ? onClick : undefined}
            disabled={disabled}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-(--color-bg-muted) transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
            <div className="flex items-center gap-3">
                <Icon size={20} className="text-(--color-text-muted)" />
                <span className="text-sm font-medium text-color-text">
                    {label}
                </span>
            </div>

            <div className="flex items-center gap-2">
                {value && (
                    <span className="text-sm text-(--color-text-muted)">
                        {value}
                    </span>
                )}
                <span className="text-(--color-text-muted)">›</span>
            </div>
        </button>
    );
}

function ToggleRow({
    icon: Icon,
    label,
    defaultOn = false,
}: {
    icon: React.ElementType;
    label: string;
    defaultOn?: boolean;
}) {
    const [enabled, setEnabled] = useState(defaultOn);

    return (
        <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
                <Icon size={20} className="text-(--color-text-muted)" />
                <span className="text-sm font-medium text-color-text">
                    {label}
                </span>
            </div>

            <button
                type="button"
                onClick={() => setEnabled(!enabled)}
                className={`relative h-6 w-11 rounded-full transition-colors
          ${enabled ? "bg-[#005daa]" : "bg-gray-300"}
        `}
                aria-pressed={enabled}
            >
                <span
                    className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-transform
            ${enabled ? "translate-x-5" : "translate-x-0"}
          `}
                />
            </button>
        </div>
    );
}

