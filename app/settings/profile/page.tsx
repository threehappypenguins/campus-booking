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
          className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Back to settings"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <h1 className="text-xl font-semibold text-color-text">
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
            className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
            aria-label="Change photo"
          >
            <User size={16} className="text-gray-600" />
          </button>
        </div>
      </section>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Personal Information */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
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
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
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
            className="flex-1 px-6 py-3 rounded-xl bg-[#005daa] text-white font-medium hover:bg-[#004a8a] transition-colors"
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
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#005daa] focus:border-transparent transition-colors
          ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-white"}
        `}
      />
      {helperText && (
        <p className="text-xs text-gray-500 mt-1">{helperText}</p>
      )}
    </div>
  );
}

