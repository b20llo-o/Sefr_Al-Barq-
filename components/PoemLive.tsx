'use client';
// قصيدة أُضيفت بعد آخر بناء للموقع: تُجلب من الواجهة البرمجية مباشرة.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Poem, Site } from '@/lib/types';
import { clientId } from '@/lib/client';
import PoemArticle from './PoemArticle';

export default function PoemLive({ site }: { site: Site }) {
  const [poem, setPoem] = useState<Poem | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading');

  useEffect(() => {
    const id = Number(location.pathname.match(/\/poem\/(\d+)/)?.[1]);
    if (!id) return setState('missing');
    fetch(`/api/poems/${id}?cid=${encodeURIComponent(clientId())}`)
      .then(async (r) => {
        if (r.status === 404) return setState('missing');
        if (!r.ok) throw new Error();
        const p = (await r.json()) as Poem;
        setPoem(p);
        setState('ok');
        document.title = `${p.title} — ${site.site_title}`;
      })
      .catch(() => setState('error'));
  }, [site.site_title]);

  if (state === 'ok' && poem) return <PoemArticle poem={poem} site={site} />;
  if (state === 'loading')
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-5 pt-16 text-center" aria-busy>
        <div className="mx-auto h-4 w-32 rounded-full bg-bg-2" />
        <div className="mx-auto mt-6 h-12 w-2/3 rounded-2xl bg-bg-2" />
        <div className="mx-auto mt-14 space-y-6">
          {[0, 1, 2, 3].map((i) => <div key={i} className="mx-auto h-6 w-4/5 rounded-full bg-bg-2" />)}
        </div>
      </div>
    );
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-3xl font-bold">{state === 'missing' ? 'لم نجد هذه القصيدة' : 'تعذّر تحميل القصيدة'}</h1>
      <p className="mt-3 text-muted">{state === 'missing' ? 'ربما نُقلت أو حُذفت.' : 'تحقّق من الاتصال ثم أعد تحميل الصفحة.'}</p>
      <Link href="/diwan" className="mt-8 inline-block rounded-full bg-ink px-6 py-3 font-medium text-bg">فهرس الديوان</Link>
    </div>
  );
}
