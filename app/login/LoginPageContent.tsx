'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Envelope, LockKey } from 'phosphor-react';
import { supabase } from '@/lib/supabase';

export default function LoginPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const safeSearchParams = searchParams ?? new URLSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [returnUrl, setReturnUrl] = useState('/dashboard');

    // TODO: remove this because it's for auto login from qr code for hackathon only
    const [autoLoginTriggered, setAutoLoginTriggered] = useState(false);

    // Get the return URL from query params on mount
    useEffect(() => {
        const url = safeSearchParams.get('returnUrl');
        if (url) {
            setReturnUrl(url);
        }
        const reason = safeSearchParams.get('reason');
        if (reason === 'session-expired') {
            setError('Your session expired. Please sign in again.');
        }
    }, [searchParams]);

    // TODO: Remove this useEffect because it's for auto login from qr code for hackathon only
    useEffect(() => {
        const emailParam = safeSearchParams.get('username');
        const passwordParam = safeSearchParams.get('password');

        if (emailParam) setEmail(emailParam);
        if (passwordParam) setPassword(passwordParam);
    }, [safeSearchParams]);

    useEffect(() => {
        const checkSession = async () => {
            const { data } = await supabase.auth.getSession();
            if (data.session) {
                router.push(returnUrl);
            }
        };

        checkSession();
    }, [returnUrl, router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const { data, error: signInError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (signInError || !data.session) {
                setError(signInError?.message || 'Invalid email or password.');
                setIsLoading(false);
                return;
            }

            // Redirect to the return URL or dashboard
            router.push(returnUrl);
        } catch (err) {
            setError('An error occurred during login. Please try again.');
            setIsLoading(false);
        }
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
                        {/* Error message */}
                        {error && (
                            <div
                                className="p-3 rounded-xl text-sm border"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                    color: 'var(--color-error)',
                                    borderColor: 'var(--color-error)',
                                }}
                            >
                                {error}
                            </div>
                        )}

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
                                disabled={isLoading}
                                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 disabled:opacity-50"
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
                                disabled={isLoading}
                                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 disabled:opacity-50"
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
                            disabled={isLoading}
                            className="w-full py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{
                                backgroundColor: 'var(--color-primary)',
                                color: 'var(--color-bg)',
                            }}
                        >
                            {isLoading ? 'Signing In...' : 'Sign In'}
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
                    </div>
                </div>
            </div>
        </main>
    );
}
