'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { LanguageBreakdown } from '@/types/portfolio';
import { formatLanguageVolume } from '@/components/templates/utils';

export interface LanguageDonutProps {
  languages?: LanguageBreakdown;
  accent?: string;
  variant?: 'dark' | 'light';
  title?: string;
}

interface LanguageDatum {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

const DEFAULT_PALETTE = [
  '#4F46E5',
  '#A3E635',
  '#38BDF8',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#64748B',
];

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function resolveAccent(accent?: string): string {
  if (accent && HEX_COLOR_RE.test(accent.trim())) {
    return accent.trim();
  }
  return DEFAULT_PALETTE[0];
}

export default function LanguageDonut({
  languages,
  accent,
  variant = 'dark',
  title = 'Language Breakdown',
}: LanguageDonutProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const primaryColor = resolveAccent(accent);

  const { chartData, totalCount } = useMemo(() => {
    const entries = Object.entries(languages || {})
      .filter(([, count]) => typeof count === 'number' && Number.isFinite(count) && count > 0)
      .sort((a, b) => b[1] - a[1]);

    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    if (total === 0) {
      return { chartData: [] as LanguageDatum[], totalCount: 0 };
    }

    const topEntries = entries.slice(0, 6);
    const otherTotal = entries.slice(6).reduce((sum, [, count]) => sum + count, 0);
    if (otherTotal > 0) {
      topEntries.push(['Other', otherTotal]);
    }

    const palette = [
      primaryColor,
      ...DEFAULT_PALETTE.filter((color) => color.toLowerCase() !== primaryColor.toLowerCase()),
    ];

    const data: LanguageDatum[] = topEntries.map(([name, value], index) => ({
      name,
      value,
      percentage: Math.round((value / total) * 1000) / 10,
      color: palette[index % palette.length],
    }));

    return { chartData: data, totalCount: total };
  }, [languages, primaryColor]);

  const isDark = variant === 'dark';

  if (chartData.length === 0) {
    return (
      <div
        className={`flex h-full min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center ${
          isDark
            ? 'border-white/10 bg-white/[0.02] text-slate-400'
            : 'border-neutral-200 bg-neutral-50 text-neutral-500'
        }`}
      >
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs opacity-75">No public repository language data available.</p>
      </div>
    );
  }

  const topLanguage = chartData[0];
  const isByteScale = chartData.some((item) => item.value >= 1024);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="86%"
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => {
                    const numeric = Number(value) || 0;
                    const pct = totalCount > 0 ? Math.round((numeric / totalCount) * 1000) / 10 : 0;
                    return [`${formatLanguageVolume(numeric, isByteScale)} (${pct}%)`, String(name)];
                  }}
                  contentStyle={{
                    backgroundColor: isDark ? '#0B0D12' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: isDark ? '#F8FAFC' : '#111827',
                  }}
                  itemStyle={{
                    color: isDark ? '#E2E8F0' : '#1F2937',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div
              className={`h-full w-full animate-pulse rounded-full border-[14px] ${
                isDark ? 'border-white/10' : 'border-neutral-200'
              }`}
              aria-hidden="true"
            />
          )}

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={`max-w-[78px] truncate text-xs font-semibold ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}
            >
              {topLanguage.name}
            </span>
            <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-neutral-500'}`}>
              {topLanguage.percentage}%
            </span>
          </div>
        </div>

        <ul className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
          {chartData.map((entry) => (
            <li
              key={entry.name}
              className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                isDark ? 'bg-white/[0.03] text-slate-200' : 'bg-neutral-100/80 text-neutral-800'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium">{entry.name}</span>
              </span>
              <span className={`shrink-0 tabular-nums ${isDark ? 'text-slate-400' : 'text-neutral-500'}`}>
                {entry.percentage}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
