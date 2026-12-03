'use client';

import React, { useState } from 'react';
import {
  Document,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from '@react-pdf/renderer';
import type { PortfolioData } from '@/types/portfolio';
import {
  extractEditableText,
  getLanguageEntries,
  getNormalizedSections,
  getPortfolioIdentity,
  getVisibleProjects,
  sanitizeText,
  sanitizeUrl,
} from '@/components/templates/utils';

const FEATURED_PROJECTS_LIMIT = 6;
const MAX_SKILLS_COUNT = 16;

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 34,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    lineHeight: 1.38,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: '#D1D5DB',
    paddingBottom: 8,
    marginBottom: 10,
  },
  name: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 18,
    lineHeight: 1.2,
    color: '#0F172A',
    marginBottom: 2,
  },
  headline: {
    fontSize: 10.5,
    color: '#374151',
    marginBottom: 5,
  },
  contactLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    fontSize: 8.5,
    color: '#4B5563',
  },
  link: {
    color: '#1D4ED8',
    textDecoration: 'underline',
  },
  separator: {
    color: '#9CA3AF',
    marginHorizontal: 5,
  },
  section: {
    marginBottom: 9,
  },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    color: '#0F172A',
    borderBottomWidth: 0.75,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 2,
    marginBottom: 5,
  },
  bodyText: {
    fontSize: 9.5,
    color: '#1F2937',
  },
  skillLine: {
    fontSize: 9.2,
    color: '#1F2937',
    marginBottom: 2,
  },
  skillLabel: {
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
  },
  projectItem: {
    marginBottom: 7,
  },
  projectHeaderLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    marginBottom: 1.5,
  },
  projectTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: '#0F172A',
    marginRight: 6,
  },
  projectLinks: {
    flexDirection: 'row',
    fontSize: 8.5,
  },
  projectDescription: {
    fontSize: 9.2,
    color: '#1F2937',
    marginBottom: 1.5,
  },
  projectTech: {
    fontSize: 8.5,
    color: '#4B5563',
  },
  highlightItem: {
    marginBottom: 3,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: '#E5E7EB',
    fontSize: 7.5,
    color: '#6B7280',
  },
});

function collectSkills(portfolio: PortfolioData) {
  const languageNames = getLanguageEntries(portfolio.languages, 10).map(
    (entry) => entry.name
  );

  const tagSet = new Set<string>();
  const projects = getVisibleProjects(portfolio.projects);
  for (const project of projects) {
    if (Array.isArray(project.tags)) {
      for (const rawTag of project.tags) {
        const clean = sanitizeText(rawTag);
        if (clean) {
          tagSet.add(clean);
        }
      }
    }
  }

  const normalizedSections = getNormalizedSections(portfolio.sections);
  const sectionSkills: string[] = [];
  const otherSections = [];

  for (const section of normalizedSections) {
    if (/skill|stack|tech|tool/i.test(section.title)) {
      for (const item of section.items) {
        if (item.tags && item.tags.length > 0) {
          sectionSkills.push(...item.tags);
        } else if (item.label) {
          sectionSkills.push(item.label);
        }
      }
    } else {
      otherSections.push(section);
    }
  }

  const combinedTools = Array.from(
    new Set([...sectionSkills, ...Array.from(tagSet)])
  )
    .filter((item) => !languageNames.includes(item))
    .slice(0, MAX_SKILLS_COUNT);

  return {
    languages: languageNames,
    technologies: combinedTools,
    otherSections: otherSections.slice(0, 2),
  };
}

export interface ResumePDFProps {
  portfolio: PortfolioData;
}

/**
 * 1-page, single-column, ATS-friendly PDF resume component built with @react-pdf/renderer.
 * Contains zero tables or images in body text and uses clickable <Link> URLs.
 */
