import type { Metadata } from 'next';
import { getPoems, getSite } from '@/lib/api';
import PoemIndex from '@/components/PoemIndex';
import Reveal from '@/components/Reveal';
import { kunyaGen } from '@/lib/poem';

export const metadata: Metadata = { title: 'فهرس الديوان', alternates: { canonical: '/diwan' } };

export default async function Diwan() {
  const [site, poems] = await Promise.all([getSite(), getPoems()]);
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 sm:pt-16">
      <Reveal className="mb-10">
        <p className="text-sm font-medium text-sage-deep">{site.site_title}</p>
        <h1 className="mt-1 text-4xl font-bold sm:text-5xl">فهرس الديوان</h1>
        <p className="mt-3 max-w-xl leading-8 text-ink-2">كل قصائد {kunyaGen(site.poet_kunya)} في مكان واحد. ابحث بكلمة من أي بيت، أو تصفّح حسب الغرض.</p>
      </Reveal>
      <PoemIndex poems={poems} />
    </div>
  );
}
