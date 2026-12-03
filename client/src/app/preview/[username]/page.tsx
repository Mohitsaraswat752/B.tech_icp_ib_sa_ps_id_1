'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { TemplateRenderer } from '@/components/templates/TemplateRenderer';
import type {
  ApiResponse,
  PortfolioData,
  PreviewResponseData,
  TemplateId,
} from '@/types/portfolio';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

const TEMPLATE_OPTIONS: Array<{ id: TemplateId; label: string }> = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'bento', label: 'Bento' },
  { id: 'terminal', label: 'Terminal' },
];

const ACCENT_OPTIONS: Array<{ hex: string; label: string }> = [
  { hex: '#4F46E5', label: 'Indigo' },
  { hex: '#A3E635', label: 'Lime' },
  { hex: '#06B6D4', label: 'Cyan' },
  { hex: '#F43F5E', label: 'Rose' },
];

type PreviewFetchResult = {
  ok: boolean;
  status: number;
  payload: ApiResponse<PreviewResponseData> | null;
};

const inFlightPreviewRequests = new Map<string, Promise<PreviewFetchResult>>();

async function requestPreview(username: string, force = false): Promise<PreviewFetchResult> {
  const key = username.toLowerCase();
  if (!force) {
    const existing = inFlightPreviewRequests.get(key);
    if (existing) {
      return existing;
    }
  }

  const request = (async () => {
    const response = await fetch(`${API_BASE_URL}/api/v1/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username }),
    });
    const payload = (await response
      .json()
      .catch(() => null)) as ApiResponse<PreviewResponseData> | null;
    return { ok: response.ok, status: response.status, payload };
  })().finally(() => {
    inFlightPreviewRequests.delete(key);
  });

  inFlightPreviewRequests.set(key, request);
  return request;
}

function resolveTemplateParam(raw: string | null): TemplateId | null {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'minimal' || normalized === 'bento' || normalized === 'terminal') {
    return normalized;
  }
  return null;
}

function PreviewSkeleton({ username }: { username: string }) {
  return (
    <div className="min-h-screen bg-[#0B0D12] px-4 py-10 text-slate-200 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#151922] px-4 py-3 text-xs text-slate-300">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#A3E635]" />
          <span>
            Analyzing <span className="font-mono font-semibold text-white">@{username}</span>{' '}
            repositories, READMEs, and languages...
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="h-56 animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-8">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-white/10" />
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-white/10" />
                <div className="h-7 w-64 rounded bg-white/10" />
              </div>
            </div>
            <div className="mt-6 h-4 w-full max-w-lg rounded bg-white/10" />
            <div className="mt-2 h-4 w-2/3 rounded bg-white/10" />
          </div>

          <div className="h-56 animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-4">
            <div className="h-4 w-28 rounded bg-white/10" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="h-20 rounded-xl bg-white/5" />
              <div className="h-20 rounded-xl bg-white/5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-48 animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-5"
            >
              <div className="h-5 w-40 rounded bg-white/10" />
              <div className="mt-4 h-3 w-full rounded bg-white/10" />
              <div className="mt-2 h-3 w-5/6 rounded bg-white/10" />
              <div className="mt-6 flex gap-2">
                <div className="h-5 w-16 rounded-md bg-white/5" />
                <div className="h-5 w-16 rounded-md bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PreviewUsernamePage() {
  const params = useParams<{ username: string }>();
  const rawUsername = typeof params?.username === 'string' ? params.username : '';
  const username = decodeURIComponent(rawUsername).trim();

  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('bento');
  const [selectedAccent, setSelectedAccent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    code?: string;
    retryAfterSeconds?: number;
    resetAt?: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requested = resolveTemplateParam(
      new URLSearchParams(window.location.search).get('template')
    );
    if (requested) {
      setSelectedTemplate(requested);
    }
  }, []);

  const fetchPreview = useCallback(async (force = false) => {
    if (!username) {
      setErrorState({ message: 'No GitHub username provided.', code: 'INVALID_USERNAME' });
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorState(null);
    setPreviewWarning(null);

    try {
      const { ok, status, payload } = await requestPreview(username, force);

      if (!ok || !payload?.success || !payload.data) {
        setErrorState({
          code: payload?.error?.code,
          message:
            payload?.error?.message ||
            (status === 429
              ? 'Preview rate limit reached. Maximum 3 previews per hour.'
              : status === 404
                ? `GitHub user "@${username}" was not found.`
                : 'Unable to generate portfolio preview right now.'),
          retryAfterSeconds: payload?.error?.details?.retryAfterSeconds,
          resetAt:
            typeof payload?.error?.details?.resetAt === 'string'
              ? payload.error.details.resetAt
              : undefined,
        });
        setPortfolio(null);
        return;
      }

      const data = payload.data;
      setPreviewWarning(data.warnings?.[0] || null);
      setPortfolio({
        ...data,
        username: data.username || username,
        profile: {
          ...data.profile,
          username: data.profile?.username || data.username || username,
        },
        templateId: data.templateId || 'bento',
      });
    } catch {
      setErrorState({
        code: 'NETWORK_ERROR',
        message: 'Could not reach the portfolio preview server. Make sure the backend is running on port 5000.',
      });
      setPreviewWarning(null);
      setPortfolio(null);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    void fetchPreview();
  }, [fetchPreview]);

  const activeAccent =
    selectedAccent ??
    portfolio?.theme?.accent ??
    (selectedTemplate === 'terminal' ? '#A3E635' : '#4F46E5');

  const claimHref = `/signup?username=${encodeURIComponent(username)}`;

  return (
    <div className="min-h-screen bg-[#0B0D12]">
      {/* Sticky Unsaved Preview Banner */}
      <div className="sticky top-0 z-50 border-b border-white/15 bg-[#0B0D12]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#A3E635]" aria-hidden="true" />
            <span className="font-medium text-slate-300">
              Live Preview
            </span>
            {username && (
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-xs text-white">
                @{username}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Template & Accent Switchers for live preview */}
            {portfolio && (
              <>
                <div
                  className="inline-flex rounded-xl border border-white/10 bg-[#151922] p-1"
                  role="group"
                  aria-label="Preview template switcher"
                >
                  {TEMPLATE_OPTIONS.map((option) => {
                    const active = selectedTemplate === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedTemplate(option.id)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-[#4F46E5] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#151922] px-2.5 py-1.5"
                  role="group"
                  aria-label="Preview accent color switcher"
                >
                  {ACCENT_OPTIONS.map((swatch) => {
                    const isActive =
                      activeAccent.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={`${swatch.label} (${swatch.hex})`}
                        aria-label={`Set accent color to ${swatch.label}`}
                        aria-pressed={isActive}
                        onClick={() => setSelectedAccent(swatch.hex)}
                        className={`h-4 w-4 cursor-pointer rounded-full border transition ${
                          isActive
                            ? 'scale-110 border-white ring-2 ring-white/40'
                            : 'border-white/20 opacity-80 hover:scale-105 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>
              </>
            )}

            <Link
              href="/"
              className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              Change User
            </Link>

            <Link
              href={claimHref}
              className="rounded-xl bg-[#4F46E5] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
            >
              Unsaved Preview — Claim This Portfolio
            </Link>
          </div>
        </div>
      </div>

      {/* Main Preview Body */}
      {loading && <PreviewSkeleton username={username} />}

      {!loading && errorState && (
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center text-slate-200">
          <div className="w-full rounded-2xl border border-white/10 bg-[#151922] p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A3E635]">
              {errorState.code || 'PREVIEW_ERROR'}
            </p>
            <h1 className="mt-3 text-xl font-bold text-white">Preview Unavailable</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{errorState.message}</p>

            {typeof errorState.retryAfterSeconds === 'number' && (
              <p className="mt-2 text-xs text-slate-400">
                Try again in approximately {Math.ceil(errorState.retryAfterSeconds / 60)} minute(s),
                or sign up to generate your full portfolio immediately.
              </p>
            )}
            {errorState.resetAt && (
              <p className="mt-2 text-xs text-slate-400">
                GitHub API quota resets at{' '}
                {new Date(errorState.resetAt).toLocaleString()}.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void fetchPreview(true)}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
              >
                Retry
              </button>
              <Link
                href={claimHref}
                className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
              >
                Claim This Portfolio
              </Link>
              <Link
                href="/"
                className="rounded-xl px-3 py-2 text-xs text-slate-400 transition hover:text-white"
              >
                Back Home
              </Link>
            </div>
          </div>
        </div>
      )}

      {!loading && !errorState && portfolio && (
        <>
          {previewWarning && (
            <p
              className="mx-auto max-w-6xl px-4 py-3 text-xs text-amber-300 sm:px-6"
              role="status"
            >
              {previewWarning}
            </p>
          )}
          <TemplateRenderer
            data={{
              ...portfolio,
              templateId: selectedTemplate,
              theme: {
                ...portfolio.theme,
                accent: activeAccent,
              },
            }}
          />
        </>
      )}
    </div>
  );
}
