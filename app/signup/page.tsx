'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, User, Envelope, LockKey } from 'phosphor-react';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    // Mock signup - just redirect to dashboard page
    router.push('/dashboard');
  };

  return (
    <main
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--color-bg-muted)',
      }}
    >
      {/* Back button */}
      <div className="p-4">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-70"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <ArrowLeft size={20} weight="regular" />
          <span>Back</span>
        </button>
      </div>

      {/* Main content */}
      <div className="flex-grow flex items-center justify-center px-6 pb-12">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center">
            <h1 className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>
              Create Account
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Sign up with your NSCC credentials
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSignup} className="space-y-4">
            {/* Name input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <User size={20} weight="regular" style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First Name"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
            </div>

            {/* Email input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <Envelope size={20} weight="regular" style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@nscc.ca"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
            </div>

            {/* Password input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <LockKey size={20} weight="regular" style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
            </div>

            {/* Confirm Password input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <LockKey size={20} weight="regular" style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
            </div>

            {/* Create account button */}
            <button
              type="submit"
              className="w-full py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:scale-[1.02]"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-bg)',
              }}
            >
              Create Account
            </button>
          </form>

          {/* Links section */}
          <div className="space-y-1 -mt-4">
            {/* Sign in link */}
            <div className="text-center">
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => router.push('/login')}
                  className="font-semibold transition-colors hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary)' }}
                >
                  Sign in
                </button>
              </p>
            </div>
          </div>

          {/* Demo notice */}
          <div
            className="p-4 rounded-xl text-center"
            style={{
              backgroundColor: 'var(--color-bg)',
              border: `1px solid var(--color-border)`,
            }}
          >
            <p className="text-sm font-medium" style={{ color: 'var(--color-primary)' }}>
              Demo: Use any email to create account
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

