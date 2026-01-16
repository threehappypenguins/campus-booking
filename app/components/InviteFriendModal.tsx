'use client';

import { X, Envelope, Link as LinkIcon, Check } from 'phosphor-react';
import { useState } from 'react';
import { createShareLink, BookingDetails } from '@/lib/bookingEmailHelpers';
import { fetchWithAuth } from '@/lib/api';

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingDetails;
}

export default function InviteModal({ isOpen, onClose, booking }: InviteModalProps) {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    setError('');
    try {
      const res = await fetchWithAuth('/api/booking-shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.bookingId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.message || 'Failed to create invite link');
      }

      const data = await res.json();
      const link = createShareLink(data.token);
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to copy invite link.');
    }
  };

  const handleSendEmail = async () => {
    if (!email) {
      setError('Please enter an email address.');
      return;
    }
    setError('');
    setSending(true);
    try {
      const res = await fetchWithAuth('/api/send-email-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, booking }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.message || 'Failed to send invite');
      }

      setSuccess(true);
      setEmail('');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to send invite.');
    } finally {
      setSending(false);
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
              Invite Friends
            </h2>
            <button
              onClick={onClose}
              className="hover:opacity-70 transition"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <X size={24} />
            </button>
          </div>

          {/* Booking Details */}
          <div className="mb-4 p-4 rounded-lg" style={{ backgroundColor: 'var(--color-bg-muted)' }}>
            <div className="font-bold mb-1" style={{ color: 'var(--color-primary)' }}>
              {booking.roomNumber}
            </div>
            <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {booking.date} • {booking.startTime} - {booking.endTime}
            </div>
            <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {booking.wing}, Floor {booking.floor}
            </div>
          </div>

          {/* Email Input */}
          <div className="mb-1">
            <input
              type="email"
              placeholder="Friend's email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 rounded-lg border"
              style={{
                backgroundColor: 'var(--color-bg-muted)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
              disabled={sending}
            />
            {error && (
              <p className="text-sm mt-1" style={{ color: 'var(--color-error)' }}>
                {error}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleSendEmail}
              disabled={sending}
              className="w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition hover:opacity-80"
              style={{
                backgroundColor: 'var(--color-bg-muted)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)'
              }}
            >
              <Envelope size={20} />
              {sending ? 'Sending...' : success ? 'Sent!' : 'Send Email'}
            </button>
            <button
              onClick={handleCopyLink}
              className="w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition hover:opacity-90 mt-6"
              style={{
                backgroundColor: copied ? '#10B981' : 'var(--color-primary)',
                color: 'white'
              }}
            >
              {copied ? (
                <>
                  <Check size={20} weight="bold" />
                  Link Copied!
                </>
              ) : (
                <>
                  <LinkIcon size={20} />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

