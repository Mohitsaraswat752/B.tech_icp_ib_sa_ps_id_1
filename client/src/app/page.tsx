'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TemplateRenderer } from '@/components/templates/TemplateRenderer';
import type { PortfolioData, TemplateId } from '@/types/portfolio';

const SAMPLE_PORTFOLIO_BASE: Omit<PortfolioData, 'templateId' | 'theme'> = {
  username: 'alexchen-dev',
  slug: 'alexchen-dev',
  status: 'PUBLISHED',
  profile: {
    username: 'alexchen-dev',
    name: 'Alex Chen',
    bio: 'Systems engineer building fast developer tooling, distributed caches, and TypeScript CLIs.',
    location: 'San Francisco, CA',
    blog: 'https://github.com/octocat',
    followers: 1280,
    publicRepos: 42,
  },
  headline: {
    value: 'Systems Engineer & Open-Source Toolmaker',
    isEdited: false,
  },
  bio: {
    value:
      'Turning public repositories into readable case studies. Focused on developer experience, low-latency runtimes, and clean architecture.',
    isEdited: false,
  },
  languages: {
    TypeScript: 18,
    Go: 11,
    Rust: 6,
    Python: 4,
    Shell: 3,
  },
  projects: [
    {
      repoId: 101,
      title: 'edge-kv',
      description: {
        value: 'Zero-dependency distributed key-value cache with Raft consensus and HTTP/3 transport.',
        isEdited: false,
      },
      tags: ['Go', 'Distributed Systems', 'CLI'],
      repoUrl: 'https://github.com/octocat',
      liveUrl: 'https://example.com',
      visible: true,
      order: 0,
    },
    {
      repoId: 102,
      title: 'ts-ast-lint',
      description: {
        value: 'High-speed AST static analyzer catching async boundary bugs in large monorepos.',
        isEdited: false,
      },
      tags: ['TypeScript', 'Compiler', 'AST'],
      repoUrl: 'https://github.com/octocat',
      visible: true,
      order: 1,
    },
    {
      repoId: 103,
      title: 'term-trace',
      description: {
        value: 'Interactive terminal flamegraph viewer for OpenTelemetry spans over stdin.',
        isEdited: false,
      },
      tags: ['Rust', 'OpenTelemetry', 'TUI'],
      repoUrl: 'https://github.com/octocat',
      liveUrl: 'https://example.com',
      visible: true,
      order: 2,
    },
  ],
  sections: [
    {
      type: 'highlights',
      title: 'Focus Areas',
      items: [
        {
          title: 'Developer Tooling',
          description: 'CLIs, language servers, and build pipeline diagnostics.',
        },
        {
          title: 'Cloud Infrastructure',
          description: 'Observability, edge caching, and reproducible deployments.',
        },
      ],
    },
  ],
  lastSyncedAt: '2026-12-01T00:00:00.000Z',
};

const TEMPLATE_CARDS: Array<{
  id: TemplateId;
  name: string;
  tagline: string;
  accent: string;
  badge: string;
}> = [
  {
    id: 'minimal',
    name: 'Minimal Editorial',
    tagline: 'Light #FAFAFA canvas, serif headings, and generous editorial whitespace.',
    accent: '#4F46E5',
    badge: 'Light · Editorial',
  },
  {
    id: 'bento',
    name: 'Bento Grid',
    tagline: 'Dark #0B0D12 grid with #151922 cards and Recharts language breakdown.',
    accent: '#4F46E5',
    badge: 'Dark · Visual Analytics',
  },
  {
    id: 'terminal',
    name: 'Developer Terminal',
    tagline: 'Monospace CLI layout with $ whoami hero, command sections, and status badges.',
    accent: '#A3E635',
    badge: 'Dark · Monospace CLI',
  },
];