export function ResumePDF({ portfolio }: ResumePDFProps) {
  const identity = getPortfolioIdentity(portfolio);
  const featuredProjects = getVisibleProjects(portfolio.projects).slice(
    0,
    FEATURED_PROJECTS_LIMIT
  );
  const { languages, technologies, otherSections } = collectSkills(portfolio);

  const githubUrl = identity.username
    ? `https://github.com/${encodeURIComponent(identity.username)}`
    : null;

  const contactEntries: Array<{
    key: string;
    label: string;
    url?: string | null;
  }> = [];

  if (identity.location) {
    contactEntries.push({ key: 'location', label: identity.location });
  }
  if (githubUrl) {
    contactEntries.push({
      key: 'github',
      label: `github.com/${identity.username}`,
      url: githubUrl,
    });
  }
  if (identity.blogUrl) {
    contactEntries.push({
      key: 'blog',
      label: identity.blogUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
      url: identity.blogUrl,
    });
  }

  return (
    <Document
      title={`${identity.displayName || 'Developer'} - Resume`}
      author={identity.displayName || identity.username || 'Developer'}
      subject="ATS Software Engineering Resume"
    >
      <Page size="LETTER" style={styles.page}>
        {/* Single-Column ATS Header */}
        <View style={styles.header}>
          <Text style={styles.name}>{identity.displayName}</Text>
          {identity.headline && identity.headline !== identity.displayName && (
            <Text style={styles.headline}>{identity.headline}</Text>
          )}
          {contactEntries.length > 0 && (
            <View style={styles.contactLine}>
              {contactEntries.map((entry, idx) => (
                <React.Fragment key={entry.key}>
                  {idx > 0 && <Text style={styles.separator}>|</Text>}
                  {entry.url ? (
                    <Link src={entry.url} style={styles.link}>
                      {entry.label}
                    </Link>
                  ) : (
                    <Text>{entry.label}</Text>
                  )}
                </React.Fragment>
              ))}
            </View>
          )}
        </View>

        {/* Professional Summary */}
        {identity.bio && (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <Text style={styles.bodyText}>{identity.bio}</Text>
          </View>
        )}

        {/* Technical Skills */}
        {(languages.length > 0 || technologies.length > 0) && (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Technical Skills</Text>
            {languages.length > 0 && (
              <Text style={styles.skillLine}>
                <Text style={styles.skillLabel}>Languages: </Text>
                {languages.join(', ')}
              </Text>
            )}
            {technologies.length > 0 && (
              <Text style={styles.skillLine}>
                <Text style={styles.skillLabel}>Frameworks &amp; Tools: </Text>
                {technologies.join(', ')}
              </Text>
            )}
          </View>
        )}

        {/* Featured Engineering Projects */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Featured Projects</Text>
          {featuredProjects.length === 0 ? (
            <Text style={styles.bodyText}>
              Public software engineering projects available on GitHub.
            </Text>
          ) : (
            featuredProjects.map((project, idx) => {
              const title = sanitizeText(project.title) || `Project ${idx + 1}`;
              const description = extractEditableText(
                project.description,
                'Open-source software project.'
              );
              const tags = Array.isArray(project.tags)
                ? project.tags.map((t) => sanitizeText(t)).filter(Boolean).slice(0, 5)
                : [];
              const repoUrl = sanitizeUrl(project.repoUrl);
              const liveUrl = sanitizeUrl(project.liveUrl);

              return (
                <View
                  key={project.repoId ?? `${title}-${idx}`}
                  style={styles.projectItem}
                  wrap={false}
                >
                  <View style={styles.projectHeaderLine}>
                    <Text style={styles.projectTitle}>{title}</Text>
                    {(repoUrl || liveUrl) && (
                      <View style={styles.projectLinks}>
                        {repoUrl && (
                          <Link src={repoUrl} style={styles.link}>
                            GitHub
                          </Link>
                        )}
                        {repoUrl && liveUrl && (
                          <Text style={styles.separator}>|</Text>
                        )}
                        {liveUrl && (
                          <Link src={liveUrl} style={styles.link}>
                            Live Demo
                          </Link>
                        )}
                      </View>
                    )}
                  </View>
                  <Text style={styles.projectDescription}>{description}</Text>
                  {tags.length > 0 && (
                    <Text style={styles.projectTech}>
                      Technologies: {tags.join(', ')}
                    </Text>
                  )}
                </View>
              );
            })
          )}
        </View>

        {/* Additional Portfolio Sections (non-skill highlights) */}
        {otherSections.map((section) => (
          <View key={section.id} style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.items.slice(0, 3).map((item, idx) => (
              <View key={`${section.id}-${idx}`} style={styles.highlightItem}>
                <Text style={styles.bodyText}>
                  <Text style={styles.skillLabel}>{item.label}</Text>
                  {item.detail ? ` — ${item.detail}` : ''}
                </Text>
                {item.url && (
                  <Link src={item.url} style={styles.link}>
                    {item.url}
                  </Link>
                )}
              </View>
            ))}
          </View>
        ))}

        {/* Footer */}
        <Text style={styles.footer}>
          Generated from public GitHub repositories
          {identity.username ? ` (@${identity.username})` : ''}.
        </Text>
      </Page>
    </Document>
  );
}

export interface DownloadResumeButtonProps {
  portfolio: PortfolioData;
  fileName?: string;
  className?: string;
  label?: string;
}

/**
 * Client button that generates and downloads the 1-page ATS Resume PDF on demand.
 */
export function DownloadResumeButton({
  portfolio,
  fileName,
  className,
  label = 'Download ATS Resume (PDF)',
}: DownloadResumeButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const identity = getPortfolioIdentity(portfolio);
  const safeBase = (
    sanitizeText(portfolio.slug || identity.username || identity.displayName || 'developer')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'developer'
  );
  const resolvedFileName = fileName || `${safeBase}-resume.pdf`;

  async function handleDownload() {
    if (isGenerating) {
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const blob = await pdf(<ResumePDF portfolio={portfolio} />).toBlob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = resolvedFileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setErrorMessage('Failed to generate PDF resume. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void handleDownload()}
        disabled={isGenerating}
        aria-busy={isGenerating}
        className={
          className ||
          'inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-60'
        }
      >
        {isGenerating ? 'Generating PDF...' : label}
      </button>
      {errorMessage && (
        <span role="alert" className="text-xs text-rose-500">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

export default ResumePDF;
