import type { MetadataRoute } from 'next';

const APP_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

const API_BASE_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

interface PublicPortfolioSummary {
  slug?: string;
  updatedAt?: string;
  lastSyncedAt?: string;
}

async function fetchPublishedPortfolioEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/public/portfolios`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as {
      success?: boolean;
      data?: PublicPortfolioSummary[] | { portfolios?: PublicPortfolioSummary[] };
    };

    const list = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.data?.portfolios)
        ? payload.data.portfolios
        : [];

    return list
      .filter((item) => typeof item?.slug === 'string' && item.slug.trim().length > 0)
      .map((item) => {
        const slug = encodeURIComponent(item.slug!.trim().toLowerCase());
        const lastModRaw = item.updatedAt || item.lastSyncedAt;
        const lastModDate = lastModRaw ? new Date(lastModRaw) : new Date();
        return {
          url: `${APP_BASE_URL}/u/${slug}`,
          lastModified: Number.isNaN(lastModDate.getTime()) ? new Date() : lastModDate,
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        };
      });
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${APP_BASE_URL}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${APP_BASE_URL}/login`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${APP_BASE_URL}/signup`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  const publicPortfolios = await fetchPublishedPortfolioEntries();
  return [...staticRoutes, ...publicPortfolios];
}
