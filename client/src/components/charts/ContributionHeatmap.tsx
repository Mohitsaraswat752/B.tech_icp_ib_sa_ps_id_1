'use client';

import React, { useMemo, useState } from 'react';
import type {
  ContributionDay,
  ContributionWeek,
  PortfolioContributions,
} from '@/types/portfolio';

export interface ContributionHeatmapProps {
  contributions?: PortfolioContributions;
  accent?: string;
  variant?: 'bento' | 'terminal';
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function resolveAccent(accent?: string, fallback = '#4F46E5'): string {
  if (accent && HEX_COLOR_RE.test(accent.trim())) {
    return accent.trim();
  }
  return fallback;
}

function getLevelOpacity(count: number, maxCount: number): number {
  if (count <= 0) return 0;
  if (maxCount <= 1) return 0.9;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 0.3;
  if (ratio <= 0.5) return 0.52;
  if (ratio <= 0.75) return 0.75;
  return 1;
}

function formatContributionDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function normalizeWeeks(rawWeeks?: Array<ContributionWeek | ContributionDay[]>): ContributionDay[][] {
  if (!Array.isArray(rawWeeks)) return [];
  return rawWeeks
    .slice(-52)
    .map((week) => {
      if (Array.isArray(week)) return week;
      if (week && Array.isArray(week.contributionDays)) {
        return week.contributionDays;
      }
      return [];
    })
    .filter((days) => days.length > 0);
}

export default function ContributionHeatmap({
  contributions,
  accent,
  variant = 'bento',
}: ContributionHeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);
  const resolvedAccent = resolveAccent(
    accent,
    variant === 'terminal' ? '#A3E635' : '#4F46E5'
  );

  const { weeks, totalCount, maxCount } = useMemo(() => {
    const normalized = normalizeWeeks(contributions?.weeks);
    let computedTotal = 0;
    let maxVal = 0;

    for (const week of normalized) {
      for (const day of week) {
        const count = typeof day.contributionCount === 'number' ? day.contributionCount : 0;
        computedTotal += count;
        if (count > maxVal) maxVal = count;
      }
    }

    const total =
      typeof contributions?.totalContributions === 'number'
        ? contributions.totalContributions
        : computedTotal;

    return {
      weeks: normalized,
      totalCount: total,
      maxCount: maxVal,
    };
  }, [contributions]);

  const isTerminal = variant === 'terminal';

  if (weeks.length === 0) {
    return (
      <div
        className={`rounded-xl border border-dashed p-5 text-center ${
          isTerminal
            ? 'border-slate-800 bg-[#0A0E14] text-slate-400'
            : 'border-white/10 bg-[#0B0D12]/60 text-slate-400'
        }`}
      >
        <p className="text-xs font-medium text-slate-300">
          52-Week Contribution Activity
        </p>
        <p className="mt-1 text-xs text-slate-400">
          No contribution heatmap data available for this snapshot yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="font-medium text-slate-300">
          {totalCount.toLocaleString()} contributions across {weeks.length}{' '}
          {weeks.length === 1 ? 'week' : 'weeks'}
        </p>

        <p
          aria-live="polite"
          className="min-h-[18px] font-mono text-[11px] text-slate-300"
        >
          {hoveredDay
            ? `${hoveredDay.contributionCount} ${
                hoveredDay.contributionCount === 1 ? 'contribution' : 'contributions'
              } on ${formatContributionDate(hoveredDay.date)}`
            : 'Hover or focus a day to inspect activity'}
        </p>
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="inline-flex gap-1"
          role="grid"
          aria-label="52-week GitHub contribution heatmap"
        >
          {weeks.map((days, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-1" role="row">
              {days.map((day, dayIdx) => {
                const count =
                  typeof day.contributionCount === 'number' ? day.contributionCount : 0;
                const opacity = getLevelOpacity(count, maxCount);
                const label = `${count} ${
                  count === 1 ? 'contribution' : 'contributions'
                } on ${formatContributionDate(day.date)}`;

                return (
                  <button
                    key={day.date || `${weekIdx}-${dayIdx}`}
                    type="button"
                    aria-label={label}
                    title={label}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(day)}
                    onBlur={() => setHoveredDay(null)}
                    className={`h-3 w-3 rounded-[3px] border border-white/5 transition hover:scale-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white ${
                      count <= 0
                        ? isTerminal
                          ? 'bg-slate-900'
                          : 'bg-white/[0.06]'
                        : ''
                    }`}
                    style={
                      count > 0
                        ? {
                            backgroundColor: resolvedAccent,
                            opacity,
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Intensity Legend */}
      <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
        <span>Less</span>
        <span
          className={`h-2.5 w-2.5 rounded-[2px] border border-white/10 ${
            isTerminal ? 'bg-slate-900' : 'bg-white/[0.06]'
          }`}
          aria-hidden="true"
        />
        {[0.3, 0.52, 0.75, 1].map((opacity) => (
          <span
            key={opacity}
            className="h-2.5 w-2.5 rounded-[2px]"
            style={{ backgroundColor: resolvedAccent, opacity }}
            aria-hidden="true"
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
