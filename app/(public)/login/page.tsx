'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Envelope, LockKey } from 'phosphor-react';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // Mock login - just redirect to schedule page
        router.push('/schedule');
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
                            Welcome Back
                        </h1>
                        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                            Sign in with your NSCC credentials
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleLogin} className="space-y-4">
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
                                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                                style={{
                                    backgroundColor: 'var(--color-bg)',
                                    borderColor: 'var(--color-border)',
                                    color: 'var(--color-text)',
                                    '--tw-ring-color': 'var(--color-primary)',
                                } as React.CSSProperties}
                            />
                        </div>

                        {/* Sign in button */}
                        <button
                            type="submit"
                            className="w-full py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:scale-[1.02]"
                            style={{
                                backgroundColor: 'var(--color-primary)',
                                color: 'var(--color-bg)',
                            }}
                        >
                            Sign In
                        </button>
                    </form>

                    {/* Links section */}
                    <div className="space-y-1 -mt-4">
                        {/* Forgot password link */}
                        <div className="text-center">
                            <button
                                type="button"
                                className="text-sm font-medium transition-colors hover:underline"
                                style={{ color: 'var(--color-primary)' }}
                            >
                                Forgot your password?
                            </button>
                        </div>

                        {/* Sign up link */}
                        <div className="text-center">
                            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                                New to Spacebook?{' '}
                                <button
                                    type="button"
                                    onClick={() => router.push('/signup')}
                                    className="font-semibold transition-colors hover:underline cursor-pointer"
                                    style={{ color: 'var(--color-primary)' }}
                                >
                                    Create an account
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
                            Demo: Use any email to sign in
                        </p>
                    </div>


                </div>
            </div>
        </main>
    );
}