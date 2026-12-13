import type { MetadataRoute } from 'next';
import { getPoems, SITE_URL } from '@/lib/api';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const poems = await getPoems();
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/diwan`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.6 },
    ...poems.map((p) => ({ url: `${SITE_URL}/poem/${p.id}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
  ];
}
