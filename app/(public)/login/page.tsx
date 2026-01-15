'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Envelope, LockKey } from 'phosphor-react';
import { supabase } from '@/lib/supabase';

// Hardcoded user ID for demo
const HARDCODED_USER_ID = '1b96d9b3-c97e-4bce-ab9a-187c065a52dc';

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [returnUrl, setReturnUrl] = useState('/dashboard');

    // Get the return URL from query params on mount
    useEffect(() => {
        const url = searchParams.get('returnUrl');
        if (url) {
            setReturnUrl(url);
        }
    }, [searchParams]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            // Fetch the specific user profile
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', HARDCODED_USER_ID)
                .single();

            if (profileError || !profile) {
                setError('Failed to find user profile. Please try again.');
                setIsLoading(false);
                return;
            }

            // Store user data in sessionStorage
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('user_id', profile.id);
                sessionStorage.setItem('user_name', profile.full_name || 'User');
                sessionStorage.setItem('user_email', profile.email || email);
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
                                className="p-3 rounded-xl text-sm"
                                style={{
                                    backgroundColor: '#fee',
                                    color: '#c00',
                                    border: '1px solid #fcc',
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