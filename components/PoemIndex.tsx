'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { norm } from '@/lib/poem';
import { useLivePoems } from '@/lib/live';
import type { PoemSummary } from '@/lib/types';
import PoemCard from './PoemCard';
import { Search, X } from './icons';

export default function PoemIndex({ poems: initial }: { poems: PoemSummary[] }) {
  const poems = useLivePoems(initial);
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('');
  const themes = useMemo(() => Array.from(new Set(poems.map((p) => p.theme).filter(Boolean))) as string[], [poems]);
  const items = useMemo(() => {
    const n = norm(q.trim());
    return poems.filter((p) => {
      if (theme && p.theme !== theme) return false;
      return !n || norm([p.title, p.body, p.theme, p.meter, p.place].join(' ')).includes(n);
    });
  }, [poems, q, theme]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">ابحث في الديوان</span>
          <Search className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في القصائد والأبيات…"
            className="w-full rounded-full border border-line bg-surface py-3 pl-10 pr-11 outline-none transition-[border-color,box-shadow] placeholder:text-muted/80 focus:border-sage focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--sage)_18%,transparent)]"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="مسح البحث" className="absolute left-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-bg-2">
              <X width={15} height={15} />
            </button>
          )}
        </label>
        <p className="text-sm text-muted">
          {items.length === poems.length ? `${poems.length.toLocaleString('ar-EG')} قصيدة` : `${items.length.toLocaleString('ar-EG')} من ${poems.length.toLocaleString('ar-EG')}`}
        </p>
      </div>

      {themes.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {['', ...themes].map((t) => {
            const on = theme === t;
            return (
              <button
                key={t || 'all'}
                type="button"
                onClick={() => setTheme(t)}
                className={`relative isolate rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${on ? 'text-bg' : 'border border-line text-ink-2 hover:border-sage'}`}
              >
                {on && <motion.span layoutId="chip" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                {t || 'الكل'}
              </button>
            );
          })}
        </div>
      )}

      {items.length ? (
        <motion.div layout className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((p) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.3 }}
              >
                <PoemCard poem={p} index={poems.indexOf(p) + 1} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">
          {poems.length ? 'لا نتائج لبحثك… جرّب كلمة أخرى.' : 'القصائد في طريقها إلى هذا السِّفر… عُد قريبًا.'}
        </motion.p>
      )}
    </div>
  );
}
