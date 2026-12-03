import React from 'react';
import ContributionHeatmap from '@/components/charts/ContributionHeatmap';
import type { PortfolioData, PortfolioTheme } from '@/types/portfolio';
import ProjectLinkTracker from './ProjectLinkTracker';
import {
  extractEditableText,
  formatLanguageVolume,
  formatSyncDate,
  getLanguageEntries,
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

export default function TerminalTemplate({ data, theme }: TemplateProps) {
  const accent = resolveAccentColor(theme?.accent ?? data.theme?.accent, '#A3E635');
  const identity = getPortfolioIdentity(data);
  const socialLinks = getSocialLinks(identity.socials);
  const projects = getVisibleProjects(data.projects);
  const languages = getLanguageEntries(data.languages, 6);
  const isByteScale = languages.some((item) => item.count >= 1024);
  const sections = getNormalizedSections(data.sections);
  const syncedLabel = formatSyncDate(data.lastSyncedAt);

  const shellUser = identity.username || 'developer';

  return (
    <div className="min-h-screen bg-[#07090D] font-mono text-slate-200 antialiased">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Terminal Window Frame */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1117] shadow-2xl">
          {/* Window Chrome */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#121821] px-4 py-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" aria-hidden="true" />
              <span className="h-3 w-3 rounded-full bg-amber-400/80" aria-hidden="true" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" aria-hidden="true" />
              <span className="ml-2 truncate text-slate-300">
                {shellUser}@github:~/portfolio
              </span>
            </div>
            <span
              className="rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ borderColor: `${accent}66`, color: accent }}
            >
              [ONLINE]
            </span>
          </div>

          <div className="space-y-10 p-5 sm:p-8">
            {/* $ whoami Hero */}
            <section aria-labelledby="terminal-whoami">
              <p className="text-xs sm:text-sm" style={{ color: accent }}>
                $ whoami --verbose
              </p>

              <div className="mt-4 flex flex-col gap-5 border-l-2 border-slate-800 pl-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {identity.avatarUrl && (
                      <img
                        src={identity.avatarUrl}
                        alt={`${identity.displayName} developer avatar`}
                        className="h-14 w-14 shrink-0 rounded-lg border object-cover"
                        style={{ borderColor: accent }}
                      />
                    )}
                    <div className="min-w-0">
                      <h1
                        id="terminal-whoami"
                        className="text-xl font-bold text-white sm:text-3xl"
                      >
                        {identity.headline}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        user={identity.displayName}
                        {identity.username ? ` · handle=@${identity.username}` : ''}
                      </p>
                    </div>
                  </div>

                  {identity.bio && (
                    <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">
                      {identity.bio}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    {identity.location && (
                      <span className="rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-slate-300">
                        [--loc=&quot;{identity.location}&quot;]
                      </span>
                    )}
                    {typeof identity.publicRepos === 'number' && (
                      <span className="rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-slate-300">
                        [--repos={identity.publicRepos}]
                      </span>
                    )}
                    {typeof identity.followers === 'number' && (
                      <span className="rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-slate-300">
                        [--followers={identity.followers}]
                      </span>
                    )}
                    {socialLinks.map((link) => {
                      const highlighted = link.key === 'github' || link.key === 'website';
                      return (
                        <a
                          key={link.key}
                          href={link.href}
                          target={link.isExternal ? '_blank' : undefined}
                          rel={link.isExternal ? 'noopener noreferrer' : undefined}
                          aria-label={`${link.label} for ${identity.displayName}`}
                          className={
                            highlighted
                              ? 'rounded border px-2.5 py-1 transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
                              : 'rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-slate-200 transition hover:border-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
                          }
                          style={highlighted ? { borderColor: `${accent}88`, color: accent } : undefined}
                        >
                          {link.cliLabel}
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* $ ls -la ./projects */}
            <section aria-labelledby="terminal-projects">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="terminal-projects"
                  className="text-xs sm:text-sm"
                  style={{ color: accent }}
                >
                  $ ls -la ./projects
                </h2>
                <span className="text-xs text-slate-300">
                  total {projects.length}
                </span>
              </div>

              {projects.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-800 p-6 text-xs text-slate-400">
                  (empty directory) No public projects available.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {projects.map((project, idx) => {
                    const title = sanitizeText(project.title) || `project-${idx + 1}`;
                    const description = extractEditableText(
                      project.description,
                      'No description provided.'
                    );
                    const tags = Array.isArray(project.tags)
                      ? project.tags.map((tag) => sanitizeText(tag)).filter(Boolean).slice(0, 5)
                      : [];
                    const repoUrl = sanitizeUrl(project.repoUrl);
                    const liveUrl = sanitizeUrl(project.liveUrl);

                    return (
                      <article
                        key={project.repoId ?? `${title}-${idx}`}
                        className="rounded-xl border border-slate-800 bg-[#0A0E14] p-4 transition hover:border-slate-700"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span style={{ color: accent }} aria-hidden="true">
                                &gt;
                              </span>
                              <h3 className="text-sm font-bold text-white sm:text-base">
                                {title}
                              </h3>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                                [PUBLIC]
                              </span>
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                              {description}
                            </p>

                            {tags.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {(repoUrl || liveUrl) && (
                            <div className="flex shrink-0 flex-wrap gap-2 text-xs">
                              {repoUrl && (
                                <ProjectLinkTracker
                                  slug={data.slug}
                                  projectId={project.repoId ?? title}
                                  href={repoUrl}
                                  ariaLabel={`Source repository for ${title}`}
                                  className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200 transition hover:border-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                  [SRC]
                                </ProjectLinkTracker>
                              )}
                              {liveUrl && (
                                <ProjectLinkTracker
                                  slug={data.slug}
                                  projectId={project.repoId ?? title}
                                  href={liveUrl}
                                  ariaLabel={`Live demo for ${title}`}
                                  className="rounded border px-2.5 py-1 font-semibold transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                  style={{ borderColor: accent, color: accent }}
                                >
                                  [LIVE]
                                </ProjectLinkTracker>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* $ cloc --summary */}
            {languages.length > 0 && (
              <section aria-labelledby="terminal-languages">
                <h2
                  id="terminal-languages"
                  className="text-xs sm:text-sm"
                  style={{ color: accent }}
                >
                  $ cloc --summary --top={languages.length}
                </h2>

                <div className="mt-4 space-y-2.5 rounded-xl border border-slate-800 bg-[#0A0E14] p-4">
                  {languages.map((lang) => (
                    <div key={lang.name} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-200">{lang.name}</span>
                        <span className="tabular-nums text-slate-400">
                          {formatLanguageVolume(lang.count, isByteScale)} ({lang.percentage}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded bg-slate-900">
                        <div
                          className="h-full rounded"
                          style={{
                            width: `${Math.max(4, lang.percentage)}%`,
                            backgroundColor: accent,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* $ gh contributions --weeks=52 */}
            <section aria-labelledby="terminal-contributions">
              <h2
                id="terminal-contributions"
                className="text-xs sm:text-sm"
                style={{ color: accent }}
              >
                $ gh contributions --weeks=52
              </h2>
              <div className="mt-4 rounded-xl border border-slate-800 bg-[#0A0E14] p-4">
                <ContributionHeatmap
                  contributions={data.contributions}
                  accent={accent}
                  variant="terminal"
                />
              </div>
            </section>

            {/* Dynamic Command Sections */}
            {sections.map((section) => (
              <section key={section.id}>
                <h2 className="text-xs sm:text-sm" style={{ color: accent }}>
                  $ cat ./{section.title.toLowerCase().replace(/\s+/g, '_')}.txt
                </h2>
                <div className="mt-3 space-y-2 border-l-2 border-slate-800 pl-4">
                  {section.items.map((item, idx) => (
                    <div
                      key={`${section.id}-${idx}`}
                      className="rounded-lg border border-slate-800/80 bg-[#0A0E14] p-3 text-xs sm:text-sm"
                    >
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          style={{ color: accent }}
                        >
                          {item.label}
                        </a>
                      ) : (
                        <p className="font-semibold text-white">{item.label}</p>
                      )}
                      {item.detail && (
                        <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
                      )}
                      {item.tags && item.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300"
                            >
                              [{tag}]
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {/* Required Footer */}
            <footer className="flex flex-col items-start justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
              <p>
                <span style={{ color: accent }}>$</span> echo &quot;Generated from public GitHub data.&quot;
              </p>
              <p>Generated from public GitHub data.{syncedLabel ? ` · ${syncedLabel}` : ''}</p>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
