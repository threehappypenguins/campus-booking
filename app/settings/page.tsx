"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Bell, Globe, Moon, Question, Shield, SignOut, User } from "phosphor-react";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "@/app/hooks/useAuth";
import { useTheme } from "@/app/hooks/useTheme";

export default function SettingsPage() {
    const router = useRouter();
    const user = useCurrentUser();
    const [profile, setProfile] = useState({
        fullName: "",
        email: "",
        isStaff: false,
    });
    const [isProfileLoading, setIsProfileLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const loadProfile = async () => {
            if (!user) {
                setIsProfileLoading(true);
                return;
            }

            setIsProfileLoading(true);

            const { data, error } = await supabase
                .from("profiles")
                .select("full_name, email, is_staff")
                .eq("id", user.id)
                .single();

            if (!isMounted) return;

            if (error) {
                console.error("Failed to load profile:", error);
                setProfile({
                    fullName: user.user_metadata?.full_name ?? "Student",
                    email: user.email ?? "",
                    isStaff: false,
                });
                setIsProfileLoading(false);
                return;
            }

            setProfile({
                fullName: data?.full_name ?? user.user_metadata?.full_name ?? "Student",
                email: data?.email ?? user.email ?? "",
                isStaff: data?.is_staff ?? false,
            });
            setIsProfileLoading(false);
        };

        loadProfile();

        return () => {
            isMounted = false;
        };
    }, [user]);

    const displayName = profile.fullName || user?.user_metadata?.full_name || "";
    const displayEmail = profile.email || user?.email || "";
    const avatarInitial = isProfileLoading ? "?" : displayName.trim().charAt(0).toUpperCase() || "S";

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/login");
    };

    return (
        <div className="mx-auto max-w-md px-4 py-6 space-y-6">
            {/* Page Title */}
            <h1 className="text-xl font-semibold text-color-text">Settings</h1>

            {/* Profile Card (Read-only) */}
            <section className="bg-bg rounded-xl border border-border p-4 flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#005daa] flex items-center justify-center text-white font-semibold text-lg">
                    {avatarInitial}
                </div>

                <div className="flex flex-col">
                    <span className="font-medium text-color-text">
                        {isProfileLoading ? "Loading..." : displayName}
                    </span>
                    <span className="text-sm text-(--color-text-muted)">
                        {isProfileLoading ? "Loading..." : displayEmail}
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
                    <ThemeToggleRow />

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
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border py-3 font-medium transition-colors"
                style={{
                    borderColor: 'var(--color-error)',
                    color: 'var(--color-error)',
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                }}
            >
                <SignOut size={20} />
                Log Out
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
                className="relative h-6 w-11 rounded-full transition-colors"
                style={{
                    backgroundColor: enabled ? 'var(--color-primary)' : '#d1d5db',
                }}
                aria-pressed={enabled}
            >
                <span
                    className="absolute top-1 left-1 h-4 w-4 rounded-full transition-transform"
                    style={{
                        backgroundColor: 'white',
                        transform: enabled ? 'translateX(1.25rem)' : 'translateX(0.25rem)',
                    }}
                />
            </button>
        </div>
    );
}

function ThemeToggleRow() {
    const { theme, toggleTheme, isDark, mounted } = useTheme();

    // Prevent hydration mismatch by not rendering until mounted
    if (!mounted) {
        return (
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                    <Moon size={20} className="text-(--color-text-muted)" />
                    <span className="text-sm font-medium text-color-text">
                        Dark Mode
                    </span>
                </div>
                <div 
                    className="h-6 w-11 rounded-full"
                    style={{ backgroundColor: '#d1d5db' }}
                />
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
                <Moon size={20} className="text-(--color-text-muted)" />
                <span className="text-sm font-medium text-color-text">
                    Dark Mode
                </span>
            </div>

            <button
                type="button"
                onClick={toggleTheme}
                style={{
                  backgroundColor: isDark ? 'var(--color-primary)' : '#d1d5db',
                }}
                className="relative h-6 w-11 rounded-full transition-colors"
                aria-pressed={isDark}
                aria-label="Toggle dark mode"
            >
                <span
                    className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-transform
            ${isDark ? "translate-x-5" : "translate-x-0"}
          `}
                />
            </button>
        </div>
    );
}

