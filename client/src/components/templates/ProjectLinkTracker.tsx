'use client';

import React from 'react';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/i, '');

export interface ProjectLinkTrackerProps {
  slug?: string;
  projectId: string | number;
  href: string;
  ariaLabel?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export function ProjectLinkTracker({
  slug,
  projectId,
  href,
  ariaLabel,
  className,
  style,
  children,
}: ProjectLinkTrackerProps) {
  function handleClick() {
    const cleanSlug = typeof slug === 'string' ? slug.trim().toLowerCase() : '';
    if (!cleanSlug) {
      return;
    }

    const endpoint = `${API_BASE_URL}/api/v1/public/portfolios/${encodeURIComponent(cleanSlug)}/events`;
    const body = JSON.stringify({
      type: 'PROJECT_CLICK',
      projectId,
    });

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' });
        const sent = navigator.sendBeacon(endpoint, blob);
        if (sent) return;
      }

      void fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Non-blocking analytics must never interrupt navigation.
    }
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      onClick={handleClick}
      className={className}
      style={style}
    >
      {children}
    </a>
  );
}

export default ProjectLinkTracker;
