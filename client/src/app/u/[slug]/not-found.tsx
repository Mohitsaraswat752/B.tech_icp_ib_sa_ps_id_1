import React from 'react';
import Link from 'next/link';

export default function PublicPortfolioNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0D12] px-4 py-16 text-slate-100 antialiased">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151922] p-8 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
            <span className="ml-2">status: 404</span>
          </div>
          <span className="rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#A3E635]">
            HTTP 404
          </span>
        </div>

        <p className="mt-6 font-mono text-xs text-[#A3E635]">
          $ GET /api/v1/public/portfolios/:slug &rarr; 404 NOT_FOUND
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Portfolio Not Found or Unpublished
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          This developer portfolio does not exist, has not been published yet, or was taken down.
          Double-check the URL slug or generate a new portfolio from any public GitHub profile.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338CA]"
          >
            &larr; Back to Home
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]"
          >
            Create Your Portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
