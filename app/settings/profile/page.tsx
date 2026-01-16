"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, User } from "phosphor-react";

export default function ProfilePage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    firstName: "Alex",
    email: "michael.chudnovsky@gmail.com",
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

  const handleSubmit = () => {
    // Handle save logic here
    console.log("Saving profile:", formData);
    console.log("Password change:", passwordData);
    router.push("/settings");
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
            A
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
              label="First Name"
              name="firstName"
              value={formData.firstName}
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
          
          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 px-6 py-3 rounded-xl text-white font-medium transition-colors"
            style={{
              backgroundColor: 'var(--color-primary)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-primary-dark)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-primary)';
            }}
          >
            Save Changes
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

