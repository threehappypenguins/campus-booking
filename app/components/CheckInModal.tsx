'use client';

import { X, Check, SignOut } from 'phosphor-react';
import { useState } from 'react';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckIn: () => Promise<void>;
  roomNumber: string;
}

export default function CheckInModal({ isOpen, onClose, onCheckIn, roomNumber }: CheckInModalProps) {
  const [checkingIn, setCheckingIn] = useState(false);

  if (!isOpen) return null;

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      await onCheckIn();
      onClose();
    } catch (error) {
      console.error('Error checking in:', error);
      // Error is handled by parent
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black bg-opacity-50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="w-full max-w-md p-6 rounded-xl shadow-xl pointer-events-auto"
          style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
              Check In Now?
            </h2>
            <button
              onClick={onClose}
              className="hover:opacity-70 transition"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="mb-6">
            <p className="text-base mb-4" style={{ color: 'var(--color-text)' }}>
              Your booking for <strong>{roomNumber}</strong> is active right now.
            </p>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              If you are already at your space, you can check in now. Otherwise, please remember to check in once you've arrived.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-lg font-semibold transition"
              style={{
                backgroundColor: 'var(--color-bg-muted)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
              }}
            >
              I'll Check In Later
            </button>
            <button
              onClick={handleCheckIn}
              disabled={checkingIn}
              className="flex-1 py-3 px-4 rounded-lg font-semibold text-white transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--color-success)' }}
            >
              {checkingIn ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Checking In...
                </>
              ) : (
                <>
                  <Check size={20} weight="bold" />
                  Check In Now
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
