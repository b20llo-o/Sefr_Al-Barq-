import type { Metadata } from 'next';
import Link from 'next/link';
import { getSite } from '@/lib/api';
import { paragraphs, splitList } from '@/lib/poem';
import { LogoMark } from '@/components/Logo';
import Reveal from '@/components/Reveal';
import { ArrowLeft, Cap, Globe, Pin } from '@/components/icons';

export const metadata: Metadata = { title: 'عن الشاعر', alternates: { canonical: '/about' } };

export default async function About() {
  const site = await getSite();
  const travels = splitList(site.travels);
  const paras = paragraphs(site.about);
  return (
    <div className="relative isolate px-5 pt-12 sm:pt-16">
      <div className="glow" aria-hidden>
        <span style={{ width: 460, height: 460, top: -160, left: '15%', background: 'var(--sage-soft)' }} />
      </div>
      <div className="mx-auto max-w-3xl">
        <Reveal className="text-center">
          <div className="mx-auto mb-6 grid size-24 place-items-center rounded-[1.75rem] border border-line bg-surface text-ink shadow-soft">
            <LogoMark size={64} animated />
          </div>
          <p className="text-sm font-medium text-sage-deep">عن الشاعر</p>
          <h1 className="mt-2 text-5xl font-bold sm:text-6xl">{site.poet_kunya}</h1>
          <p className="mt-3 text-lg text-ink-2">{site.poet_name}</p>
        </Reveal>

        <div className="mt-12 grid gap-3 sm:grid-cols-2">
          {site.poet_birth && (
            <Reveal delay={0.05} className="rounded-2xl border border-line bg-surface p-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-sage-deep"><Pin width={18} height={18} /> المولد</p>
              <p className="leading-8">{site.poet_birth}</p>
            </Reveal>
          )}
          {site.poet_study && (
            <Reveal delay={0.12} className="rounded-2xl border border-line bg-surface p-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-sage-deep"><Cap width={18} height={18} /> الدراسة</p>
              <p className="leading-8">{site.poet_study}</p>
            </Reveal>
          )}
          {travels.length > 0 && (
            <Reveal delay={0.18} className="rounded-2xl border border-line bg-surface p-5 sm:col-span-2">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-sage-deep"><Globe width={18} height={18} /> بلادٌ مرّ بها</p>
              <div className="flex flex-wrap gap-2">
                {travels.map((t) => (
                  <span key={t} className="rounded-full bg-bg-2 px-3.5 py-1 text-sm text-ink-2">{t}</span>
                ))}
              </div>
            </Reveal>
          )}
        </div>

        {paras.length > 0 && (
          <Reveal className="prose-ar mt-12 text-[1.12rem] leading-9 text-ink-2">
            {paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </Reveal>
        )}

        <Reveal className="mt-12 text-center">
          <Link href="/diwan" className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-medium text-bg transition-transform hover:-translate-y-0.5">
            اقرأ الديوان
            <ArrowLeft width={18} height={18} className="transition-transform group-hover:-translate-x-1" />
          </Link>
        </Reveal>
      </div>
    </div>
  );
}
