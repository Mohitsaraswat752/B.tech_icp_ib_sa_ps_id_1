import React from 'react';
import LanguageDonut from '@/components/charts/LanguageDonut';
import ContributionHeatmap from '@/components/charts/ContributionHeatmap';
import type { PortfolioData, PortfolioTheme } from '@/types/portfolio';
import ProjectLinkTracker from './ProjectLinkTracker';
import {
  extractEditableText,
  formatSyncDate,
  getContrastTextColor,
  getNormalizedSections,
  getPortfolioIdentity,
  getSocialLinks,
  getVisibleProjects,
  resolveAccentColor,
  sanitizeText,
  sanitizeUrl,
} from './utils';

export interface TemplateProps {
  data: PortfolioData;
  theme?: PortfolioTheme;
}

export default function BentoTemplate({ data, theme }: TemplateProps) {
  const accent = resolveAccentColor(theme?.accent ?? data.theme?.accent, '#4F46E5');
  const accentTextColor = getContrastTextColor(accent);
  const identity = getPortfolioIdentity(data);
  const socialLinks = getSocialLinks(identity.socials);
  const projects = getVisibleProjects(data.projects);
  const sections = getNormalizedSections(data.sections);
  const syncedLabel = formatSyncDate(data.lastSyncedAt);

  const secondaryLinks = socialLinks.filter((link) => link.key !== 'github');

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100 antialiased">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Bento Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Hero Profile Card */}
          <section className="rounded-2xl border border-white/10 bg-[#151922] p-6 sm:p-8 md:col-span-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {identity.avatarUrl ? (
                <img
                  src={identity.avatarUrl}
                  alt={`${identity.displayName} GitHub profile avatar`}
                  className="h-20 w-20 shrink-0 rounded-2xl border-2 object-cover"
                  style={{ borderColor: accent }}
                />
              ) : (
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold"
                  style={{ backgroundColor: accent, color: accentTextColor }}
                  aria-hidden="true"
                >
                  {identity.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {identity.username && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{ backgroundColor: accent, color: accentTextColor }}
                    >
                      @{identity.username}
                    </span>
                  )}
                  {identity.location && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-slate-300">
                      {identity.location}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  {identity.headline}
                </h1>
              </div>
            </div>

            {identity.bio && (
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {identity.bio}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {identity.githubUrl && (
                <a
                  href={identity.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`GitHub profile for ${identity.displayName}`}
                  className="inline-flex items-center rounded-xl px-4 py-2 text-xs font-semibold transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ backgroundColor: accent, color: accentTextColor }}
                >
                  GitHub Profile &rarr;
                </a>
              )}
              {secondaryLinks.map((link) => (
                <a
                  key={link.key}
                  href={link.href}
                  target={link.isExternal ? '_blank' : undefined}
                  rel={link.isExternal ? 'noopener noreferrer' : undefined}
                  aria-label={`${link.label} for ${identity.displayName}`}
                  className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </section>

          {/* Metrics Bento Card */}
          <aside className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Snapshot Metrics
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/5 bg-[#0B0D12]/70 p-3.5">
                  <p className="text-xs text-slate-400">Repositories</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {identity.publicRepos ?? projects.length}
                  </p>
                </div>
                <div className="rounded-xl border border-white/5 bg-[#0B0D12]/70 p-3.5">
                  <p className="text-xs text-slate-400">Followers</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {identity.followers ?? 0}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-white/5 bg-[#0B0D12]/70 p-3.5">
                  <p className="text-xs text-slate-400">Featured Projects</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-white">
                    {projects.length} curated builds
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>Status</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true"
                />
                {syncedLabel ? `Synced ${syncedLabel}` : 'Live GitHub Data'}
              </span>
            </div>
          </aside>

          {/* Language Donut Card */}
          <section
            className={`rounded-2xl border border-white/10 bg-[#151922] p-6 ${
              sections.length > 0 ? 'md:col-span-5' : 'md:col-span-12'
            }`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Language Distribution
              </h2>
              <span
                className="rounded-md px-2 py-0.5 text-[11px] font-medium text-white"
                style={{ backgroundColor: `${accent}33`, color: '#E2E8F0' }}
              >
                Recharts
              </span>
            </div>
            <LanguageDonut languages={data.languages} accent={accent} variant="dark" />
          </section>

          {/* Optional Sections Bento Card */}
          {sections.length > 0 && (
            <section className="rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-7">
              <div className="space-y-5">
                {sections.map((section) => (
                  <div key={section.id}>
                    <h2 className="text-sm font-semibold uppercase tracking-wider capitalize text-slate-300">
                      {section.title}
                    </h2>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {section.items.map((item, idx) => (
                        <div
                          key={`${section.id}-${idx}`}
                          className="rounded-xl border border-white/5 bg-[#0B0D12]/60 p-3.5"
                        >
                          {item.url ? (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-sm text-sm font-medium text-white underline decoration-white/30 underline-offset-4 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                              {item.label}
                            </a>
                          ) : (
                            <p className="text-sm font-medium text-white">{item.label}</p>
                          )}
                          {item.detail && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                              {item.detail}
                            </p>
                          )}
                          {item.tags && item.tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {item.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-slate-300"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Contribution Heatmap Card */}
          <section className="rounded-2xl border border-white/10 bg-[#151922] p-6 md:col-span-12">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Contribution Activity
              </h2>
              <span className="text-xs text-slate-400">52-Week Grid</span>
            </div>
            <ContributionHeatmap
              contributions={data.contributions}
              accent={accent}
              variant="bento"
            />
          </section>

          {/* Projects Section */}
          <section className="md:col-span-12">
            <div className="mb-4 flex items-center justify-between px-1">
              <h2 className="text-lg font-semibold text-white">Featured Projects</h2>
              <span className="text-xs text-slate-400">
                {projects.length} {projects.length === 1 ? 'repository' : 'repositories'}
              </span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-[#151922] p-8 text-center text-sm text-slate-400">
                No visible repositories to display yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project, idx) => {
                  const title = sanitizeText(project.title) || `Project ${idx + 1}`;
                  const description = extractEditableText(
                    project.description,
                    'Public GitHub repository.'
                  );
                  const tags = Array.isArray(project.tags)
                    ? project.tags.map((tag) => sanitizeText(tag)).filter(Boolean).slice(0, 5)
                    : [];
                  const repoUrl = sanitizeUrl(project.repoUrl);
                  const liveUrl = sanitizeUrl(project.liveUrl);

                  return (
                    <article
                      key={project.repoId ?? `${title}-${idx}`}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151922] p-5 transition hover:border-white/25"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-semibold text-white">{title}</h3>
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: accent }}
                            aria-hidden="true"
                          />
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                          {description}
                        </p>

                        {tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-lg border border-white/10 bg-[#0B0D12] px-2.5 py-0.5 text-[11px] font-medium text-slate-300"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {(repoUrl || liveUrl) && (
                        <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4 text-xs font-medium">
                          {repoUrl && (
                            <ProjectLinkTracker
                              slug={data.slug}
                              projectId={project.repoId ?? title}
                              href={repoUrl}
                              ariaLabel={`Repository for ${title}`}
                              className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-200 transition hover:bg-white/[0.09] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                              Repository
                            </ProjectLinkTracker>
                          )}
                          {liveUrl && (
                            <ProjectLinkTracker
                              slug={data.slug}
                              projectId={project.repoId ?? title}
                              href={liveUrl}
                              ariaLabel={`Live demo for ${title}`}
                              className="rounded-lg px-3 py-1.5 font-semibold transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                              style={{ backgroundColor: accent, color: accentTextColor }}
                            >
                              Live Demo
                            </ProjectLinkTracker>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Required Footer */}
        <footer className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>Generated from public GitHub data.</p>
          {identity.username && <p>github.com/{identity.username}</p>}
        </footer>
      </div>
    </div>
  );
}
