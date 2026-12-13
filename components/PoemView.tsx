'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, clientId, copyText } from '@/lib/client';
import { flatVerses, num, parsePoem, verseText, type Verse } from '@/lib/poem';
import type { Comment, Poem, Site } from '@/lib/types';
import PoemText from './PoemText';
import Sheet from './Sheet';
import Comments from './Comments';
import { toast } from './Toaster';
import { CARD_THEMES, drawVerseCard, type CardTheme } from './verseCard';
import { ArrowLeft, ArrowRight, Copy, Download, Heart, Image as ImageIcon, Link as LinkIcon, Share, X } from './icons';

type Live = { likes: number; liked: boolean; comments: Comment[] };

export default function PoemView({ poem, site, onLive }: { poem: Poem; site: Site; onLive?: (p: Poem | null) => void }) {
  const [live, setLive] = useState<Live>({ likes: poem.likes, liked: false, comments: poem.comment_list });
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [shareText, setShareText] = useState<string | null>(null);
  const [cardVerses, setCardVerses] = useState<Verse[] | null>(null);
  const [burst, setBurst] = useState(0);
  const verses = useMemo(() => flatVerses(poem.body, poem.form), [poem.body, poem.form]);
  const url = typeof window !== 'undefined' ? `${location.origin}/poem/${poem.id}` : `/poem/${poem.id}`;

  // بيانات حيّة: الإعجابات والتعليقات، وتسجيل قراءة واحدة لكل جلسة
  useEffect(() => {
    const cid = clientId();
    api<Poem>(`/api/poems/${poem.id}?cid=${cid}`)
      .then((p) => {
        setLive({ likes: p.likes, liked: p.liked, comments: p.comment_list });
        onLive?.(p);
      })
      .catch((e) => e?.status === 404 && onLive?.(null));
    const key = `barq_v_${poem.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      fetch(`/api/poems/${poem.id}/view`, { method: 'POST' }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poem.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(new Set());
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function toggleLike() {
    const want = !live.liked;
    setLive((l) => ({ ...l, liked: want, likes: l.likes + (want ? 1 : -1) }));
    if (want) setBurst((b) => b + 1);
    try {
      const r = await api<{ liked: boolean; likes: number }>(`/api/poems/${poem.id}/like`, { method: 'POST', body: { cid: clientId(), like: want } });
      setLive((l) => ({ ...l, liked: r.liked, likes: r.likes }));
    } catch (e) {
      setLive((l) => ({ ...l, liked: !want, likes: l.likes + (want ? -1 : 1) }));
      toast((e as Error).message);
    }
  }

  const toggle = useCallback((i: number) => {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }, []);
  const chosen = Array.from(selected).sort((a, b) => a - b).map((i) => verses[i]).filter(Boolean);
  const attribution = `— ${site.poet_kunya}، من قصيدة «${poem.title}»`;

  async function copyPoem() {
    const text = `${poem.title}\n\n${parsePoem(poem.body, poem.form).map((s) => s.map(verseText).join('\n')).join('\n\n')}\n\n— ${site.poet_kunya} (${site.poet_short})\n${url}`;
    toast((await copyText(text)) ? 'نُسخت القصيدة' : 'تعذّر النسخ');
  }

  function scale(d: number) {
    const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--poem-scale')) || 1;
    const next = Math.min(1.6, Math.max(0.8, Math.round((cur + d) * 10) / 10));
    document.documentElement.style.setProperty('--poem-scale', String(next));
    localStorage.setItem('barq_size', String(next));
  }

  const place = [poem.place, poem.written_at].filter(Boolean).join('، ');
  const btn = 'inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-[0.92rem] font-medium text-ink-2 transition-colors hover:border-sage hover:text-ink';

  return (
    <>
      <div className="mx-auto max-w-4xl">
        <PoemText body={poem.body} form={poem.form} selected={selected} onToggle={toggle} />
        {place && (
          <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="mt-10 text-center font-poem text-muted">
            — {place} —
          </motion.p>
        )}
      </div>

      {/* أدوات */}
      <div className="no-print mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-center gap-2.5">
        <motion.button
          type="button"
          onClick={toggleLike}
          whileTap={{ scale: 0.94 }}
          aria-pressed={live.liked}
          className={`relative inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[0.92rem] font-medium transition-colors ${
            live.liked ? 'border-heart/40 bg-heart/10 text-heart' : 'border-line bg-surface text-ink-2 hover:border-heart/50 hover:text-heart'
          }`}
        >
          <span className="relative grid place-items-center">
            <motion.span key={burst} animate={burst ? { scale: [1, 1.45, 1] } : {}} transition={{ duration: 0.45 }} className="grid place-items-center">
              <Heart fill={live.liked ? 'currentColor' : 'none'} />
            </motion.span>
            <AnimatePresence>
              {burst > 0 &&
                Array.from({ length: 7 }).map((_, k) => (
                  <motion.span
                    key={`${burst}-${k}`}
                    className="absolute size-1.5 rounded-full bg-heart"
                    initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    animate={{ opacity: 0, x: Math.cos((k / 7) * Math.PI * 2) * 22, y: Math.sin((k / 7) * Math.PI * 2) * 22, scale: 0.4 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                ))}
            </AnimatePresence>
          </span>
          أعجبتني
          <span className="tabular-nums">{num(live.likes)}</span>
        </motion.button>
        <button type="button" onClick={copyPoem} className={btn}><Copy />نسخ</button>
        <button type="button" onClick={() => setShareText('')} className={btn}><Share />نشر</button>
        <button type="button" onClick={() => setCardVerses(chosen.length ? chosen : verses.slice(0, Math.min(2, verses.length)))} className={btn}><ImageIcon />بطاقة</button>
        <div className="inline-flex overflow-hidden rounded-full border border-line bg-surface" role="group" aria-label="حجم الخط">
          <button type="button" onClick={() => scale(0.1)} aria-label="تكبير الخط" className="px-3.5 py-2.5 text-ink-2 transition-colors hover:bg-bg-2">أ+</button>
          <button type="button" onClick={() => scale(-0.1)} aria-label="تصغير الخط" className="border-r border-line px-3.5 py-2.5 text-ink-2 transition-colors hover:bg-bg-2">أ−</button>
        </div>
      </div>
      <p className="no-print mt-4 text-center text-xs text-muted">انقر على أي بيت لتحديده، ثم انسخه أو انشره أو اصنع منه بطاقة.</p>

      {/* التنقل */}
      {(poem.prev || poem.next) && (
        <nav className="no-print mx-auto mt-14 grid max-w-4xl gap-3 sm:grid-cols-2" aria-label="التنقل بين القصائد">
          {poem.prev ? (
            <Link href={`/poem/${poem.prev.id}`} className="group rounded-2xl border border-line p-5 transition-colors hover:border-sage hover:bg-surface">
              <span className="flex items-center gap-1.5 text-xs text-muted"><ArrowRight width={14} height={14} className="transition-transform group-hover:translate-x-1" />القصيدة السابقة</span>
              <span className="mt-1 block text-lg font-semibold">{poem.prev.title}</span>
            </Link>
          ) : <span className="hidden sm:block" />}
          {poem.next && (
            <Link href={`/poem/${poem.next.id}`} className="group rounded-2xl border border-line p-5 text-left transition-colors hover:border-sage hover:bg-surface">
              <span className="flex items-center justify-end gap-1.5 text-xs text-muted">القصيدة التالية<ArrowLeft width={14} height={14} className="transition-transform group-hover:-translate-x-1" /></span>
              <span className="mt-1 block text-lg font-semibold">{poem.next.title}</span>
            </Link>
          )}
        </nav>
      )}

      {site.comments_enabled === '1' && (
        <Comments poemId={poem.id} comments={live.comments} onAdd={(c) => setLive((l) => ({ ...l, comments: [...l.comments, c] }))} />
      )}

      {/* شريط التحديد */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="no-print fixed inset-x-0 bottom-5 z-40 mx-auto flex w-max max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full bg-ink p-1.5 text-bg shadow-soft"
          >
            <span className="px-3 text-sm opacity-80">حُدِّد {num(selected.size)}</span>
            {[
              ['نسخ', async () => toast((await copyText(`${chosen.map(verseText).join('\n')}\n\n${attribution}\n${url}`)) ? 'نُسخت الأبيات' : 'تعذّر النسخ')],
              ['بطاقة', () => setCardVerses(chosen)],
              ['مشاركة', () => setShareText(`${chosen.map(verseText).join('\n')}\n\n${attribution}`)],
            ].map(([label, fn]) => (
              <button key={label as string} type="button" onClick={fn as () => void} className="rounded-full px-3.5 py-2 text-sm transition-colors hover:bg-bg/15">
                {label as string}
              </button>
            ))}
            <button type="button" onClick={() => setSelected(new Set())} aria-label="إلغاء التحديد" className="grid size-9 place-items-center rounded-full transition-colors hover:bg-bg/15">
              <X width={16} height={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ShareSheet open={shareText !== null} onClose={() => setShareText(null)} poem={poem} site={site} url={url} custom={shareText || ''} first={verses[0]} />
      <CardSheet verses={cardVerses} onClose={() => setCardVerses(null)} poem={poem} site={site} url={url} />
    </>
  );
}

function ShareSheet({ open, onClose, poem, site, url, custom, first }: { open: boolean; onClose: () => void; poem: Poem; site: Site; url: string; custom: string; first?: Verse }) {
  const text = custom || `«${poem.title}» — ${site.poet_kunya}\n\n${first ? verseText(first) : ''}`;
  const full = `${text}\n\n${url}`;
  const e = encodeURIComponent;
  const links: [string, string][] = [
    ['واتساب', `https://wa.me/?text=${e(full)}`],
    ['تيليجرام', `https://t.me/share/url?url=${e(url)}&text=${e(text)}`],
    ['إكس', `https://x.com/intent/post?text=${e(full)}`],
    ['فيسبوك', `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`],
  ];
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const cell = 'flex items-center justify-center gap-2 rounded-2xl border border-line bg-bg px-3 py-3 text-sm font-medium text-ink-2 transition-colors hover:border-sage hover:text-ink';
  return (
    <Sheet open={open} onClose={onClose} title="انشر القصيدة">
      <div className="grid grid-cols-2 gap-2.5">
        {canShare && (
          <button type="button" className={`${cell} col-span-2 !border-ink !bg-ink !text-bg`} onClick={() => navigator.share({ title: poem.title, text, url }).catch(() => {})}>
            <Share width={18} height={18} /> مشاركة من الجهاز
          </button>
        )}
        {links.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={cell}>{label}</a>
        ))}
        <button type="button" className={`${cell} col-span-2`} onClick={async () => toast((await copyText(full)) ? 'نُسخ النص مع الرابط' : 'تعذّر النسخ')}>
          <Copy width={18} height={18} /> نسخ النص مع الرابط
        </button>
      </div>
      <div className="mt-4 flex gap-2">
        <input readOnly value={url} dir="ltr" aria-label="رابط القصيدة" className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink-2 outline-none" />
        <button type="button" onClick={async () => toast((await copyText(url)) ? 'نُسخ الرابط' : 'تعذّر النسخ')} className="inline-flex items-center gap-1.5 rounded-xl bg-sage-soft px-4 text-sm font-medium text-sage-deep">
          <LinkIcon width={17} height={17} /> نسخ
        </button>
      </div>
    </Sheet>
  );
}

