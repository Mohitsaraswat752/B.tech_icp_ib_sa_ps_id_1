'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { getPortfolioIdentity } from '@/components/templates/utils';
import { downloadPortfolioAsHtml } from '@/utils/exportStaticHtml';
import type { PortfolioData } from '@/types/portfolio';

export interface PublicActionBarProps {
  data: PortfolioData;
  slug?: string;
}

export default function PublicActionBar({ data, slug }: PublicActionBarProps) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');

  const resolvedSlug = (slug || data.slug || '').trim().toLowerCase();
  const identity = getPortfolioIdentity(data);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setShareUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopyLink() {
    const targetUrl =
      shareUrl ||
      (typeof window !== 'undefined' ? window.location.href : `/u/${resolvedSlug}`);

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      } else if (typeof document !== 'undefined') {
        const input = document.createElement('input');
        input.value = targetUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const encodedUrl = encodeURIComponent(shareUrl);
  const shareText = encodeURIComponent(
    `${identity.displayName} — ${identity.headline}`
  );
  const xShareHref = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${shareText}`;
  const linkedInShareHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;

  return (
    <>
      <aside
        aria-label="Portfolio share and export actions"
        className="fixed right-3 top-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-[#0B0D12]/90 p-1.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md sm:right-5 sm:top-4"
      >
        <button
          type="button"
          onClick={() => void handleCopyLink()}
          aria-label="Copy Portfolio Link"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 py-1.5 font-semibold text-white transition hover:bg-[#4338CA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Copy Portfolio Link</span>
              <span className="sm:hidden">Copy Link</span>
            </>
          )}
        </button>

        <a
          href={xShareHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share portfolio on X"
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#151922] px-2.5 py-1.5 font-medium text-slate-200 transition hover:border-white/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
        >
          <Share2 className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
          <span>X</span>
        </a>

        <a
          href={linkedInShareHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share portfolio on LinkedIn"
          className="inline-flex items-center rounded-xl border border-white/10 bg-[#151922] px-2.5 py-1.5 font-medium text-slate-200 transition hover:border-white/25 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
        >
          LinkedIn
        </a>

        <button
          type="button"
          onClick={() => downloadPortfolioAsHtml(data)}
          aria-label="Export portfolio as static HTML"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#151922] px-3 py-1.5 font-medium text-slate-200 transition hover:border-[#A3E635]/60 hover:text-[#A3E635] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Export HTML</span>
          <span className="sm:hidden">HTML</span>
        </button>
      </aside>

      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-[#A3E635]/40 bg-[#151922] px-4 py-2.5 text-xs font-semibold text-white shadow-2xl"
        >
          <Check className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
          <span>Copied! Portfolio link is on your clipboard.</span>
        </div>
      )}
    </>
  );
}
