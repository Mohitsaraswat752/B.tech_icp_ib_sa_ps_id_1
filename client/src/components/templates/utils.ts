import DOMPurify from 'dompurify';
import type {
  EditableText,
  LanguageBreakdown,
  PortfolioData,
  PortfolioProject,
  PortfolioSection,
  PortfolioSectionItem,
} from '@/types/portfolio';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Sanitize untrusted text into plain text using DOMPurify in the browser
 * and deterministic tag-stripping during SSR.
 */
export function sanitizeText(value?: string | null): string {
  if (typeof value !== 'string') {
    return '';
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }

  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify.sanitize(trimmed, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
    }).trim();
  }

  return trimmed.replace(/<[^>]*>/g, '').trim();
}

/**
 * Extract and sanitize an EditableText or plain string field.
 */
export function extractEditableText(
  field?: EditableText | string | null,
  fallback = ''
): string {
  if (typeof field === 'string') {
    const clean = sanitizeText(field);
    return clean || sanitizeText(fallback);
  }
  if (field && typeof field === 'object' && typeof field.value === 'string') {
    const clean = sanitizeText(field.value);
    return clean || sanitizeText(fallback);
  }
  return sanitizeText(fallback);
}

/**
 * Validate and normalize external URLs, blocking javascript:/data: schemes.
 */
export function sanitizeUrl(raw?: string | null): string | null {
  const clean = sanitizeText(raw);
  if (!clean) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(clean)
    ? clean
    : /^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(clean)
      ? `https://${clean}`
      : null;

  if (!candidate) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate theme.accent hex color with a safe fallback.
 */
export function resolveAccentColor(accent: string | undefined, fallback: string): string {
  if (accent && HEX_COLOR_RE.test(accent.trim())) {
    return accent.trim();
  }
  return fallback;
}

/**
 * Return visible, non-missing projects sorted by order.
 */
export function getVisibleProjects(projects?: PortfolioProject[]): PortfolioProject[] {
  if (!Array.isArray(projects)) {
    return [];
  }

  return projects
    .map((project, index) => ({ project, index }))
    .filter(({ project }) => project && project.visible !== false && !project.isMissing)
    .sort((a, b) => (a.project.order ?? a.index) - (b.project.order ?? b.index))
    .map(({ project }) => project);
}

export interface LanguageEntry {
  name: string;
  count: number;
  percentage: number;
}

/**
 * Convert language frequency map into sorted percentage entries.
 */
export function getLanguageEntries(
  languages?: LanguageBreakdown,
  limit = 6
): LanguageEntry[] {
  const entries = Object.entries(languages || {})
    .filter(([, count]) => typeof count === 'number' && Number.isFinite(count) && count > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (total === 0) {
    return [];
  }

  return entries.slice(0, limit).map(([rawName, count]) => ({
    name: sanitizeText(rawName) || 'Unknown',
    count,
    percentage: Math.round((count / total) * 1000) / 10,
  }));
}

export interface NormalizedSectionItem {
  label: string;
  detail?: string;
  url?: string | null;
  tags?: string[];
}

function normalizeSectionItem(item: PortfolioSectionItem): NormalizedSectionItem | null {
  if (typeof item === 'string') {
    const clean = sanitizeText(item);
    return clean ? { label: clean } : null;
  }

  if (!item || typeof item !== 'object') {
    return null;
  }

  const label = sanitizeText(
    String(item.title ?? item.name ?? item.label ?? item.role ?? item.heading ?? '')
  );
  const detail = sanitizeText(
    String(item.description ?? item.summary ?? item.subtitle ?? item.value ?? item.company ?? '')
  );
  const url = sanitizeUrl(
    typeof item.url === 'string'
      ? item.url
      : typeof item.link === 'string'
        ? item.link
        : undefined
  );
  const tags = Array.isArray(item.tags)
    ? item.tags.map((t) => sanitizeText(String(t))).filter(Boolean)
    : Array.isArray(item.items)
      ? item.items.map((t) => sanitizeText(String(t))).filter(Boolean)
      : undefined;

  if (!label && !detail && (!tags || tags.length === 0)) {
    return null;
  }

  return {
    label: label || detail || 'Item',
    detail: label && detail ? detail : undefined,
    url,
    tags,
  };
}

export interface NormalizedSection {
  id: string;
  title: string;
  items: NormalizedSectionItem[];
}

/**
 * Normalize dynamic portfolio sections into safe renderable structures.
 */
export function getNormalizedSections(sections?: PortfolioSection[]): NormalizedSection[] {
  if (!Array.isArray(sections)) {
    return [];
  }

  return sections
    .map((section, idx) => {
      const rawTitle = sanitizeText(section.title || section.type || `Section ${idx + 1}`);
      const title = rawTitle.replace(/[_-]+/g, ' ');
      const items = (Array.isArray(section.items) ? section.items : [])
        .map(normalizeSectionItem)
        .filter((item): item is NormalizedSectionItem => item !== null);

      return {
        id: `${section.type || 'section'}-${idx}`,
        title: title || 'Highlights',
        items,
      };
    })
    .filter((section) => section.items.length > 0);
}

/**
 * Derive clean display metadata from PortfolioData for headers and SEO.
 */
export function getPortfolioIdentity(data: PortfolioData) {
  const username = sanitizeText(data.profile?.username || data.username || data.slug || '');
  const headline = extractEditableText(data.headline, data.profile?.name || username || 'Developer Portfolio');
  const displayName = sanitizeText(data.profile?.name) || headline;
  const bio = extractEditableText(data.bio, data.profile?.bio || '');
  const avatarUrl = sanitizeUrl(data.profile?.avatarUrl);
  const location = sanitizeText(data.profile?.location);
  const blogUrl = sanitizeUrl(data.profile?.blog);
  const followers =
    typeof data.profile?.followers === 'number' ? data.profile.followers : undefined;
  const publicRepos =
    typeof data.profile?.publicRepos === 'number' ? data.profile.publicRepos : undefined;

  return {
    username,
    displayName,
    headline,
    bio,
    avatarUrl,
    location,
    blogUrl,
    followers,
    publicRepos,
  };
}

export function formatSyncDate(value?: string | Date | null): string | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
