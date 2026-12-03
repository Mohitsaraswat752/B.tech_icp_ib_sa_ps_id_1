'use client';

import React from 'react';
import { Check, LayoutGrid, Minus, Terminal } from 'lucide-react';
import type { Portfolio } from '../../_lib/types';

interface ThemeTabProps {
  portfolio: Portfolio;
  onChange: (updater: (prev: Portfolio) => Portfolio) => void;
}

const TEMPLATE_OPTIONS = [
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean editorial layout with crisp typography and generous spacing.',
    icon: <Minus className="h-4 w-4" />,
  },
  {
    id: 'bento',
    name: 'Bento',
    description: 'Modular card grid highlighting top repositories and stack metrics.',
    icon: <LayoutGrid className="h-4 w-4" />,
  },
  {
    id: 'terminal',
    name: 'Terminal',
    description: 'Monospace command-line inspired layout for systems builders.',
    icon: <Terminal className="h-4 w-4" />,
  },
] as const;

const ACCENT_SWATCHES = [
  { label: 'Electric Lime', hex: '#A3E635' },
  { label: 'Sky Cyan', hex: '#38BDF8' },
  { label: 'Violet', hex: '#A855F7' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Emerald', hex: '#10B981' },
  { label: 'Rose', hex: '#F43F5E' },
];

export function ThemeTab({ portfolio, onChange }: ThemeTabProps) {
  const activeTemplate = portfolio.templateId || 'minimal';
  const activeAccent = portfolio.theme?.accent || '#A3E635';

  function selectTemplate(templateId: string) {
    onChange((prev) => ({
      ...prev,
      templateId,
    }));
  }

  function updateAccent(hex: string) {
    onChange((prev) => ({
      ...prev,
      theme: {
        ...(prev.theme || {}),
        accent: hex,
      },
    }));
  }

  return (
    <div className="space-y-6">
      {/* Template Selector */}
      <div className="space-y-3">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            Portfolio Template
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Switch layouts instantaneously without losing any edits.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {TEMPLATE_OPTIONS.map((tpl) => {
            const isSelected = activeTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => selectTemplate(tpl.id)}
                className={`text-left rounded-xl border p-4 transition flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'border-[#A3E635] bg-[#A3E635]/5 ring-1 ring-[#A3E635]/40'
                    : 'border-[#232936] bg-[#151922] hover:border-[#334155]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 rounded-lg border p-2 ${
                      isSelected
                        ? 'border-[#A3E635]/40 bg-[#A3E635]/15 text-[#A3E635]'
                        : 'border-[#232936] bg-[#0B0D12] text-[#94A3B8]'
                    }`}
                  >
                    {tpl.icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">
                      {tpl.name}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <span className="shrink-0 rounded-full bg-[#A3E635] p-1 text-[#0B0D12]">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent Color Picker */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-4">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            Accent Color
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Applied to highlights, badges, and interactive links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENT_SWATCHES.map((swatch) => {
            const isActive =
              activeAccent.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={`Select ${swatch.label} (${swatch.hex})`}
                onClick={() => updateAccent(swatch.hex)}
                className={`h-8 w-8 rounded-full border-2 transition flex items-center justify-center ${
                  isActive
                    ? 'border-[#F8FAFC] scale-110'
                    : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {isActive && <Check className="h-3.5 w-3.5 text-[#0B0D12]" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <label
            htmlFor="custom-accent-picker"
            className="text-xs text-[#94A3B8]"
          >
            Custom Hex
          </label>
          <div className="flex items-center gap-2 flex-1">
            <input
              id="custom-accent-picker"
              type="color"
              value={
                /^#[0-9A-Fa-f]{6}$/.test(activeAccent)
                  ? activeAccent
                  : '#A3E635'
              }
              onChange={(e) => updateAccent(e.target.value)}
              className="h-8 w-10 cursor-pointer rounded border border-[#232936] bg-[#0B0D12] p-0.5"
            />
            <input
              type="text"
              aria-label="Custom accent hex code"
              value={activeAccent}
              onChange={(e) => updateAccent(e.target.value)}
              placeholder="#A3E635"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-1.5 font-mono text-xs text-[#F8FAFC] outline-none focus:border-[#A3E635]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
