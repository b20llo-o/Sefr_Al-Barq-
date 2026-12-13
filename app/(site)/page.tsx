import Link from 'next/link';
import { getPoems, getSite } from '@/lib/api';
import { flatVerses, splitList, paragraphs, verseText, kunyaGen } from '@/lib/poem';
import { LogoMark } from '@/components/Logo';
import Reveal from '@/components/Reveal';
import PoemCard from '@/components/PoemCard';
import PoemText from '@/components/PoemText';
import CountUp from '@/components/CountUp';
import { ArrowLeft, Globe } from '@/components/icons';

export default async function Home() {
  const [site, poems] = await Promise.all([getSite(), getPoems()]);

  let verses = 0, likes = 0, comments = 0;
  for (const p of poems) {
    verses += flatVerses(p.body, p.form).length;
    likes += p.likes;
    comments += p.comments;
  }

  // بيت الواجهة: من الإعدادات، أو بيتٌ من الديوان يتبدّل كل يوم
  let dayVerse: { text: string; form: string; poem?: { id: number; title: string } } | null = null;
  if (site.hero_verse?.trim()) dayVerse = { text: site.hero_verse, form: 'amudi' };
  else {
    const pool = poems.filter((p) => p.form !== 'free').length ? poems.filter((p) => p.form !== 'free') : poems;
    if (pool.length) {
      const p = pool[Math.floor(Date.now() / 864e5) % pool.length];
      const v = flatVerses(p.body, p.form)[0];
      if (v) dayVerse = { text: verseText(v), form: v.b ? 'amudi' : 'free', poem: { id: p.id, title: p.title } };
    }
  }

  const travels = splitList(site.travels);
  const aboutFirst = paragraphs(site.about)[0];

  return (
    <>
      {/* ── الواجهة ── */}
      <section className="relative isolate overflow-hidden">
        <div className="glow" aria-hidden>
          <span style={{ width: 520, height: 520, top: -180, right: -120, background: 'var(--sage-soft)' }} />
          <span style={{ width: 420, height: 420, top: 120, left: -160, background: 'color-mix(in srgb, var(--sand) 45%, transparent)', animationDelay: '-8s' }} />
        </div>
        <div className="mx-auto max-w-4xl px-5 pb-20 pt-14 text-center sm:pt-20">
          <div className="mx-auto mb-7 grid size-28 place-items-center rounded-[2rem] border border-line bg-surface/80 text-ink shadow-soft backdrop-blur sm:size-32">
            <LogoMark size={84} animated title={site.site_title} />
          </div>
          <Reveal delay={0.15}>
            <p className="mb-3 text-sm font-medium tracking-wide text-sage-deep">{site.site_tagline}</p>
            <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">{site.site_title}</h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-9 text-ink-2">
              قصائد <span className="font-semibold text-ink">{kunyaGen(site.poet_kunya)}</span>، {site.poet_short}؛ بين العمودي والتفعيلة.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/diwan" className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-medium text-bg transition-transform hover:-translate-y-0.5">
              تصفّح الديوان
              <ArrowLeft width={18} height={18} className="transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link href="/about" className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 font-medium text-ink-2 transition-colors hover:border-sage hover:text-ink">
              عن الشاعر
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── بيت اليوم ── */}
      {dayVerse && (
        <section className="mx-auto max-w-4xl px-5">
          <Reveal className="relative rounded-3xl border border-line bg-surface px-5 py-10 text-center shadow-soft sm:px-10">
            <span className="absolute -top-3 right-1/2 translate-x-1/2 rounded-full border border-line bg-bg px-4 py-0.5 text-xs font-medium text-sage-deep">
              {site.hero_verse?.trim() ? 'من الديوان' : 'بيتُ اليوم'}
            </span>
            <PoemText body={dayVerse.text} form={dayVerse.form} />
            {dayVerse.poem && (
              <Link href={`/poem/${dayVerse.poem.id}`} className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-sage-deep">
                من قصيدة «{dayVerse.poem.title}»
                <ArrowLeft width={15} height={15} />
              </Link>
            )}
          </Reveal>
        </section>
      )}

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

      {/* ── عن الشاعر ── */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <Reveal className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-bg sm:px-12 sm:py-14">
          <LogoMark size={260} className="pointer-events-none absolute -bottom-16 -left-10 text-bg opacity-[0.06]" />
          <div className="relative grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <p className="text-sm font-medium text-sand">عن الشاعر</p>
              <h2 className="mt-2 text-3xl font-bold sm:text-4xl">{site.poet_kunya}</h2>
              <p className="mt-1 text-bg/70">{site.poet_name}</p>
              {aboutFirst && <p className="mt-5 max-w-xl leading-8 text-bg/85">{aboutFirst}</p>}
              <Link href="/about" className="group mt-7 inline-flex items-center gap-2 rounded-full bg-bg px-5 py-2.5 font-medium text-ink transition-transform hover:-translate-y-0.5">
                اقرأ السيرة
                <ArrowLeft width={17} height={17} className="transition-transform group-hover:-translate-x-1" />
              </Link>
            </div>
            {travels.length > 0 && (
              <div>
                <p className="mb-3 flex items-center gap-2 text-sm text-sand"><Globe width={17} height={17} /> بلادٌ مرّ بها</p>
                <div className="flex flex-wrap gap-2">
                  {travels.map((t) => (
                    <span key={t} className="rounded-full border border-bg/15 bg-bg/5 px-3.5 py-1 text-sm text-bg/90">{t}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Reveal>
      </section>
    </>
  );
}
