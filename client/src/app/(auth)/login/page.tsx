'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Terminal } from 'lucide-react';
import { apiFetch, ApiClientError, setAuthToken } from '../../app/_lib/api';
import type { AuthUser } from '../../app/_lib/types';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFieldErrors = Partial<Record<'email' | 'password', string>>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledUsername = searchParams.get('username')?.trim() || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const signupHref = prefilledUsername
    ? `/signup?username=${encodeURIComponent(prefilledUsername)}`
    : '/signup';

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setApiError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: LoginFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof LoginFieldErrors;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await apiFetch<{
        token?: string;
        user?: AuthUser;
        data?: { token: string; user: AuthUser };
      }>('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: parsed.data.email.toLowerCase(),
          password: parsed.data.password,
        },
        skipAuthRedirect: true,
      });

      const token = res.token || res.data?.token;
      if (!token) {
        throw new Error('Authentication token missing in server response');
      }

      setAuthToken(token);

      if (prefilledUsername) {
        router.push(
          `/app/generate?username=${encodeURIComponent(prefilledUsername)}`
        );
        return;
      }

      try {
        const meRes = await apiFetch<{
          user?: AuthUser;
          data?: { user: AuthUser };
        }>('/api/v1/auth/me', { skipAuthRedirect: true });
        const me = meRes.user || meRes.data?.user;

        if (me?.hasPortfolio) {
          router.push('/app/editor');
        } else {
          router.push('/app/generate');
        }
      } catch {
        router.push('/app/editor');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setApiError(err.message);
      } else if (err instanceof Error) {
        setApiError(err.message);
      } else {
        setApiError('Unable to sign in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#232936] bg-[#151922] px-3.5 py-1.5 text-xs font-medium text-[#A3E635] mb-4">
            <Terminal className="h-3.5 w-3.5" />
            <span>GitHub-to-Portfolio Studio</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Sign in to edit, sync, and publish your developer portfolio.
          </p>
        </div>

        <div className="rounded-2xl border border-[#232936] bg-[#151922] p-6 sm:p-8 shadow-2xl">
          {apiError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <span>{apiError}</span>
            </div>
          )}

          {prefilledUsername && (
            <div className="mb-5 rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 px-3.5 py-2.5 text-xs text-[#A3E635]">
              Sign in to generate a portfolio for{' '}
              <span className="font-semibold">@{prefilledUsername}</span>.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="you@domain.com"
                className={`w-full rounded-xl border bg-[#0B0D12] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none transition focus:ring-2 focus:ring-[#A3E635]/30 ${
                  fieldErrors.email
                    ? 'border-red-500/60 focus:border-red-500'
                    : 'border-[#232936] focus:border-[#A3E635]'
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-red-400">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-[#0B0D12] px-3.5 py-2.5 pr-10 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none transition focus:ring-2 focus:ring-[#A3E635]/30 ${
                    fieldErrors.password
                      ? 'border-red-500/60 focus:border-red-500'
                      : 'border-[#232936] focus:border-[#A3E635]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC] transition"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-red-400">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-4 py-2.5 text-sm font-semibold text-[#0B0D12] transition hover:bg-[#bef264] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            Don&apos;t have an account?{' '}
            <Link
              href={signupHref}
              className="font-medium text-[#A3E635] hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0D12] flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#A3E635]" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
