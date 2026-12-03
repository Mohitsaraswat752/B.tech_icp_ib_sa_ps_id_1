import React from 'react';
import type { PortfolioData, PortfolioTheme } from '@/types/portfolio';
import ProjectLinkTracker from './ProjectLinkTracker';
import {
  extractEditableText,
  formatSyncDate,
  getLanguageEntries,
  getNormalizedSections,
  getPortfolioIdentity,
  getSocialLinks,
  getVisibleProjects,
  resolveAccentColor,
  resolveLightSurfaceAccent,
  sanitizeText,
  sanitizeUrl,
} from './utils';

export interface TemplateProps {
  data: PortfolioData;
  theme?: PortfolioTheme;
}

export default function MinimalTemplate({ data, theme }: TemplateProps) {
  const accent = resolveAccentColor(theme?.accent ?? data.theme?.accent, '#4F46E5');
  const readableAccent = resolveLightSurfaceAccent(accent);
  const identity = getPortfolioIdentity(data);
  const socialLinks = getSocialLinks(identity.socials);
  const projects = getVisibleProjects(data.projects);
  const languages = getLanguageEntries(data.languages, 6);
  const sections = getNormalizedSections(data.sections);
  const syncedLabel = formatSyncDate(data.lastSyncedAt);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111827] antialiased">
      {/* Subtle top editorial accent bar */}
      <div className="h-1 w-full" style={{ backgroundColor: accent }} />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
        {/* Editorial Header */}
        <header className="border-b border-neutral-200 pb-10 sm:pb-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              {identity.avatarUrl ? (
                <img
                  src={identity.avatarUrl}
                  alt={`${identity.displayName} GitHub profile avatar`}
                  className="h-16 w-16 shrink-0 rounded-full border border-neutral-200 object-cover"
                />
              ) : (
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white font-serif text-xl font-semibold"
                  style={{ color: readableAccent }}
                  aria-hidden="true"
                >
                  {identity.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p
                  className="text-xs font-semibold uppercase tracking-[0.2em]"
                  style={{ color: readableAccent }}
                >
                  {identity.username ? `@${identity.username}` : 'Portfolio'}
                </p>
                <p className="mt-1 truncate font-serif text-xl font-medium text-neutral-900">
                  {identity.displayName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-600">
              {identity.location && <span>{identity.location}</span>}
              {typeof identity.publicRepos === 'number' && (
                <span>{identity.publicRepos} repositories</span>
              )}
              {typeof identity.followers === 'number' && (
                <span>{identity.followers} followers</span>
              )}
              {socialLinks.map((link) => (
                <a
                  key={link.key}
                  href={link.href}
                  target={link.isExternal ? '_blank' : undefined}
                  rel={link.isExternal ? 'noopener noreferrer' : undefined}
                  aria-label={`${link.label} for ${identity.displayName}`}
                  className="rounded-sm font-medium text-neutral-800 underline decoration-neutral-400 underline-offset-4 transition hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                  style={link.key === 'website' ? { textDecorationColor: readableAccent } : undefined}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <h1 className="mt-8 font-serif text-3xl font-semibold leading-tight tracking-tight text-neutral-950 sm:text-5xl">
            {identity.headline}
          </h1>

          {identity.bio && (
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              {identity.bio}
            </p>
          )}
        </header>

        {/* Selected Projects */}
        <main className="space-y-14 py-10 sm:py-14">
          <section aria-labelledby="minimal-projects-heading">
            <div className="mb-6 flex items-baseline justify-between border-b border-neutral-200 pb-3">
              <h2
                id="minimal-projects-heading"
                className="font-serif text-2xl font-medium text-neutral-900"
              >
                Selected Works
              </h2>
              <span className="text-xs uppercase tracking-widest text-neutral-600">
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>

            {projects.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
                No public projects selected for display.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {projects.map((project, idx) => {
                  const title = sanitizeText(project.title) || `Project ${idx + 1}`;
                  const description = extractEditableText(
                    project.description,
                    'Open-source repository.'
                  );
                  const tags = Array.isArray(project.tags)
                    ? project.tags.map((tag) => sanitizeText(tag)).filter(Boolean).slice(0, 5)
                    : [];
                  const repoUrl = sanitizeUrl(project.repoUrl);
                  const liveUrl = sanitizeUrl(project.liveUrl);

                  return (
                    <article
                      key={project.repoId ?? `${title}-${idx}`}
                      className="flex flex-col justify-between rounded-xl border border-neutral-200/90 bg-white p-6 transition hover:border-neutral-300 hover:shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-serif text-xl font-medium text-neutral-900">
                            {title}
                          </h3>
                          <span
                            className="mt-1 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: accent }}
                            aria-hidden="true"
                          />
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                          {description}
                        </p>

                        {tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-neutral-200 bg-[#FAFAFA] px-2.5 py-0.5 text-xs text-neutral-600"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {(repoUrl || liveUrl) && (
                        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-neutral-100 pt-4 text-xs font-medium">
                          {repoUrl && (
                            <ProjectLinkTracker
                              slug={data.slug}
                              projectId={project.repoId ?? title}
                              href={repoUrl}
                              ariaLabel={`Source code for ${title}`}
                              className="rounded-sm text-neutral-800 underline decoration-neutral-400 underline-offset-4 transition hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                            >
                              Source Code &rarr;
                            </ProjectLinkTracker>
                          )}
                          {liveUrl && (
                            <ProjectLinkTracker
                              slug={data.slug}
                              projectId={project.repoId ?? title}
                              href={liveUrl}
                              ariaLabel={`Live demo for ${title}`}
                              className="rounded-sm underline underline-offset-4 transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                              style={{ color: readableAccent }}
                            >
                              Live Demo &rarr;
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

          {/* Languages Overview */}
          {languages.length > 0 && (
            <section aria-labelledby="minimal-languages-heading">
              <div className="mb-6 border-b border-neutral-200 pb-3">
                <h2
                  id="minimal-languages-heading"
                  className="font-serif text-2xl font-medium text-neutral-900"
                >
                  Languages &amp; Craft
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-6 sm:grid-cols-2">
                {languages.map((lang) => (
                  <div key={lang.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-neutral-700">
                      <span>{lang.name}</span>
                      <span className="tabular-nums text-neutral-600">{lang.percentage}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full"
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

          {/* Dynamic Sections */}
          {sections.map((section) => (
            <section key={section.id}>
              <div className="mb-5 border-b border-neutral-200 pb-3">
                <h2 className="font-serif text-2xl font-medium capitalize text-neutral-900">
                  {section.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {section.items.map((item, idx) => (
                  <div
                    key={`${section.id}-${idx}`}
                    className="rounded-xl border border-neutral-200 bg-white p-5"
                  >
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm font-medium underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                        style={{ color: readableAccent }}
                      >
                        {item.label}
                      </a>
                    ) : (
                      <p className="font-medium text-neutral-900">{item.label}</p>
                    )}
                    {item.detail && (
                      <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                        {item.detail}
                      </p>
                    )}
                    {item.tags && item.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </main>

        {/* Required Footer */}
        <footer className="flex flex-col items-start justify-between gap-2 border-t border-neutral-200 pt-8 text-xs text-neutral-600 sm:flex-row sm:items-center">
          <p>Generated from public GitHub data.</p>
          {syncedLabel && <p>Last synced {syncedLabel}</p>}
        </footer>
      </div>
    </div>
  );
}