const QUICK_EXAMPLES = [
  { username: 'torvalds', role: 'Linux & Git Creator' },
  { username: 'gaearon', role: 'React Core' },
  { username: 'sindresorhus', role: 'Open Source Maintainer' },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Connect a GitHub Handle',
    description:
      'Enter any public username. Our ETag-cached gateway reads public profile stats, repositories, and top READMEs without burning quota.',
  },
  {
    step: '02',
    title: 'Score & Generate Copy',
    description:
      'Repositories are ranked deterministically by stars, recency, and README depth, then turned into concise developer bios and tags.',
  },
  {
    step: '03',
    title: 'Customize, Export & Publish',
    description:
      'Switch between Minimal, Bento, and Terminal, pick your accent color, download static HTML or ATS PDF, and publish to /u/your-slug.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Do I need to sign up just to preview a GitHub portfolio?',
    answer:
      'No. Enter any public GitHub username above to generate a live preview across all 3 templates and 4 accent colors before creating an account.',
  },
  {
    question: 'Will re-syncing GitHub overwrite my manual edits?',
    answer:
      'No. Every edited headline, bio, or project description is flagged with isEdited: true so subsequent GitHub syncs preserve your custom copy.',
  },
  {
    question: 'Can I switch templates or export my portfolio after publishing?',
    answer:
      'Yes. You can switch between Minimal, Bento, and Terminal anytime in the studio editor, and visitors or creators can export a self-contained static index.html or ATS resume PDF.',
  },
  {
    question: 'How fast are repeat generations and public SSR pages?',
    answer:
      'GitHub snapshots are cached in MongoDB with a 24-hour TTL and conditional ETags, while public /u/[slug] routes render server-side with dynamic Open Graph cards.',
  },
];

function parseGitHubUsername(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const withoutAt = trimmed.replace(/^@+/, '');
  const urlMatch = withoutAt.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9-]+)(?:\/.*)?$/i);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  return withoutAt;
}

