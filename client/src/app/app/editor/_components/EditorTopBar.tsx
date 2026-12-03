'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Save,
  Shield,
  Terminal,
} from 'lucide-react';
import { DownloadResumeButton } from '@/components/pdf/ResumePDF';
import type { Portfolio } from '../../_lib/types';

interface EditorTopBarProps {
  portfolio: Portfolio;
  isDirty: boolean;
  isSaving: boolean;
  isSyncing: boolean;
  isTogglingPublish: boolean;
  isAdmin?: boolean;
  onSave: () => void;
  onSyncClick: () => void;
  onTogglePublish: () => void;
}

export function EditorTopBar({
  portfolio,
  isDirty,
  isSaving,
  isSyncing,
  isTogglingPublish,
  isAdmin = false,
  onSave,
  onSyncClick,
  onTogglePublish,
}: EditorTopBarProps) {
  const isPublished = portfolio.status === 'PUBLISHED';

  return (
    <header className="h-14 shrink-0 border-b border-[#232936] bg-[#151922] px-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/app/generate"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#F8FAFC] hover:text-[#A3E635] transition shrink-0"
        >
          <Terminal className="h-4 w-4 text-[#A3E635]" />
          <span className="hidden sm:inline">Portfolio Studio</span>
        </Link>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium shrink-0 ${
            isDirty
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635]'
          }`}
        >
          {isDirty ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>Unsaved changes</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3 w-3" />
              <span>All changes saved</span>
            </>
          )}
        </span>

        {portfolio.slug && isPublished && (
          <Link
            href={`/u/${portfolio.slug}`}
            target="_blank"
            rel="noreferrer"
            className="hidden xl:inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#A3E635] truncate"
          >
            <span>/u/{portfolio.slug}</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && (
          <Link
            href="/admin"
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#334155] transition"
          >
            <Shield className="h-3.5 w-3.5 text-[#A3E635]" />
            <span>Admin</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onSyncClick}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-[#334155] disabled:opacity-60 transition"
        >
          {isSyncing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A3E635]" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#94A3B8]" />
          )}
          <span className="hidden sm:inline">Sync GitHub</span>
        </button>

        <DownloadResumeButton portfolio={portfolio} />

        <button
          type="button"
          onClick={onSave}
          disabled={isSaving || !isDirty}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-[#A3E635]/60 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A3E635]" />
          ) : (
            <Save className="h-3.5 w-3.5 text-[#A3E635]" />
          )}
          <span>Save</span>
        </button>

        <button
          type="button"
          onClick={onTogglePublish}
          disabled={isTogglingPublish}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
            isPublished
              ? 'border border-[#A3E635]/40 bg-[#A3E635]/15 text-[#A3E635] hover:bg-[#A3E635]/25'
              : 'bg-[#A3E635] text-[#0B0D12] hover:bg-[#bef264]'
          }`}
        >
          {isTogglingPublish ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Globe className="h-3.5 w-3.5" />
          )}
          <span>{isPublished ? 'Unpublish' : 'Publish'}</span>
        </button>
      </div>
    </header>
  );
}