function CardSheet({ verses, onClose, poem, site, url }: { verses: Verse[] | null; onClose: () => void; poem: Poem; site: Site; url: string }) {
  const [theme, setTheme] = useState<CardTheme>('ivory');
  const [img, setImg] = useState<string>('');
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const tooMany = (verses?.length || 0) > 6;

  useEffect(() => {
    if (!verses || tooMany) return;
    let alive = true;
    setImg('');
    drawVerseCard({ verses, title: poem.title, kunya: site.poet_kunya, site: `${site.site_title} — ${location.host}`, theme }).then((c) => {
      if (!alive) return;
      setCanvas(c);
      setImg(c.toDataURL('image/png'));
    });
    return () => {
      alive = false;
    };
  }, [verses, theme, poem.title, site, tooMany]);

  const fname = `البرقاء-${poem.title.replace(/[\\/:*?"<>|\s]+/g, '-')}.png`;
  const blob = () => new Promise<Blob>((r) => canvas!.toBlob((b) => r(b!), 'image/png'));
  function download(b: Blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('حُفظت البطاقة');
  }

  return (
    <Sheet open={!!verses} onClose={onClose} title="بطاقة الأبيات" wide>
      {tooMany ? (
        <p className="py-6 text-center text-muted">اختر ستة أبيات على الأكثر لتصنع منها بطاقة.</p>
      ) : (
        <>
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-bg-2">
            <AnimatePresence mode="wait">
              {img ? (
                <motion.img key={img.slice(-40)} src={img} alt="بطاقة الأبيات" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="h-full w-full object-contain" />
              ) : (
                <motion.span key="l" className="size-7 rounded-full border-2 border-line border-t-sage-deep" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} />
              )}
            </AnimatePresence>
          </div>
          <div className="my-4 flex justify-center gap-3" role="group" aria-label="لون البطاقة">
            {(Object.keys(CARD_THEMES) as CardTheme[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                title={CARD_THEMES[k].label}
                aria-label={CARD_THEMES[k].label}
                aria-pressed={theme === k}
                className={`size-9 rounded-full border-2 transition-transform hover:scale-110 ${theme === k ? 'scale-110 border-sage-deep ring-4 ring-sage/20' : 'border-line'}`}
                style={{ background: CARD_THEMES[k].bg }}
              />
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              disabled={!canvas}
              onClick={async () => {
                const b = await blob();
                const file = new File([b], fname, { type: 'image/png' });
                if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file], title: poem.title, text: url }).catch(() => {});
                else download(b);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-medium text-bg disabled:opacity-50"
            >
              <Share width={18} height={18} /> مشاركة الصورة
            </button>
            <button type="button" disabled={!canvas} onClick={async () => download(await blob())} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 font-medium text-ink-2 hover:border-sage">
              <Download width={18} height={18} /> تنزيل
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
