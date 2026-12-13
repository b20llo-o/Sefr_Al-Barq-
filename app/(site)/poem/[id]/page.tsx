import type { Metadata } from 'next';
import { getPoem, getPoems, getSite } from '@/lib/api';
import { flatVerses, verseText } from '@/lib/poem';
import PoemArticle from '@/components/PoemArticle';
import PoemLive from '@/components/PoemLive';

type Props = { params: Promise<{ id: string }> };

// تُبنى صفحة لكل قصيدة منشورة، وصفحة «0» تعرض أي قصيدة أحدث من آخر بناء (يوجّه إليها الـWorker).
export const dynamicParams = false;
export async function generateStaticParams() {
  const poems = await getPoems();
  return [{ id: '0' }, ...poems.map((p) => ({ id: String(p.id) }))];
}

async function load(params: Props['params']) {
  const n = Number((await params).id);
  return n > 0 ? getPoem(n) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [poem, site] = await Promise.all([load(params), getSite()]);
  if (!poem) return { title: 'قصيدة' };
  const first = flatVerses(poem.body, poem.form)[0];
  const description = `${first ? verseText(first).replace(/\s+\*\*\*\s+/, ' … ') : ''} — ${site.poet_kunya}`;
  return {
    title: poem.title,
    description,
    alternates: { canonical: `/poem/${poem.id}` },
    openGraph: { type: 'article', title: `${poem.title} — ${site.poet_kunya}`, description, url: `/poem/${poem.id}` },
    twitter: { card: 'summary_large_image', title: poem.title, description },
  };
}

export default async function PoemPage({ params }: Props) {
  const [poem, site] = await Promise.all([load(params), getSite()]);
  return poem ? <PoemArticle poem={poem} site={site} /> : <PoemLive site={site} />;
}
