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

    // Get the return URL from query params on mount
    useEffect(() => {
        const url = safeSearchParams.get('returnUrl');
        if (url) {
            setReturnUrl(url);
        }
    }, [searchParams]);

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
        <main className="min-h-screen flex flex-col bg-[var(--color-bg-muted)]">
            {/* Back button */}
            <div className="p-4">
                <button
                    onClick={() => router.push('/')}
                    className="flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-70 text-[var(--color-text-muted)]"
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
                        <h1 className="text-3xl font-bold text-[var(--color-text)]">
                            Welcome Back
                        </h1>
                        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                            Sign in with your NSCC credentials
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleLogin} className="space-y-4">
                        {/* Error message */}
                        {error && (
                            <div
                                className="p-3 rounded-xl text-sm border bg-[rgba(239,68,68,0.1)] text-[var(--color-error)] border-[var(--color-error)]"
                            >
                                {error}
                            </div>
                        )}

                        {/* Email input */}
                        <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                <Envelope size={20} weight="regular" className="text-[var(--color-text-muted)]" />
                            </div>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="student@nscc.ca"
                                disabled={isLoading}
                                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50 bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-text)]"
                            />
                        </div>

                        {/* Password input */}
                        <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                <LockKey size={20} weight="regular" className="text-[var(--color-text-muted)]" />
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                disabled={isLoading}
                                className="w-full pl-12 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50 bg-[var(--color-bg)] border-[var(--color-border)] text-[var(--color-text)]"
                            />
                        </div>

                        {/* Sign in button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--color-primary)] text-[var(--color-bg)]"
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
                                className="text-sm font-medium transition-colors hover:underline text-[var(--color-primary)]"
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
