'use client';

import React from 'react';
import { Globe, Github, Linkedin, Mail, MapPin, Twitter } from 'lucide-react';
import {
  extractProfileExtras,
  upsertProfileExtras,
  type Portfolio,
  type ProfileExtras,
} from '../../_lib/types';

interface ProfileTabProps {
  portfolio: Portfolio;
  onChange: (updater: (prev: Portfolio) => Portfolio) => void;
}

const BIO_RECOMMENDED_MAX = 500;

export function ProfileTab({ portfolio, onChange }: ProfileTabProps) {
  const extras = extractProfileExtras(portfolio.sections);
  const bioLength = portfolio.bio?.value?.length || 0;

  function updateExtras(nextExtras: ProfileExtras) {
    onChange((prev) => ({
      ...prev,
      sections: upsertProfileExtras(prev.sections, nextExtras),
    }));
  }

  return (
    <div className="space-y-6">
      {/* Headline */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="editor-headline"
            className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
          >
            Headline
          </label>
          {portfolio.headline?.isEdited && (
            <span className="rounded-full bg-[#A3E635]/15 px-2 py-0.5 text-[10px] font-medium text-[#A3E635]">
              Edited
            </span>
          )}
        </div>
        <input
          id="editor-headline"
          type="text"
          value={portfolio.headline?.value || ''}
          onChange={(e) => {
            const value = e.target.value;
            onChange((prev) => ({
              ...prev,
              headline: { value, isEdited: true },
            }));
          }}
          placeholder="Full-Stack Engineer & Open Source Builder"
          className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
        />
      </div>

      {/* Bio */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="editor-bio"
            className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
          >
            Developer Bio
          </label>
          <div className="flex items-center gap-2">
            {portfolio.bio?.isEdited && (
              <span className="rounded-full bg-[#A3E635]/15 px-2 py-0.5 text-[10px] font-medium text-[#A3E635]">
                Edited
              </span>
            )}
            <span
              className={`font-mono text-[11px] ${
                bioLength > BIO_RECOMMENDED_MAX
                  ? 'text-amber-400'
                  : 'text-[#94A3B8]'
              }`}
            >
              {bioLength}/{BIO_RECOMMENDED_MAX}
            </span>
          </div>
        </div>
        <textarea
          id="editor-bio"
          rows={5}
          value={portfolio.bio?.value || ''}
          onChange={(e) => {
            const value = e.target.value;
            onChange((prev) => ({
              ...prev,
              bio: { value, isEdited: true },
            }));
          }}
          placeholder="Tell visitors what you build, the systems you care about, and your engineering focus..."
          className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635] resize-y"
        />
      </div>

      {/* Location */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-2">
        <label
          htmlFor="editor-location"
          className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
        >
          Location
        </label>
        <div className="relative">
          <MapPin className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="editor-location"
            type="text"
            value={extras.location}
            onChange={(e) =>
              updateExtras({ ...extras, location: e.target.value })
            }
            placeholder="San Francisco, CA · Remote"
            className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
          />
        </div>
      </div>

      {/* Social Links */}
      <div className="rounded-xl border border-[#232936] bg-[#151922] p-4 space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
          Social & Contact Links
        </h3>

        <div className="space-y-2.5">
          <div className="relative">
            <Github className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              aria-label="GitHub URL"
              value={extras.socials.github}
              onChange={(e) =>
                updateExtras({
                  ...extras,
                  socials: { ...extras.socials, github: e.target.value },
                })
              }
              placeholder="https://github.com/username"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div className="relative">
            <Linkedin className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              aria-label="LinkedIn URL"
              value={extras.socials.linkedin}
              onChange={(e) =>
                updateExtras({
                  ...extras,
                  socials: { ...extras.socials, linkedin: e.target.value },
                })
              }
              placeholder="https://linkedin.com/in/username"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div className="relative">
            <Twitter className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              aria-label="X / Twitter URL"
              value={extras.socials.twitter}
              onChange={(e) =>
                updateExtras({
                  ...extras,
                  socials: { ...extras.socials, twitter: e.target.value },
                })
              }
              placeholder="https://x.com/username"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div className="relative">
            <Globe className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              aria-label="Personal Website URL"
              value={extras.socials.website}
              onChange={(e) =>
                updateExtras({
                  ...extras,
                  socials: { ...extras.socials, website: e.target.value },
                })
              }
              placeholder="https://yourdomain.dev"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div className="relative">
            <Mail className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              aria-label="Contact Email"
              value={extras.socials.email}
              onChange={(e) =>
                updateExtras({
                  ...extras,
                  socials: { ...extras.socials, email: e.target.value },
                })
              }
              placeholder="hello@yourdomain.dev"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
