import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TemplateRenderer } from '@/components/templates/TemplateRenderer';
import {
  getPortfolioIdentity,
  sanitizeUrl,
} from '@/components/templates/utils';
import { buildPortfolioStaticHtml } from '@/utils/exportStaticHtml';
import type { ApiResponse, PortfolioData } from '@/types/portfolio';

export const dynamic = 'force-dynamic';

const API_BASE_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

const fetchPublicPortfolio = cache(
  async (slug: string): Promise<PortfolioData | null> => {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) {
      return null;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/public/portfolios/${encodeURIComponent(normalizedSlug)}`,
        {
          cache: 'no-store',
        }
      );

      if (response.status === 404 || !response.ok) {
        return null;
      }

      const payload = (await response.json()) as ApiResponse<PortfolioData>;
      if (!payload?.success || !payload.data) {
        return null;
      }

      return payload.data;
    } catch {
      return null;
    }
  }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await fetchPublicPortfolio(slug);

  if (!portfolio) {
    return {
      title: 'Portfolio Not Found',
      description: 'This developer portfolio could not be found or is not published.',
    };
  }

  const identity = getPortfolioIdentity(portfolio);
  const fallbackTitle = identity.displayName
    ? `${identity.displayName} — ${identity.headline}`
    : identity.headline;
  const title = identity.seo.title || fallbackTitle;
  const description =
    identity.seo.description ||
    identity.bio ||
    `Explore ${identity.displayName || slug}'s public GitHub projects and engineering profile.`;
  const avatarUrl = sanitizeUrl(portfolio.profile?.avatarUrl);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'profile',
      ...(avatarUrl
        ? {
            images: [
              {
                url: avatarUrl,
                alt: `${identity.displayName || slug} avatar`,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: avatarUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(avatarUrl ? { images: [avatarUrl] } : {}),
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const portfolio = await fetchPublicPortfolio(slug);

  if (!portfolio) {
    notFound();
  }

  const staticHtmlDataUri = `data:text/html;charset=utf-8,${encodeURIComponent(
    buildPortfolioStaticHtml(portfolio)
  )}`;

  return (
    <div className="relative">
      <div className="fixed right-4 top-4 z-40">
        <a
          href={staticHtmlDataUri}
          download="index.html"
          className="inline-flex items-center rounded-xl border border-white/15 bg-[#151922]/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:border-[#A3E635]/60 hover:text-[#A3E635]"
        >
          Export HTML
        </a>
      </div>
      <TemplateRenderer data={portfolio} />
    </div>
  );
}
