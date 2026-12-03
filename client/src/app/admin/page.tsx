'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Globe,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch, ApiClientError, getAuthToken } from '../app/_lib/api';
import type { AuthUser, PortfolioStatus } from '../app/_lib/types';

interface AdminCounts {
  totalUsers: number;
  totalPortfolios: number;
  publishedPortfolios: number;
  takenDownPortfolios: number;
  totalGenerations: number;
}

interface QuotaPoint {
  id: string;
  sampledAt: string;
  recordedAt: string;
  remaining: number;
  limit: number;
  resetAt: string;
  tokenType: string;
}

interface RecentJobRow {
  id: string;
  username: string;
  status: string;
  durationMs: number;
  startedAt: string | null;
  finishedAt: string | null;
  githubCalls: number;
  cacheHits: number;
  error: string | null;
}

interface PortfolioModerationRow {
  id: string;
  slug: string | null;
  username: string;
  ownerEmail: string;
  ownerName: string;
  templateId: string;
  status: PortfolioStatus;
  isPublished: boolean;
  isTakenDown: boolean;
  updatedAt: string;
  createdAt: string;
}

interface ModerationTarget {
  portfolio: PortfolioModerationRow;
  action: 'TAKEDOWN' | 'RESTORE';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: QuotaPoint }>;
}

function QuotaChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const formattedTime = new Date(point.sampledAt).toLocaleString();

  return (
    <div className="rounded-xl border border-[#232936] bg-[#151922] px-3.5 py-2.5 text-xs shadow-2xl">
      <p className="font-medium text-[#F8FAFC]">{formattedTime}</p>
      <p className="mt-1 text-[#A3E635] font-mono">
        Remaining: {point.remaining.toLocaleString()} /{' '}
        {point.limit.toLocaleString()}
      </p>
      <p className="text-[#94A3B8] mt-0.5">{point.tokenType}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: PortfolioStatus }) {
  if (status === 'PUBLISHED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#A3E635]">
        Published
      </span>
    );
  }
  if (status === 'TAKEN_DOWN') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
        Taken Down
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#232936] bg-[#0B0D12] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
      Draft
    </span>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<AdminCounts>({
    totalUsers: 0,
    totalPortfolios: 0,
    publishedPortfolios: 0,
    takenDownPortfolios: 0,
    totalGenerations: 0,
  });
  const [latestQuota, setLatestQuota] = useState<QuotaPoint | null>(null);
  const [quotaHistory, setQuotaHistory] = useState<QuotaPoint[]>([]);
  const [recentJobs, setRecentJobs] = useState<RecentJobRow[]>([]);
  const [portfolios, setPortfolios] = useState<PortfolioModerationRow[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [moderationTarget, setModerationTarget] =
    useState<ModerationTarget | null>(null);
  const [moderationReason, setModerationReason] = useState('');
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [isModerating, setIsModerating] = useState(false);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    let cancelled = false;

    async function initAdminDashboard() {
      try {
        const meRes = await apiFetch<{
          user?: AuthUser;
          data?: { user: AuthUser };
        }>('/api/v1/auth/me');
        const user = meRes.user || meRes.data?.user;

        if (!user || user.role !== 'ADMIN') {
          router.replace('/app/editor');
          return;
        }

        const [statsRes, quotaRes] = await Promise.all([
          apiFetch<{
            data: {
              counts: AdminCounts;
              latestQuota: QuotaPoint | null;
              recentGenerations: RecentJobRow[];
              portfolios: PortfolioModerationRow[];
            };
          }>('/api/v1/admin/stats'),
          apiFetch<{ data: QuotaPoint[] }>('/api/v1/admin/quota'),
        ]);

        if (cancelled) return;

        setCounts(statsRes.data.counts);
        setLatestQuota(statsRes.data.latestQuota);
        setRecentJobs(statsRes.data.recentGenerations || []);
        setPortfolios(statsRes.data.portfolios || []);
        setQuotaHistory(quotaRes.data || []);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 403) {
          router.replace('/app/editor');
          return;
        }
        setError(
          err instanceof Error ? err.message : 'Failed to load admin telemetry.'
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    initAdminDashboard();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const filteredPortfolios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return portfolios.filter((row) => {
      if (statusFilter === 'PUBLISHED' && row.status !== 'PUBLISHED') {
        return false;
      }
      if (statusFilter === 'TAKEN_DOWN' && row.status !== 'TAKEN_DOWN') {
        return false;
      }
      if (
        statusFilter === 'DRAFT' &&
        (row.status === 'PUBLISHED' || row.status === 'TAKEN_DOWN')
      ) {
        return false;
      }

      if (!q) return true;
      return (
        row.username.toLowerCase().includes(q) ||
        row.ownerEmail.toLowerCase().includes(q) ||
        (row.slug && row.slug.toLowerCase().includes(q))
      );
    });
  }, [portfolios, searchQuery, statusFilter]);

  const chartData = useMemo(
    () =>
      quotaHistory.map((item) => ({
        ...item,
        timeLabel: new Date(item.sampledAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
    [quotaHistory]
  );

  async function handleSubmitModeration(e: React.FormEvent) {
    e.preventDefault();
    if (!moderationTarget) return;

    const trimmedReason = moderationReason.trim();
    if (trimmedReason.length < 5) {
      setModerationError('Reason is required (minimum 5 characters).');
      return;
    }

    setModerationError(null);
    setIsModerating(true);

    const { portfolio: targetRow, action } = moderationTarget;
    const previousPortfolios = portfolios;
    const nextStatus: PortfolioStatus =
      action === 'TAKEDOWN' ? 'TAKEN_DOWN' : 'DRAFT';

    // Optimistic UI update
    setPortfolios((prev) =>
      prev.map((row) =>
        row.id === targetRow.id
          ? {
              ...row,
              status: nextStatus,
              isPublished: false,
              isTakenDown: action === 'TAKEDOWN',
            }
          : row
      )
    );
    setModerationTarget(null);
    setModerationReason('');

    try {
      const res = await apiFetch<{ data?: PortfolioModerationRow }>(
        `/api/v1/admin/portfolios/${targetRow.id}`,
        {
          method: 'PATCH',
          body: { action, reason: trimmedReason },
        }
      );

      if (res.data) {
        setPortfolios((prev) =>
          prev.map((row) => (row.id === targetRow.id ? res.data! : row))
        );
      }

      setCounts((prev) => ({
        ...prev,
        publishedPortfolios:
          targetRow.status === 'PUBLISHED' && action === 'TAKEDOWN'
            ? Math.max(0, prev.publishedPortfolios - 1)
            : prev.publishedPortfolios,
        takenDownPortfolios:
          action === 'TAKEDOWN'
            ? prev.takenDownPortfolios + 1
            : Math.max(0, prev.takenDownPortfolios - 1),
      }));

      setToast({
        type: 'success',
        text:
          action === 'TAKEDOWN'
            ? `Portfolio @${targetRow.username} has been taken down.`
            : `Portfolio @${targetRow.username} has been restored to draft.`,
      });
    } catch (err) {
      // Roll back optimistic update on failure
      setPortfolios(previousPortfolios);
      setToast({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Moderation update failed. Reverted changes.',
      });
    } finally {
      setIsModerating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0D12] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#A3E635]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-[#151922] p-6 text-center space-y-4">
          <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
          <p className="text-sm text-[#94A3B8]">{error}</p>
          <Link
            href="/app/editor"
            className="inline-block rounded-xl bg-[#A3E635] px-4 py-2 text-sm font-semibold text-[#0B0D12]"
          >
            Back to Editor
          </Link>
        </div>
      </div>
    );
  }

  const remainingQuota =
    latestQuota?.remaining ??
    (quotaHistory.length > 0
      ? quotaHistory[quotaHistory.length - 1].remaining
      : null);

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F8FAFC]">
      <header className="border-b border-[#232936] bg-[#151922] px-6 py-4">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 p-2 text-[#A3E635]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Admin Operations & Moderation
              </h1>
              <p className="text-xs text-[#94A3B8]">
                GitHub quota telemetry, pipeline health, and portfolio moderation
              </p>
            </div>
          </div>

          <Link
            href="/app/editor"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232936] bg-[#0B0D12] px-3.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Editor</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
        {/* KPI Row */}
        <section
          aria-label="Platform KPIs"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="rounded-2xl border border-[#232936] bg-[#151922] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Total Users
              </span>
              <Users className="h-4 w-4 text-[#A3E635]" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              {counts.totalUsers.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {counts.totalPortfolios} portfolios created
            </p>
          </div>

          <div className="rounded-2xl border border-[#232936] bg-[#151922] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Published Portfolios
              </span>
              <Globe className="h-4 w-4 text-[#A3E635]" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#A3E635]">
              {counts.publishedPortfolios.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {counts.takenDownPortfolios} taken down
            </p>
          </div>

          <div className="rounded-2xl border border-[#232936] bg-[#151922] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Total Generations
              </span>
              <Cpu className="h-4 w-4 text-[#A3E635]" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">
              {counts.totalGenerations.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              SSE pipeline executions
            </p>
          </div>

          <div className="rounded-2xl border border-[#232936] bg-[#151922] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                GitHub Quota Remaining
              </span>
              <Activity className="h-4 w-4 text-[#A3E635]" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight font-mono text-[#A3E635]">
              {remainingQuota !== null ? remainingQuota.toLocaleString() : '—'}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {latestQuota?.tokenType || 'No samples recorded yet'}
            </p>
          </div>
        </section>

        {/* Quota Chart + Recent Jobs */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-[#232936] bg-[#151922] p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">
                  GitHub API Quota History
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Chronological remaining rate-limit calls across the last 50 samples
                </p>
              </div>
            </div>

            {chartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center rounded-xl border border-dashed border-[#232936] text-xs text-[#94A3B8]">
                No GitHub quota telemetry samples recorded yet.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid stroke="#232936" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="timeLabel"
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip content={<QuotaChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="remaining"
                      stroke="#A3E635"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#A3E635' }}
                      activeDot={{ r: 5, fill: '#A3E635' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#232936] bg-[#151922] p-6 flex flex-col">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Recent Generation Jobs
            </h2>
            <p className="text-xs text-[#94A3B8] mb-4">
              Latest 10 pipeline executions
            </p>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-64 pr-1">
              {recentJobs.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No generation jobs yet.</p>
              ) : (
                recentJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-[#232936] bg-[#0B0D12] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium text-[#F8FAFC] truncate">
                        @{job.username}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          job.status === 'COMPLETED'
                            ? 'bg-[#A3E635]/15 text-[#A3E635]'
                            : job.status === 'FAILED'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>{job.durationMs}ms</span>
                      <span>
                        {job.githubCalls} GH · {job.cacheHits} cache
                      </span>
                    </div>
                    {job.error && (
                      <p className="mt-1 text-[11px] text-red-300 truncate">
                        {job.error}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Portfolio Moderation Table */}
        <section className="rounded-2xl border border-[#232936] bg-[#151922] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Portfolio Moderation
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Review published portfolios and enforce takedowns or restorations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search username or email..."
                  className="rounded-lg border border-[#232936] bg-[#0B0D12] pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
                />
              </div>

              <div className="inline-flex rounded-lg border border-[#232936] bg-[#0B0D12] p-0.5 text-xs">
                {(['ALL', 'PUBLISHED', 'DRAFT', 'TAKEN_DOWN'] as const).map(
                  (filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        statusFilter === filter
                          ? 'bg-[#151922] text-[#A3E635]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {filter === 'ALL'
                        ? 'All'
                        : filter === 'TAKEN_DOWN'
                        ? 'Taken Down'
                        : filter.charAt(0) + filter.slice(1).toLowerCase()}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232936] text-[#94A3B8] uppercase tracking-wider text-[11px]">
                  <th className="py-3 pr-4 font-medium">Username</th>
                  <th className="py-3 pr-4 font-medium">Owner Email</th>
                  <th className="py-3 pr-4 font-medium">Template</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 font-medium">Last Updated</th>
                  <th className="py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232936]/70">
                {filteredPortfolios.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[#94A3B8]"
                    >
                      No portfolios match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredPortfolios.map((row) => {
                    const isTakenDown = row.status === 'TAKEN_DOWN';
                    return (
                      <tr key={row.id} className="hover:bg-[#0B0D12]/40">
                        <td className="py-3 pr-4 font-mono font-medium text-[#F8FAFC]">
                          @{row.username}
                          {row.slug && row.slug !== row.username && (
                            <span className="ml-1.5 text-[#64748B]">
                              (/u/{row.slug})
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-[#94A3B8]">
                          {row.ownerEmail || '—'}
                        </td>
                        <td className="py-3 pr-4 capitalize text-[#F8FAFC]">
                          {row.templateId}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="py-3 pr-4 text-[#94A3B8]">
                          {row.updatedAt
                            ? new Date(row.updatedAt).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="py-3 text-right">
                          {isTakenDown ? (
                            <button
                              type="button"
                              onClick={() => {
                                setModerationTarget({
                                  portfolio: row,
                                  action: 'RESTORE',
                                });
                                setModerationReason('');
                                setModerationError(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#A3E635]/40 bg-[#A3E635]/10 px-2.5 py-1 font-medium text-[#A3E635] hover:bg-[#A3E635]/20 transition"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>Restore</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setModerationTarget({
                                  portfolio: row,
                                  action: 'TAKEDOWN',
                                });
                                setModerationReason('');
                                setModerationError(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-medium text-red-300 hover:bg-red-500/20 transition"
                            >
                              <ShieldAlert className="h-3 w-3" />
                              <span>Takedown</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Moderation Reason Modal */}
      {moderationTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="moderation-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#232936] bg-[#151922] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="moderation-modal-title"
                className="text-base font-semibold text-[#F8FAFC]"
              >
                {moderationTarget.action === 'TAKEDOWN'
                  ? `Takedown @${moderationTarget.portfolio.username}`
                  : `Restore @${moderationTarget.portfolio.username}`}
              </h3>
              <button
                type="button"
                onClick={() => setModerationTarget(null)}
                aria-label="Close moderation dialog"
                className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#94A3B8]">
              {moderationTarget.action === 'TAKEDOWN'
                ? 'Taking down this portfolio immediately hides it from public access.'
                : 'Restoring this portfolio returns it to draft status so the owner can review and re-publish.'}
            </p>

            {moderationError && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {moderationError}
              </p>
            )}

            <form onSubmit={handleSubmitModeration} className="space-y-4">
              <div>
                <label
                  htmlFor="moderation-reason-input"
                  className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
                >
                  Moderation Reason *
                </label>
                <textarea
                  id="moderation-reason-input"
                  rows={3}
                  value={moderationReason}
                  onChange={(e) => {
                    setModerationReason(e.target.value);
                    if (moderationError) setModerationError(null);
                  }}
                  placeholder="Provide an audit reason (minimum 5 characters)..."
                  className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModerationTarget(null)}
                  className="rounded-lg border border-[#232936] bg-[#0B0D12] px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isModerating}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                    moderationTarget.action === 'TAKEDOWN'
                      ? 'bg-red-500 text-white hover:bg-red-600'
                      : 'bg-[#A3E635] text-[#0B0D12] hover:bg-[#bef264]'
                  }`}
                >
                  {isModerating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {moderationTarget.action === 'TAKEDOWN'
                      ? 'Confirm Takedown'
                      : 'Confirm Restore'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-2xl ${
            toast.type === 'success'
              ? 'border-[#A3E635]/40 bg-[#151922] text-[#F8FAFC]'
              : 'border-red-500/40 bg-[#151922] text-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#A3E635] shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
