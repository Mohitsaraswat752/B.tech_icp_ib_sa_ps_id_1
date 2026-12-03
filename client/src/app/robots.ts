import type { MetadataRoute } from 'next';

const APP_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/u/'],
        disallow: ['/app/', '/admin/'],
      },
    ],
    sitemap: `${APP_BASE_URL}/sitemap.xml`,
  };
}
