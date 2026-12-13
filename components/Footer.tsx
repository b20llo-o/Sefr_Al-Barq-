import Link from 'next/link';
import { LogoMark } from './Logo';
import type { Site } from '@/lib/types';
import { kunyaGen } from '@/lib/poem';

export default function Footer({ site }: { site: Site }) {
  const year = new Date().getFullYear().toLocaleString('ar-EG', { useGrouping: false });
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark size={44} className="text-ink" />
            <div>
              <p className="text-xl font-bold">{site.site_title}</p>
              <p className="text-sm text-muted">{site.site_tagline}</p>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-[0.95rem] leading-8 text-ink-2">
            ديوانٌ مفتوح لقصائد {kunyaGen(site.poet_kunya)}، {site.poet_short}؛ تُضاف إليه القصائد تباعًا.
          </p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-muted">تصفّح</p>
          <ul className="space-y-2 text-[0.95rem]">
            <li><Link className="text-ink-2 transition-colors hover:text-sage-deep" href="/">الرئيسية</Link></li>
            <li><Link className="text-ink-2 transition-colors hover:text-sage-deep" href="/diwan">فهرس الديوان</Link></li>
            <li><Link className="text-ink-2 transition-colors hover:text-sage-deep" href="/about">عن الشاعر</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-muted">الشاعر</p>
          <p className="text-[0.95rem] leading-8 text-ink-2">{site.poet_name}</p>
        </div>
      </div>
      <div className="border-t border-line/70">
        <p className="mx-auto max-w-6xl px-5 py-5 text-center text-xs text-muted">
          © {year} — {site.footer_note}
        </p>
      </div>
    </footer>
  );
}
