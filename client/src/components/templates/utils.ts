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
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INTERNAL_SECTION_TYPES = new Set(['profile_meta', 'seo_meta']);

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
 * Validate a contact email address for safe mailto links.
 */
export function sanitizeEmail(raw?: string | null): string | null {
  const clean = sanitizeText(raw);
  if (!clean || !EMAIL_RE.test(clean)) {
    return null;
  }
  return clean;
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

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => `${ch}${ch}`)
          .join('')
      : clean;
  if (full.length !== 6) return null;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * Pick high-contrast foreground text (#0B0D12 or #FFFFFF) for a given hex fill.
 */
export function getContrastTextColor(hex: string): '#0B0D12' | '#FFFFFF' {
  return getRelativeLuminance(hex) > 0.35 ? '#0B0D12' : '#FFFFFF';
}

/**
 * Ensure accent text on light (#FAFAFA/#FFFFFF) surfaces meets >= 4.5:1 contrast.
 */
export function resolveLightSurfaceAccent(hex: string): string {
  // Luminance of #FAFAFA is ~0.95; require luminance <= 0.17 for >= 4.5:1 contrast.
  return getRelativeLuminance(hex) <= 0.17 ? hex : '#1E1B4B';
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
 * Normalize dynamic portfolio sections into safe renderable structures,
 * excluding internal editor metadata sections (profile_meta, seo_meta).
 */
export function getNormalizedSections(sections?: PortfolioSection[]): NormalizedSection[] {
  if (!Array.isArray(sections)) {
    return [];
  }

  return sections
    .filter((section) => {
      const typeKey = (section?.type || '').trim().toLowerCase();
      return !INTERNAL_SECTION_TYPES.has(typeKey);
    })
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

export interface ExtractedEditorMeta {
  location: string;
  socials: {
    github: string | null;
    linkedin: string | null;
    twitter: string | null;
    website: string | null;
    email: string | null;
  };
  seo: {
    title: string;
    description: string;
  };
}

/**
 * Extract editor-saved profile_meta and seo_meta entries from portfolio.sections.
 */
export function extractEditorMeta(sections?: PortfolioSection[]): ExtractedEditorMeta {
  const list = Array.isArray(sections) ? sections : [];

  const profileSection = list.find((s) => s?.type === 'profile_meta');
  const rawProfile = profileSection?.items?.[0];
  const profileObj =
    rawProfile && typeof rawProfile === 'object'
      ? (rawProfile as Record<string, unknown>)
      : {};
  const socialsObj =
    profileObj.socials && typeof profileObj.socials === 'object'
      ? (profileObj.socials as Record<string, unknown>)
      : {};

  const seoSection = list.find((s) => s?.type === 'seo_meta');
  const rawSeo = seoSection?.items?.[0];
  const seoObj =
    rawSeo && typeof rawSeo === 'object' ? (rawSeo as Record<string, unknown>) : {};

  return {
    location:
      typeof profileObj.location === 'string' ? sanitizeText(profileObj.location) : '',
    socials: {
      github:
        typeof socialsObj.github === 'string' ? sanitizeUrl(socialsObj.github) : null,
      linkedin:
        typeof socialsObj.linkedin === 'string' ? sanitizeUrl(socialsObj.linkedin) : null,
      twitter:
        typeof socialsObj.twitter === 'string' ? sanitizeUrl(socialsObj.twitter) : null,
      website:
        typeof socialsObj.website === 'string' ? sanitizeUrl(socialsObj.website) : null,
      email:
        typeof socialsObj.email === 'string' ? sanitizeEmail(socialsObj.email) : null,
    },
    seo: {
      title: typeof seoObj.title === 'string' ? sanitizeText(seoObj.title) : '',
      description:
        typeof seoObj.description === 'string' ? sanitizeText(seoObj.description) : '',
    },
  };
}

/**
 * Derive clean display metadata from PortfolioData and editor profile_meta for headers and SEO.
 */
export function getPortfolioIdentity(data: PortfolioData) {
  const meta = extractEditorMeta(data.sections);
  const githubHandle = sanitizeText(data.profile?.username || data.username || '');
  const username = githubHandle || sanitizeText(data.slug || '');
  const headline = extractEditableText(
    data.headline,
    data.profile?.name || username || 'Developer Portfolio'
  );
  const displayName = sanitizeText(data.profile?.name) || headline;
  const bio = extractEditableText(data.bio, data.profile?.bio || '');
  const avatarUrl = sanitizeUrl(data.profile?.avatarUrl);
  const location = meta.location || sanitizeText(data.profile?.location);
  const blogUrl = meta.socials.website || sanitizeUrl(data.profile?.blog);
  const githubUrl =
    meta.socials.github ||
    (githubHandle ? `https://github.com/${encodeURIComponent(githubHandle)}` : null);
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
    githubUrl,
    socials: {
      github: githubUrl,
      linkedin: meta.socials.linkedin,
      twitter: meta.socials.twitter,
      website: blogUrl,
      email: meta.socials.email,
    },
    seo: meta.seo,
    followers,
    publicRepos,
  };
}

export interface SocialLinkItem {
  key: 'github' | 'linkedin' | 'twitter' | 'website' | 'email';
  label: string;
  cliLabel: string;
  href: string;
  isExternal: boolean;
}

/**
 * Build an ordered list of sanitized social/contact links for templates.
 */
export function getSocialLinks(
  socials: ReturnType<typeof getPortfolioIdentity>['socials']
): SocialLinkItem[] {
  const items: SocialLinkItem[] = [];
  if (socials.github) {
    items.push({ key: 'github', label: 'GitHub', cliLabel: '[OPEN:github]', href: socials.github, isExternal: true });
  }
  if (socials.linkedin) {
    items.push({ key: 'linkedin', label: 'LinkedIn', cliLabel: '[OPEN:linkedin]', href: socials.linkedin, isExternal: true });
  }
  if (socials.twitter) {
    items.push({ key: 'twitter', label: 'X / Twitter', cliLabel: '[OPEN:x]', href: socials.twitter, isExternal: true });
  }
  if (socials.website) {
    items.push({ key: 'website', label: 'Website', cliLabel: '[OPEN:website]', href: socials.website, isExternal: true });
  }
  if (socials.email) {
    items.push({ key: 'email', label: 'Email', cliLabel: '[MAILTO]', href: `mailto:${socials.email}`, isExternal: false });
  }
  return items;
}

export function formatLanguageVolume(value: number, isByteScale: boolean): string {
  if (!isByteScale) {
    return `${value} ${value === 1 ? 'repo' : 'repos'}`;
  }
  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (value >= 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }
  return `${value} B`;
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
