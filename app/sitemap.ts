import type { MetadataRoute } from 'next';
import { siteUrl, hasGallery, hasTestimonials } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/about/',
    '/services/',
    '/education/',
    ...(hasGallery ? ['/gallery/'] : []),
    ...(hasTestimonials ? ['/testimonials/'] : []),
    '/contact/',
  ];
  return paths.map((path) => ({ url: `${siteUrl}${path}` }));
}
