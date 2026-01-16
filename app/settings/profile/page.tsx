"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, User } from "phosphor-react";
import { useAuth } from "@/app/hooks/useAuth";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isStaff, setIsStaff] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    studentId: "W0123456",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });
  };

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!user) {
        setIsProfileLoading(isAuthLoading);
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
      }

      const fullName = data?.full_name ?? user.user_metadata?.full_name ?? "";
      const email = data?.email ?? user.email ?? "";
      const isStaff = data?.is_staff ?? false;

      setFormData({
        fullName,
        email,
        studentId: "W0123456",
      });
      setIsStaff(isStaff);
      setIsProfileLoading(false);
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [user, isAuthLoading]);

  const handleSubmit = async () => {
    setStatus(null);
    setIsSaving(true);

    if (!user) {
      setStatus({ type: "error", message: "You must be logged in to update your profile." });
      setIsSaving(false);
      return;
    }

    const trimmedName = formData.fullName.trim();
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: trimmedName })
      .eq("id", user.id);

    if (profileError) {
      setStatus({ type: "error", message: "Unable to update profile. Please try again." });
      setIsSaving(false);
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: { full_name: trimmedName },
    });

    if (metadataError) {
      setStatus({ type: "error", message: "Unable to update your name on the dashboard." });
      setIsSaving(false);
      return;
    }

    const wantsPasswordChange =
      passwordData.currentPassword ||
      passwordData.newPassword ||
      passwordData.confirmPassword;

    if (wantsPasswordChange) {
      if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
        setStatus({ type: "error", message: "Please fill out all password fields." });
        setIsSaving(false);
        return;
      }

      if (passwordData.newPassword.length < 8) {
        setStatus({ type: "error", message: "New password must be at least 8 characters long." });
        setIsSaving(false);
        return;
      }

      if (passwordData.newPassword !== passwordData.confirmPassword) {
        setStatus({ type: "error", message: "New password and confirmation do not match." });
        setIsSaving(false);
        return;
      }

      const loginEmail = formData.email || user.email || "";
      if (!loginEmail) {
        setStatus({ type: "error", message: "Missing email address for password update." });
        setIsSaving(false);
        return;
      }

      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: passwordData.currentPassword,
      });

      if (reauthError) {
        setStatus({ type: "error", message: "Current password is incorrect." });
        setIsSaving(false);
        return;
      }

      const { error: passwordError } = await supabase.auth.updateUser({
        password: passwordData.newPassword,
      });

      if (passwordError) {
        setStatus({ type: "error", message: "Unable to update password. Please try again." });
        setIsSaving(false);
        return;
      }
    }

    setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setStatus({ type: "success", message: "Your profile has been updated." });
    setIsSaving(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/settings")}
          className="p-2 -ml-2 rounded-lg transition-colors"
          style={{ color: 'var(--color-text-muted)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          aria-label="Back to settings"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--color-text)' }}>
          Profile Information
        </h1>
      </div>

      {/* Profile Avatar */}
      <section className="flex justify-center">
        <div className="relative">
          <div className="h-24 w-24 rounded-full bg-[#005daa] flex items-center justify-center text-white font-semibold text-3xl">
            {isProfileLoading ? "?" : (formData.fullName || "").trim().charAt(0).toUpperCase() || "?"}
          </div>
          <button
            type="button"
            className="absolute bottom-0 right-0 h-8 w-8 rounded-full border-2 flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--color-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-bg)';
            }}
            aria-label="Change photo"
          >
            <User size={16} />
          </button>
        </div>
      </section>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Personal Information */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Personal Information
          </h2>

          <div className="space-y-4">
            <FormField
              label="Full Name"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              required
            />

            <FormField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              disabled
              helperText="Contact IT to change your email"
            />

            <FormField
              label="Student ID"
              name="studentId"
              value={formData.studentId}
              onChange={handleChange}
              disabled
            />

            <FormField
              label="Staff Member"
              name="isStaff"
              value={isStaff ? "Yes" : "No"}
              onChange={() => {}}
              disabled
              helperText="Contact IT if your staff status is incorrect"
            />
          </div>
        </section>

        {/* Academic Information */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Password
          </h2>

          <div className="space-y-4">
            <FormField
              label="Current Password"
              name="currentPassword"
              type="password"
              value={passwordData.currentPassword}
              onChange={handlePasswordChange}
              placeholder="Enter current password"
            />

            <FormField
              label="New Password"
              name="newPassword"
              type="password"
              value={passwordData.newPassword}
              onChange={handlePasswordChange}
              placeholder="Enter new password"
              helperText="Must be at least 8 characters"
            />

            <FormField
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={passwordData.confirmPassword}
              onChange={handlePasswordChange}
              placeholder="Confirm new password"
            />
          </div>
        </section>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          {status && (
            <div
              role="alert"
              className="rounded-xl border px-4 py-3 text-sm"
              style={{
                borderColor: status.type === "success" ? "var(--color-success)" : "var(--color-error)",
                color: status.type === "success" ? "var(--color-success)" : "var(--color-error)",
                backgroundColor: status.type === "success" ? "rgba(34, 197, 94, 0.1)" : "rgba(239, 68, 68, 0.1)",
              }}
            >
              {status.message}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving || isProfileLoading}
            className="flex-1 px-6 py-3 rounded-xl text-white font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--color-primary)',
            }}
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.style.backgroundColor = 'var(--color-primary-dark)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-primary)';
            }}
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable Form Field */
/* ------------------------------------------------------------------ */

function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  helperText,
}: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
        {label}
        {required && <span className="ml-1" style={{ color: 'var(--color-error)' }}>*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2 transition-colors
          ${disabled ? "cursor-not-allowed opacity-50" : ""}
        `}
        style={{
          backgroundColor: disabled ? 'var(--color-bg-muted)' : 'var(--color-bg-muted)',
          borderColor: 'var(--color-border)',
          color: disabled ? 'var(--color-text-muted)' : 'var(--color-text)',
          '--tw-ring-color': 'var(--color-primary)',
        } as React.CSSProperties}
      />
      {helperText && (
        <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>{helperText}</p>
      )}
    </div>
  );
}

