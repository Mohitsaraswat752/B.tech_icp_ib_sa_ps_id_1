import { ImageResponse } from 'next/og';
import {
  getLanguageEntries,
  getPortfolioIdentity,
  getVisibleProjects,
  resolveAccentColor,
} from '@/components/templates/utils';
import type { ApiResponse, PortfolioData } from '@/types/portfolio';

export const alt = 'Developer Portfolio Social Preview';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const API_BASE_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

async function fetchPortfolioForOg(slug: string): Promise<PortfolioData | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/public/portfolios/${encodeURIComponent(normalizedSlug)}`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(3000),
      }
    );

    if (!response.ok) return null;
    const payload = (await response.json()) as ApiResponse<PortfolioData>;
    return payload?.success && payload.data ? payload.data : null;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const portfolio = await fetchPortfolioForOg(slug);

  const identity = portfolio ? getPortfolioIdentity(portfolio) : null;
  const displayName = identity?.displayName || slug || 'GitFolio Developer';
  const handle = identity?.username || slug || 'developer';
  const headline =
    identity?.headline || 'Open-Source Engineering & Public GitHub Portfolio';
  const accent = resolveAccentColor(portfolio?.theme?.accent, '#A3E635');

  const topLangs = portfolio
    ? getLanguageEntries(portfolio.languages, 4).map((entry) => entry.name)
    : [];

  const fallbackTags =
    topLangs.length === 0 && portfolio
      ? Array.from(
          new Set(
            getVisibleProjects(portfolio.projects)
              .flatMap((proj) => proj.tags || [])
              .filter(Boolean)
          )
        ).slice(0, 4)
      : [];

  const badges = topLangs.length > 0 ? topLangs : fallbackTags;
  const projectCount = portfolio ? getVisibleProjects(portfolio.projects).length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B0D12',
          color: '#F8FAFC',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Header Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                backgroundColor: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 800,
                color: '#FFFFFF',
              }}
            >
              {'</>'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '22px', fontWeight: 700, color: '#FFFFFF' }}>
                GitFolio AI
              </span>
              <span style={{ fontSize: '15px', color: '#94A3B8' }}>
                /u/{slug}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderRadius: '9999px',
              border: '1px solid rgba(163, 230, 53, 0.45)',
              backgroundColor: 'rgba(163, 230, 53, 0.12)',
              padding: '10px 20px',
              fontSize: '18px',
              fontWeight: 700,
              color: '#A3E635',
            }}
          >
            <span>@{handle}</span>
          </div>
        </div>

        {/* Center Identity & Headline Card */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            borderRadius: '24px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            backgroundColor: '#151922',
            padding: '40px 44px',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '9999px',
                backgroundColor: accent,
              }}
            />
            <span
              style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#CBD5E1',
              }}
            >
              {displayName}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: '46px',
              fontWeight: 800,
              lineHeight: 1.15,
              color: '#FFFFFF',
              maxWidth: '980px',
            }}
          >
            {headline.length > 92 ? `${headline.slice(0, 89)}...` : headline}
          </div>
        </div>

        {/* Bottom Languages & Project Count */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {badges.length > 0 ? (
              badges.map((badge) => (
                <div
                  key={badge}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    backgroundColor: '#151922',
                    padding: '10px 18px',
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#E2E8F0',
                  }}
                >
                  {badge}
                </div>
              ))
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '12px',
                  border: '1px solid rgba(163, 230, 53, 0.35)',
                  backgroundColor: 'rgba(163, 230, 53, 0.1)',
                  padding: '10px 18px',
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#A3E635',
                }}
              >
                Public GitHub Portfolio
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: '18px',
              color: '#94A3B8',
            }}
          >
            {projectCount > 0
              ? `${projectCount} Featured ${projectCount === 1 ? 'Project' : 'Projects'}`
              : 'Generated from public GitHub data.'}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
