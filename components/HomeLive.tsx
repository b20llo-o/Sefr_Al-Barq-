'use client';
// أرقام الديوان وأحدث القصائد: تُعرض من البناء ثم تُحدَّث مباشرة من الواجهة البرمجية
import Link from 'next/link';
import { flatVerses } from '@/lib/poem';
import { useLivePoems } from '@/lib/live';
import type { PoemSummary } from '@/lib/types';
import Reveal from './Reveal';
import PoemCard from './PoemCard';
import CountUp from './CountUp';
import { ArrowLeft } from './icons';

export default function HomeLive({ initial }: { initial: PoemSummary[] }) {
  const poems = useLivePoems(initial);
  let verses = 0, likes = 0, comments = 0;
  for (const p of poems) {
    verses += flatVerses(p.body, p.form).length;
    likes += p.likes;
    comments += p.comments;
  }
  return (
    <>
      {/* ── أرقام ── */}
      {poems.length > 0 && (
        <section className="mx-auto mt-16 max-w-4xl px-5">
          <Reveal className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['قصيدة', poems.length],
              ['بيتًا وسطرًا', verses],
              ['إعجابًا', likes],
              ['تعليقًا', comments],
            ].map(([label, n]) => (
              <div key={label as string} className="rounded-2xl border border-line/80 bg-surface/60 px-4 py-5 text-center">
                <p className="font-poem text-3xl font-bold text-ink"><CountUp to={n as number} /></p>
                <p className="mt-1 text-sm text-muted">{label}</p>
              </div>
            ))}
          </Reveal>
        </section>
      )}

      {/* ── أحدث القصائد ── */}
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-sage-deep">من الديوان</p>
            <h2 className="mt-1 text-3xl font-bold">أحدث القصائد</h2>
          </div>
          {poems.length > 6 && (
            <Link href="/diwan" className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-sage-deep">
              كل القصائد
              <ArrowLeft width={16} height={16} className="transition-transform group-hover:-translate-x-1" />
            </Link>
          )}
        </Reveal>
        {poems.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {poems.slice(0, 6).map((p, i) => (
              <Reveal key={p.id} delay={(i % 3) * 0.08} className="h-full">
                <PoemCard poem={p} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">القصائد في طريقها إلى هذا السِّفر… عُد قريبًا.</p>
        )}
        {poems.length > 0 && (
          <Reveal className="mt-10 text-center">
            <Link href="/diwan" className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 font-medium text-ink-2 transition-colors hover:border-sage hover:text-ink">
              فهرس الديوان كاملًا
              <ArrowLeft width={18} height={18} />
            </Link>
          </Reveal>
        )}
      </section>
    </>
  );
}
