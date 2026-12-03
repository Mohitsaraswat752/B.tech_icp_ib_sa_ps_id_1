'use client';

import React from 'react';
import { Globe, Search } from 'lucide-react';
import {
  extractProfileExtras,
  upsertProfileExtras,
  type Portfolio,
} from '../../_lib/types';

interface SettingsTabProps {
  portfolio: Portfolio;
  onChange: (updater: (prev: Portfolio) => Portfolio) => void;
}

const SLUG_REGEX = /^[a-z0-9-]{3,30}$/;

export function SettingsTab({ portfolio, onChange }: SettingsTabProps) {
  const extras = extractProfileExtras(portfolio.sections);
  const slugValue = portfolio.slug || '';
  const isSlugValid = !slugValue || SLUG_REGEX.test(slugValue);

  return (
    <div className="space-y-6">
      {/* Custom Slug */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#A3E635]" />
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            Public URL Slug
          </h3>
        </div>

        <div className="flex items-center rounded-lg border border-[#232936] bg-[#0B0D12] overflow-hidden focus-within:border-[#A3E635]">
          <span className="px-3 py-2 text-xs font-mono text-[#64748B] border-r border-[#232936] bg-[#151922]/50 select-none">
            /u/
          </span>
          <input
            type="text"
            aria-label="Public portfolio slug"
            value={slugValue}
            onChange={(e) => {
              const normalized = e.target.value
                .toLowerCase()
                .replace(/[^a-z0-9-]/g, '');
              onChange((prev) => ({
                ...prev,
                slug: normalized,
              }));
            }}
            placeholder="your-handle"
            className="w-full bg-transparent px-3 py-2 font-mono text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none"
          />
        </div>

        {!isSlugValid ? (
          <p className="text-xs text-red-400">
            Slug must be 3–30 characters using lowercase letters, numbers, or
            hyphens.
          </p>
        ) : (
          <p className="text-xs text-[#94A3B8]">
            Live preview:{' '}
            <span className="font-mono text-[#A3E635]">
              /u/{slugValue || 'your-handle'}
            </span>
          </p>
        )}
      </div>

      {/* SEO Metadata */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-[#A3E635]" />
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            SEO & OpenGraph Metadata
          </h3>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="seo-title"
            className="block text-xs text-[#94A3B8]"
          >
            Meta Title
          </label>
          <input
            id="seo-title"
            type="text"
            value={extras.seo.title}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                sections: upsertProfileExtras(prev.sections, {
                  ...extras,
                  seo: { ...extras.seo, title: e.target.value },
                }),
              }))
            }
            placeholder="Jane Doe · Software Engineer"
            className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="seo-description"
            className="block text-xs text-[#94A3B8]"
          >
            Meta Description
          </label>
          <textarea
            id="seo-description"
            rows={3}
            value={extras.seo.description}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                sections: upsertProfileExtras(prev.sections, {
                  ...extras,
                  seo: { ...extras.seo, description: e.target.value },
                }),
              }))
            }
            placeholder="Explore open source systems, TypeScript tools, and engineering highlights."
            className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635] resize-y"
          />
        </div>
      </div>
    </div>
  );
}
