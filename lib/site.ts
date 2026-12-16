import type { Metadata } from 'next';
import { photos, testimonials, googleReviewsUrl } from '@/lib/data';

// The site's public address, e.g. https://www.example.com (no trailing slash).
// Search engines need full URLs in the sitemap, robots.txt and canonical links,
// so a production build stops with an error until this is set. See README.
const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
if (!envUrl && process.env.NODE_ENV === 'production') {
  throw new Error(
    'NEXT_PUBLIC_SITE_URL is not set. Build with NEXT_PUBLIC_SITE_URL=https://<your domain> npm run build',
  );
}
export const siteUrl = envUrl || 'http://localhost:3000';

export const siteName = 'Dalia Khan, DDS';

// Pages that are only worth showing (and indexing) once they have real content.
// The Testimonials page has content once it has a quote or the Google link.
export const hasTestimonials = testimonials.length > 0 || googleReviewsUrl !== null;
export const hasGallery = photos.gallery.length > 0;

interface PageMetaInput {
  path: string; // e.g. "/about/" (trailing slash, to match next.config.js)
  title: string; // the page's own title; the layout adds " | Dalia Khan, DDS"
  description: string;
  index?: boolean; // false keeps an unfinished page out of search results
}

export function pageMeta({ path, title, description, index = true }: PageMetaInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} | ${siteName}`, description, url: path, siteName, type: 'website' },
    robots: index ? undefined : { index: false, follow: true },
  };
}
