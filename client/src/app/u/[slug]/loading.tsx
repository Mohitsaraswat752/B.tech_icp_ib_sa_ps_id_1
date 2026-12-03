import React from 'react';

export default function PublicPortfolioLoading() {
  return (
    <div
      className="min-h-screen bg-[#0B0D12] text-slate-100 antialiased"
      aria-busy="true"
      aria-label="Loading public portfolio"
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        {/* Top Bento Skeleton Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 sm:p-8 md:col-span-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="h-20 w-20 shrink-0 rounded-2xl bg-white/10" />
              <div className="w-full max-w-md space-y-3">
                <div className="h-5 w-28 rounded-full bg-white/10" />
                <div className="h-8 w-3/4 rounded-lg bg-white/10" />
              </div>
            </div>
            <div className="mt-6 space-y-2.5">
              <div className="h-4 w-full max-w-2xl rounded bg-white/10" />
              <div className="h-4 w-4/5 max-w-xl rounded bg-white/10" />
            </div>
            <div className="mt-6 flex gap-3">
              <div className="h-9 w-32 rounded-xl bg-white/10" />
              <div className="h-9 w-24 rounded-xl bg-white/5" />
            </div>
          </div>

          <div className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-4">
            <div className="h-3.5 w-32 rounded bg-white/10" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="h-20 rounded-xl bg-[#0B0D12]/80" />
              <div className="h-20 rounded-xl bg-[#0B0D12]/80" />
              <div className="col-span-2 h-20 rounded-xl bg-[#0B0D12]/80" />
            </div>
          </div>
        </div>

        {/* Analytics & Highlights Shimmer Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-5">
            <div className="h-4 w-40 rounded bg-white/10" />
            <div className="mt-6 flex items-center gap-6">
              <div className="h-36 w-36 shrink-0 rounded-full border-[14px] border-white/10" />
              <div className="w-full space-y-2.5">
                <div className="h-6 w-full rounded-lg bg-white/5" />
                <div className="h-6 w-5/6 rounded-lg bg-white/5" />
                <div className="h-6 w-4/6 rounded-lg bg-white/5" />
              </div>
            </div>
          </div>

          <div className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-7">
            <div className="h-4 w-36 rounded bg-white/10" />
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="h-24 rounded-xl bg-[#0B0D12]/70" />
              <div className="h-24 rounded-xl bg-[#0B0D12]/70" />
            </div>
          </div>
        </div>

        {/* Projects Grid Shimmer */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-5"
            >
              <div className="h-5 w-40 rounded bg-white/10" />
              <div className="mt-3 space-y-2">
                <div className="h-3.5 w-full rounded bg-white/10" />
                <div className="h-3.5 w-5/6 rounded bg-white/10" />
              </div>
              <div className="mt-5 flex gap-2">
                <div className="h-5 w-14 rounded-md bg-white/5" />
                <div className="h-5 w-16 rounded-md bg-white/5" />
              </div>
              <div className="mt-6 flex gap-3 border-t border-white/10 pt-4">
                <div className="h-8 w-24 rounded-lg bg-white/10" />
                <div className="h-8 w-24 rounded-lg bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
