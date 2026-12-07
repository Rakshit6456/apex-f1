// Where the site is served from, for absolute links in previews and the sitemap.
// Set NEXT_PUBLIC_SITE_URL for a custom domain. Vercel provides the other one.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'http://localhost:3000');
