import type { MetadataRoute } from 'next';
import { site } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/plans', '/soon'].map((path) => ({ url: `${site.url}${path}` }));
}
