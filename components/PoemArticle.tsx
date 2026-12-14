'use client';
// صفحة القصيدة: الترويسة والنص والأدوات. تُعرض كما بُنيت، ثم تُحدَّث إن عُدّلت القصيدة بعد البناء.
import { useState } from 'react';
import Link from 'next/link';
import type { Poem, Site } from '@/lib/types';
import { countLabel, flatVerses, meterName, num, rhymeOf } from '@/lib/poem';
import PoemView from './PoemView';
import Reveal from './Reveal';
import { Eye } from './icons';

const SAME: (keyof Poem)[] = ['title', 'body', 'form', 'meter', 'rhyme', 'theme', 'intro'];

export default function PoemArticle({ poem: built, site }: { poem: Poem; site: Site }) {
  const [poem, setPoem] = useState(built);
  const [gone, setGone] = useState(false);
  const onLive = (p: Poem | null) => {
    if (!p) return setGone(true);
    if (SAME.some((k) => p[k] !== poem[k])) setPoem((old) => ({ ...old, ...p }));
  };
  if (gone)
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-3xl font-bold">لم تعد هذه القصيدة متاحة</h1>
        <Link href="/diwan" className="mt-8 inline-block rounded-full bg-ink px-6 py-3 font-medium text-bg">فهرس الديوان</Link>
      </div>
    );
  const count = flatVerses(poem.body, poem.form).length;
  const rhyme = rhymeOf(poem);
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
            {poem.meter && <span>بحر {meterName(poem.meter)}</span>}
            {rhyme && <span>قافية {rhyme}</span>}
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
      <PoemView poem={poem} site={site} onLive={onLive} />
    </article>
  );
}
