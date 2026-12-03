'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Github,
  Loader2,
  RefreshCw,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  apiFetch,
  ApiClientError,
  buildSseUrl,
  getAuthToken,
} from '../_lib/api';
import type { AuthUser } from '../_lib/types';

type StepStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

interface PipelineStep {
  key: string;
  label: string;
  subtext: string;
  status: StepStatus;
  ms?: number;
  error?: string | null;
}

const INITIAL_PIPELINE_STEPS: PipelineStep[] = [
  {
    key: 'FETCH_PROFILE',
    label: 'Fetching GitHub Profile',
    subtext: 'Loading avatar, bio, followers, and profile metadata',
    status: 'PENDING',
  },
  {
    key: 'FETCH_REPOS',
    label: 'Analyzing Repositories & Languages',
    subtext: 'Scanning public repositories and language breakdown',
    status: 'PENDING',
  },
  {
    key: 'SCORE_REPOS',
    label: 'Scoring & Ranking Projects',
    subtext: 'Evaluating stars, recency, and project impact',
    status: 'PENDING',
  },
  {
    key: 'FETCH_READMES',
    label: 'Inspecting Project READMEs',
    subtext: 'Extracting technical summaries from top repositories',
    status: 'PENDING',
  },
  {
    key: 'GENERATE_COPY',
    label: 'Generating AI Bio & Highlights',
    subtext: 'Crafting concise developer headline, bio, and copy',
    status: 'PENDING',
  },
  {
    key: 'PERSIST_PORTFOLIO',
    label: 'Assembling Portfolio',
    subtext: 'Saving snapshot and building editable portfolio draft',
    status: 'PENDING',
  },
];

interface SseStepPayload {
  step: string;
  status: StepStatus;
  ms?: number;
  error?: string | null;
}

function GeneratePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryUsername = searchParams.get('username')?.trim() || '';

  const [username, setUsername] = useState(queryUsername);
  const [forceRefresh, setForceRefresh] = useState(false);
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_PIPELINE_STEPS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const eventSourceRef = useRef<EventSource | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeStream = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    let cancelled = false;
    async function loadCurrentUser() {
      try {
        const res = await apiFetch<{
          user?: AuthUser;
          data?: { user: AuthUser };
        }>('/api/v1/auth/me');
        if (cancelled) return;
        const user = res.user || res.data?.user;
        if (!queryUsername && user?.githubUsername) {
          setUsername((prev) => prev || user.githubUsername || '');
        }
      } catch {
        // Redirect on 401 is handled inside apiFetch
      } finally {
        if (!cancelled) {
          setIsCheckingAuth(false);
        }
      }
    }

    loadCurrentUser();

    return () => {
      cancelled = true;
      closeStream();
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, [queryUsername, router]);

  async function startGeneration(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a GitHub username to generate your portfolio.');
      return;
    }

    closeStream();
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }

    setErrorMsg(null);
    setIsCompleted(false);
    setIsGenerating(true);
    setSteps(
      INITIAL_PIPELINE_STEPS.map((s) => ({
        ...s,
        status: 'PENDING',
        ms: undefined,
        error: null,
      }))
    );

    try {
      const res = await apiFetch<{
        data?: { jobId: string; status: string };
        jobId?: string;
      }>('/api/v1/generations', {
        method: 'POST',
        body: {
          username: trimmed,
          forceRefresh,
        },
      });

      const jobId = res.data?.jobId || res.jobId;
      if (!jobId) {
        throw new Error('Server did not return a generation job ID.');
      }

      const sseUrl = buildSseUrl(`/api/v1/generations/${jobId}/stream`);
      const es = new EventSource(sseUrl);
      eventSourceRef.current = es;

      let finished = false;

      es.addEventListener('step', (event) => {
        try {
          const payload = JSON.parse(
            (event as MessageEvent).data
          ) as SseStepPayload;
          setSteps((prev) =>
            prev.map((step) =>
              step.key === payload.step
                ? {
                    ...step,
                    status: payload.status,
                    ms: payload.ms,
                    error: payload.error ?? null,
                  }
                : step
            )
          );
        } catch {
          // Ignore malformed event payloads
        }
      });

      es.addEventListener('completed', () => {
        finished = true;
        closeStream();
        setIsGenerating(false);
        setIsCompleted(true);
        setSteps((prev) =>
          prev.map((step) =>
            step.status === 'PENDING' || step.status === 'RUNNING'
              ? { ...step, status: 'COMPLETED' }
              : step
          )
        );

        redirectTimerRef.current = setTimeout(() => {
          router.push('/app/editor');
        }, 800);
      });

      es.addEventListener('failed', (event) => {
        finished = true;
        closeStream();
        setIsGenerating(false);
        let message = 'Portfolio generation failed. Please try again.';
        try {
          const payload = JSON.parse((event as MessageEvent).data) as {
            message?: string;
            error?: { message?: string };
          };
          message = payload.message || payload.error?.message || message;
        } catch {
          // Keep default message
        }
        setErrorMsg(message);
      });

      es.onerror = () => {
        if (finished) return;
        closeStream();
        setIsGenerating(false);
        setErrorMsg(
          'Lost connection to the generation stream. Please retry generation.'
        );
      };
    } catch (err) {
      setIsGenerating(false);
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Failed to start portfolio generation.');
      }
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#0B0D12] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#A3E635]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#232936] bg-[#151922] px-3.5 py-1.5 text-xs font-medium text-[#A3E635] mb-4">
            <Terminal className="h-3.5 w-3.5" />
            <span>AI Portfolio Pipeline</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Generate your developer portfolio
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Enter a GitHub username to inspect repositories, score impact, and
            build a customizable portfolio.
          </p>
        </div>

        <form
          onSubmit={startGeneration}
          className="rounded-2xl border border-[#232936] bg-[#151922] p-6 shadow-2xl space-y-4"
        >
          <div>
            <label
              htmlFor="github-username-input"
              className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-2"
            >
              GitHub Username
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Github className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="github-username-input"
                  type="text"
                  value={username}
                  disabled={isGenerating}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. torvalds"
                  className="w-full rounded-xl border border-[#232936] bg-[#0B0D12] pl-10 pr-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none transition focus:border-[#A3E635] focus:ring-2 focus:ring-[#A3E635]/30 disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating || isCompleted}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3E635] px-5 py-2.5 text-sm font-semibold text-[#0B0D12] transition hover:bg-[#bef264] disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate Portfolio</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={forceRefresh}
              disabled={isGenerating}
              onChange={(e) => setForceRefresh(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#232936] bg-[#0B0D12] accent-[#A3E635]"
            />
            <span>Force fresh GitHub fetch (bypass 24h snapshot cache)</span>
          </label>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => startGeneration()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-500/30 transition shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Generation</span>
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-[#232936] bg-[#151922] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Pipeline Progress
            </h2>
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/15 px-2.5 py-0.5 text-xs font-medium text-[#A3E635]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Opening editor...
              </span>
            )}
          </div>

          <ol className="space-y-3">
            {steps.map((step) => {
              const isRunning = step.status === 'RUNNING';
              const isDone = step.status === 'COMPLETED';
              const isFailed = step.status === 'FAILED';

              return (
                <li
                  key={step.key}
                  className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 transition ${
                    isRunning
                      ? 'border-[#A3E635]/50 bg-[#A3E635]/5'
                      : isFailed
                      ? 'border-red-500/40 bg-red-500/5'
                      : isDone
                      ? 'border-[#232936] bg-[#0B0D12]/60'
                      : 'border-[#232936]/70 bg-[#0B0D12]/30 opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {isDone && (
                        <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                      )}
                      {isRunning && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#A3E635]" />
                      )}
                      {isFailed && (
                        <AlertCircle className="h-4 w-4 text-red-400" />
                      )}
                      {step.status === 'PENDING' && (
                        <Circle className="h-4 w-4 text-[#64748B]" />
                      )}
                    </div>

                    <div>
                      <p
                        className={`text-sm font-medium ${
                          isDone || isRunning
                            ? 'text-[#F8FAFC]'
                            : isFailed
                            ? 'text-red-300'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        {isFailed && step.error ? step.error : step.subtext}
                      </p>
                    </div>
                  </div>

                  {typeof step.ms === 'number' && isDone && (
                    <span className="shrink-0 rounded-md border border-[#232936] bg-[#151922] px-2 py-0.5 font-mono text-[11px] text-[#A3E635]">
                      {step.ms}ms
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0D12] flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#A3E635]" />
        </div>
      }
    >
      <GeneratePageContent />
    </Suspense>
  );
}
