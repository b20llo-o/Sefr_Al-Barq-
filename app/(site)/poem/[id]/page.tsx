import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPoem, getSite } from '@/lib/api';
import { countLabel, flatVerses, num, verseText } from '@/lib/poem';
import PoemView from '@/components/PoemView';
import Reveal from '@/components/Reveal';
import { Eye } from '@/components/icons';

type Props = { params: Promise<{ id: string }> };

async function load(params: Props['params']) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return null;
  return getPoem(n);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [poem, site] = await Promise.all([load(params), getSite()]);
  if (!poem) return { title: 'قصيدة غير موجودة' };
  const first = flatVerses(poem.body, poem.form)[0];
  const description = `${first ? verseText(first).replace(/\s+\*\*\*\s+/, ' … ') : ''} — ${site.poet_kunya}`;
  return {
    title: poem.title,
    description,
    alternates: { canonical: `/poem/${poem.id}` },
    openGraph: { type: 'article', title: `${poem.title} — ${site.poet_kunya}`, description },
    twitter: { card: 'summary_large_image', title: poem.title, description },
  };
}

export default async function PoemPage({ params }: Props) {
  const [poem, site] = await Promise.all([load(params), getSite()]);
  if (!poem) notFound();
  const count = flatVerses(poem.body, poem.form).length;
  return (
    <article className="relative isolate px-5 pt-10 sm:pt-14">
      <div className="glow" aria-hidden>
        <span style={{ width: 480, height: 380, top: -160, right: '10%', background: 'var(--sage-soft)' }} />
      </div>
      <header className="mx-auto mb-12 max-w-3xl text-center">
        <Reveal>
          <nav className="mb-5 text-sm text-muted" aria-label="مسار الصفحة">
            <Link href="/diwan" className="transition-colors hover:text-sage-deep">الديوان</Link>
            <span className="mx-2 opacity-50">/</span>
            <span>قصيدة</span>
          </nav>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{poem.title}</h1>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted">
            {poem.theme && <span className="rounded-full bg-sage-soft px-3 py-0.5 font-medium text-sage-deep">{poem.theme}</span>}
            {poem.meter && <span>بحر {poem.meter.replace(/^بحر\s*/, '')}</span>}
            <span>{countLabel(count, poem.form === 'free')}</span>
            <span className="flex items-center gap-1"><Eye width={16} height={16} />{num(poem.views)}</span>
          </div>
          {poem.intro && <p className="mx-auto mt-7 max-w-2xl whitespace-pre-line font-poem text-[1.08rem] leading-9 text-ink-2">{poem.intro}</p>}
          <div className="mx-auto mt-8 flex w-28 items-center gap-2 text-gold" aria-hidden>
            <span className="h-px flex-1 bg-current opacity-50" />
            <span className="size-1.5 rotate-45 bg-current" />
            <span className="h-px flex-1 bg-current opacity-50" />
          </div>
        </Reveal>
      </header>
      <PoemView poem={poem} site={site} />
    </article>
  );
}