export default function LandingPage() {
  const router = useRouter();
  const [usernameInput, setUsernameInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>('bento');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = parseGitHubUsername(usernameInput);

    if (!parsed || !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(parsed)) {
      setError('Enter a valid GitHub username (letters, numbers, or single hyphens).');
      return;
    }

    setError(null);
    router.push(
      `/preview/${encodeURIComponent(parsed.toLowerCase())}?template=${encodeURIComponent(activeTemplate)}`
    );
  }

  const activeCard =
    TEMPLATE_CARDS.find((card) => card.id === activeTemplate) ?? TEMPLATE_CARDS[1];

  const previewData: PortfolioData = {
    ...SAMPLE_PORTFOLIO_BASE,
    templateId: activeTemplate,
    theme: {
      accent: activeCard.accent,
      mode: activeTemplate === 'minimal' ? 'light' : 'dark',
    },
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100 antialiased selection:bg-[#4F46E5] selection:text-white">
      {/* Subtle Background Glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[480px] opacity-30"
        style={{
          background:
            'radial-gradient(60% 60% at 50% 0%, rgba(79, 70, 229, 0.35) 0%, rgba(163, 230, 53, 0.08) 55%, rgba(11, 13, 18, 0) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top Navigation */}
      <header className="relative z-10 border-b border-white/10 bg-[#0B0D12]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] font-mono text-sm font-bold text-white">
              &lt;/&gt;
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              GitFolio
            </span>
            <span className="hidden rounded-full border border-[#A3E635]/40 bg-[#A3E635]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#A3E635] sm:inline-block">
              PUBLIC BETA
            </span>
          </Link>

          <nav className="flex items-center gap-3 text-xs font-medium sm:gap-5 sm:text-sm">
            <a href="#how-it-works" className="hidden text-slate-300 transition hover:text-white sm:inline">
              How it works
            </a>
            <a href="#templates" className="text-slate-300 transition hover:text-white">
              Templates
            </a>
            <a href="#faq" className="hidden text-slate-300 transition hover:text-white sm:inline">
              FAQ
            </a>
            <Link href="/login" className="text-slate-300 transition hover:text-white">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA] sm:text-sm"
            >
              Claim URL
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A3E635]/30 bg-[#A3E635]/10 px-3.5 py-1 text-xs font-medium text-[#A3E635]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A3E635]" aria-hidden="true" />
              Instant GitHub-to-Portfolio Engine
            </div>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Turn your GitHub repos into a{' '}
              <span className="text-[#A3E635]">published portfolio</span> in seconds.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
              Enter any public GitHub username to score top repositories, extract language analytics,
              and preview three developer-first templates before claiming your custom URL.
            </p>

            {/* GitHub Username Form */}
            <form
              onSubmit={handleGenerate}
              className="mx-auto mt-8 max-w-xl rounded-2xl border border-white/15 bg-[#151922] p-2 shadow-2xl shadow-indigo-950/30"
              noValidate
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-[#0B0D12] px-3.5 py-3">
                  <span className="shrink-0 font-mono text-xs text-slate-500 sm:text-sm">
                    github.com/
                  </span>
                  <input
                    type="text"
                    name="username"
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="octocat"
                    aria-label="GitHub username"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full min-w-0 bg-transparent font-mono text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4338CA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635]"
                >
                  Generate Preview &rarr;
                </button>
              </div>
            </form>

            {error && (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-400">
                {error}
              </p>
            )}

            {/* Quick-try usernames */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <span>Quick-launch demo:</span>
              {QUICK_EXAMPLES.map((sample) => (
                <button
                  key={sample.username}
                  type="button"
                  onClick={() =>
                    router.push(
                      `/preview/${sample.username}?template=${encodeURIComponent(activeTemplate)}`
                    )
                  }
                  className="cursor-pointer rounded-lg border border-white/10 bg-[#151922] px-2.5 py-1 font-mono text-xs text-slate-200 transition hover:border-[#A3E635]/60 hover:text-[#A3E635]"
                >
                  @{sample.username}
                </button>
              ))}
            </div>
          </div>

          {/* Feature Pills */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#151922]/80 p-5">
              <p className="font-mono text-xs font-semibold text-[#A3E635]">01 / SCORE &amp; CURATE</p>
              <h2 className="mt-2 text-base font-semibold text-white">Smart Repo Ranking</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Automatically highlights your strongest repositories, README summaries, and tech tags.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#151922]/80 p-5">
              <p className="font-mono text-xs font-semibold text-[#A3E635]">02 / VISUALIZE</p>
              <h2 className="mt-2 text-base font-semibold text-white">Language Analytics</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Interactive Recharts breakdowns plus custom theme accents without writing CSS.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#151922]/80 p-5">
              <p className="font-mono text-xs font-semibold text-[#A3E635]">03 / PUBLISH SSR</p>
              <h2 className="mt-2 text-base font-semibold text-white">SEO-Ready Public URL</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Claim `/u/your-slug` with Open Graph metadata and instant GitHub re-syncs.
              </p>
            </div>
          </div>
        </section>

        {/* Template Gallery */}
        <section
          id="templates"
          className="border-t border-white/10 bg-[#0D1017] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#A3E635]">
                  Template Gallery
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Three distinct templates. Switch anytime.
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
                Click any template below to inspect its live responsive layout before generating your own.
              </p>
            </div>

            {/* Template Selector Cards */}
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {TEMPLATE_CARDS.map((card) => {
                const isSelected = activeTemplate === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveTemplate(card.id)}
                    className={`cursor-pointer rounded-2xl border p-5 text-left transition ${
                      isSelected
                        ? 'border-[#A3E635] bg-[#151922] shadow-lg shadow-lime-950/20'
                        : 'border-white/10 bg-[#151922]/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#A3E635]">
                        {card.badge}
                      </span>
                      {isSelected && (
                        <span className="rounded-full bg-[#4F46E5] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Active Preview
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-white">{card.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {card.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Interactive Template Preview Frame */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-white/15 bg-[#0B0D12] shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#151922] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="ml-2 font-mono text-xs text-slate-300">
                    preview://u/alexchen-dev?template={activeTemplate}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#A3E635]">
                  Live Interactive Component
                </span>
              </div>

              <div className="max-h-[680px] overflow-y-auto">
                <TemplateRenderer data={previewData} />
              </div>
            </div>

            {/* Sample Demo Quick-Launch Bar */}
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#151922] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-white">
                  Launch a live {activeCard.name} preview
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Test real GitHub snapshots in one click with the active template.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_EXAMPLES.map((sample) => (
                  <Link
                    key={sample.username}
                    href={`/preview/${sample.username}?template=${encodeURIComponent(activeTemplate)}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0D12] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-[#A3E635]/60 hover:text-[#A3E635]"
                  >
                    <span className="font-mono">@{sample.username}</span>
                    <span className="text-slate-500">· {sample.role}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (3 Steps) */}
        <section
          id="how-it-works"
          className="border-t border-white/10 bg-[#0B0D12] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#A3E635]">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                From raw repositories to a live URL in 3 steps.
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/10 bg-[#151922] p-6"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5]/20 font-mono text-xs font-bold text-[#A3E635]">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <section
          id="faq"
          className="border-t border-white/10 bg-[#0D1017] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#A3E635]">
                FAQ
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div
                    key={item.question}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#151922]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white transition hover:bg-white/[0.02] sm:text-base"
                    >
                      <span>{item.question}</span>
                      <span
                        className="shrink-0 font-mono text-lg text-[#A3E635]"
                        aria-hidden="true"
                      >
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-slate-300"
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#0B0D12] py-8 text-xs text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>GitFolio AI — Built for developers from public GitHub data.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-white">
              Log in
            </Link>
            <Link href="/signup" className="text-[#A3E635] hover:underline">
              Claim Portfolio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
