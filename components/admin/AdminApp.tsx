'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as rawApi } from '@/lib/client';
import { ago, countLabel, detectRhyme, flatVerses, norm, num, parsePoem, isAmudi } from '@/lib/poem';
import type { AdminPoem, Site } from '@/lib/types';
import PoetPhoto from '../PoetPhoto';
import PoemText from '../PoemText';
import ThemeToggle from '../ThemeToggle';
import { toast } from '../Toaster';

type Tab = 'overview' | 'poems' | 'edit' | 'comments' | 'settings' | 'tools';
type AdminComment = { id: number; name: string; body: string; created_at: string; approved: number; title: string | null; poem_id: number };
type Overview = {
  poems: number; drafts: number; views: number; likes: number; comments: number; pending: number;
  recent_comments: AdminComment[]; build_at: number; top: { id: number; title: string; views: number; likes: number }[];
};

const METERS = ['الطويل', 'المديد', 'البسيط', 'الوافر', 'الكامل', 'الهزج', 'الرجز', 'الرمل', 'السريع', 'المنسرح', 'الخفيف', 'المضارع', 'المقتضب', 'المجتث', 'المتقارب', 'المتدارك'];
const THEMES = ['غزل', 'رثاء', 'مدح', 'فخر', 'حكمة', 'وصف', 'وطنيات', 'حنين', 'ابتهال', 'اجتماعيات', 'هجاء', 'تأمّل'];

const input = 'w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:border-sage focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--sage)_16%,transparent)]';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-2 transition-colors hover:border-sage hover:text-ink disabled:opacity-50';
const btnPrimary = 'inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-50';
const btnDanger = `${btn} hover:!border-heart hover:!text-heart`;
const panel = 'rounded-2xl border border-line bg-surface p-5';

export default function AdminApp() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setToken(localStorage.getItem('barq_admin'));
    setReady(true);
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem('barq_admin');
    setToken(null);
  }, []);
  if (!ready) return null;
  if (!token)
    return (
      <Login
        onLogin={(t) => {
          localStorage.setItem('barq_admin', t);
          setToken(t);
        }}
      />
    );
  return <Shell token={token} setToken={(t) => { localStorage.setItem('barq_admin', t); setToken(t); }} logout={logout} />;
}

function Login({ onLogin }: { onLogin: (t: string) => void }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center p-5">
      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const r = await rawApi<{ token: string }>('/api/admin/login', { method: 'POST', body: { password: pw } });
            onLogin(r.token);
          } catch (err) {
            toast((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className="w-full max-w-sm rounded-3xl border border-line bg-surface p-8 text-center shadow-soft"
      >
        <PoetPhoto size={80} animated className="mx-auto" />
        <h1 className="mt-4 text-2xl font-bold">لوحة الديوان</h1>
        <p className="mb-6 mt-1 text-sm text-muted">هذه الصفحة خاصة بصاحب الديوان.</p>
        <label className="block text-start text-sm font-medium text-ink-2" htmlFor="pw">كلمة المرور</label>
        <input id="pw" type="password" autoFocus required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={`${input} mt-1.5`} />
        <button disabled={busy} className={`${btnPrimary} mt-5 w-full py-3`}>{busy ? 'جارٍ الدخول…' : 'دخول'}</button>
        <Link href="/" className="mt-5 inline-block text-sm text-muted hover:text-sage-deep">العودة إلى الديوان</Link>
      </motion.form>
    </div>
  );
}

function Shell({ token, setToken, logout }: { token: string; setToken: (t: string) => void; logout: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [editId, setEditId] = useState<number | null>(null);
  const [pending, setPending] = useState(0);
  const dirty = useRef(false);

  const call = useCallback(
    async <T,>(path: string, opts: { method?: string; body?: unknown } = {}) => {
      try {
        return await rawApi<T>(path, { ...opts, token });
      } catch (e) {
        if ((e as { status?: number }).status === 401 && path !== '/api/admin/password') logout();
        throw e;
      }
    },
    [token, logout]
  );
  // يُعيد الخادم بناء الموقع تلقائيًا بعد كل تعديل؛ هنا نكتفي بالتنبيه
  const refreshSite = useCallback(() => {}, []);

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  function go(t: Tab, id: number | null = null) {
    if (dirty.current && !confirm('لديك تعديلات لم تُحفظ. هل تريد المتابعة دون حفظ؟')) return;
    dirty.current = false;
    setEditId(id);
    setTab(t);
    window.scrollTo({ top: 0 });
  }

  const TABS: [Tab, string][] = [['overview', 'نظرة عامة'], ['poems', 'القصائد'], ['comments', 'التعليقات'], ['settings', 'الإعدادات'], ['tools', 'أدوات']];
  const ctx = { call, refreshSite, go, setPending, dirty, token, setToken };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
          <Link href="/" target="_blank" className="flex items-center gap-2.5">
            <PoetPhoto size={34} />
            <span className="font-bold">لوحة البرقاء</span>
          </Link>
          <span className="flex-1" />
          <ThemeToggle />
          <Link href="/" target="_blank" className={btn}>عرض الموقع</Link>
          <button type="button" className={btn} onClick={() => { if (!dirty.current || confirm('الخروج دون حفظ التعديلات؟')) { dirty.current = false; logout(); } }}>خروج</button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-3">
          {TABS.map(([t, label]) => {
            const on = tab === t || (t === 'poems' && tab === 'edit');
            return (
              <button key={t} type="button" onClick={() => go(t)} className={`relative isolate flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${on ? 'text-bg' : 'text-ink-2 hover:bg-bg-2'}`}>
                {on && <motion.span layoutId="admin-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                {label}
                {t === 'comments' && pending > 0 && <span className="rounded-full bg-heart px-1.5 text-[0.7rem] leading-5 text-white">{num(pending)}</span>}
              </button>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <AnimatePresence mode="wait">
          <motion.div key={tab + (editId ?? '')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {tab === 'overview' && <OverviewTab {...ctx} />}
            {tab === 'poems' && <PoemsTab {...ctx} />}
            {tab === 'edit' && <Editor {...ctx} id={editId} />}
            {tab === 'comments' && <CommentsTab {...ctx} />}
            {tab === 'settings' && <SettingsTab {...ctx} />}
            {tab === 'tools' && <ToolsTab {...ctx} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

type Ctx = {
  call: <T>(path: string, opts?: { method?: string; body?: unknown }) => Promise<T>;
  refreshSite: () => void;
  go: (t: Tab, id?: number | null) => void;
  setPending: (n: number | ((n: number) => number)) => void;
  dirty: React.MutableRefObject<boolean>;
  token: string;
  setToken: (t: string) => void;
};

function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    fn().then(setData).catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(reload, [reload]);
  return { data, setData, error, reload };
}

function Loading({ error }: { error?: string }) {
  if (error) return <p className="py-16 text-center text-muted">{error}</p>;
  return (
    <div className="grid place-items-center py-20">
      <motion.span className="size-7 rounded-full border-2 border-line border-t-sage-deep" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} />
    </div>
  );
}

function Head({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const LIVE_NOTE = 'وستظهر في الموقع خلال دقيقتين تقريبًا';

// يعيد بناء صفحات الموقع يدويًا (يحدث ذلك تلقائيًا بعد كل تعديل)
function PublishButton({ call, at }: { call: Ctx['call']; at: number }) {
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(at);
  return (
    <button
      className={btn}
      disabled={busy}
      title={last ? `آخر تحديث طُلب ${ago(new Date(last).toISOString())}` : undefined}
      onClick={async () => {
        setBusy(true);
        try {
          await call('/api/admin/publish', { method: 'POST' });
          setLast(Date.now());
          toast('طُلب تحديث الموقع، وسيكتمل خلال دقيقتين تقريبًا');
        } catch (e) { toast((e as Error).message); }
        finally { setBusy(false); }
      }}
    >{busy ? 'يُطلب…' : 'تحديث الموقع الآن'}</button>
  );
}

// ── نظرة عامة ──
function OverviewTab({ call, go, setPending, refreshSite }: Ctx) {
  const { data: o, error, reload } = useLoad(() => call<Overview>('/api/admin/overview'), [call]);
  useEffect(() => { if (o) setPending(o.pending); }, [o, setPending]);
  if (!o) return <Loading error={error} />;
  const stats: [string, number][] = [['القصائد', o.poems], ['المسودات', o.drafts], ['القراءات', o.views], ['الإعجابات', o.likes], ['التعليقات', o.comments], ['بانتظار المراجعة', o.pending]];
  return (
    <>
      <Head title="أهلًا بك يا أبا البرقاء">
        <PublishButton call={call} at={o.build_at} />
        <button className={btnPrimary} onClick={() => go('edit')}>+ قصيدة جديدة</button>
      </Head>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([l, n], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={panel}>
            <p className="text-sm text-muted">{l}</p>
            <p className="mt-1 font-poem text-3xl font-bold">{num(n)}</p>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="mb-4 font-semibold">الأكثر إعجابًا</h2>
          {o.top.length ? (
            <ul className="space-y-2">
              {o.top.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl bg-bg px-4 py-3">
                  <span className="flex-1 truncate font-semibold">{p.title}</span>
                  <span className="text-sm text-muted">♥ {num(p.likes)}<span className="mx-2 text-line">|</span>قراءات {num(p.views)}</span>
                  <Link href={`/poem/${p.id}`} target="_blank" className="text-sm text-sage-deep">عرض</Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">لا قصائد منشورة بعد.</p>}
        </section>
        <section className={panel}>
          <h2 className="mb-4 font-semibold">أحدث التعليقات</h2>
          {o.recent_comments.length ? (
            <div className="space-y-2">
              {o.recent_comments.map((c) => <CommentRow key={c.id} c={c} call={call} setPending={setPending} onRemoved={reload} refreshSite={refreshSite} />)}
            </div>
          ) : <p className="text-muted">لا تعليقات بعد.</p>}
        </section>
      </div>
    </>
  );
}

// ── القصائد ──
function PoemsTab({ call, go, refreshSite }: Ctx) {
  const { data: poems, setData, error } = useLoad(() => call<AdminPoem[]>('/api/admin/poems'), [call]);
  const [q, setQ] = useState('');
  const items = useMemo(() => {
    const n = norm(q.trim());
    return (poems || []).filter((p) => !n || norm(`${p.title} ${p.body} ${p.theme || ''}`).includes(n));
  }, [poems, q]);
  if (!poems) return <Loading error={error} />;
  return (
    <>
      <Head title={`القصائد (${num(poems.length)})`}>
        <input type="search" placeholder="ابحث…" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} w-56 !rounded-full !py-2`} />
        <button className={btnPrimary} onClick={() => go('edit')}>+ قصيدة جديدة</button>
      </Head>
      {items.length ? (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {items.map((p) => {
              const n = flatVerses(p.body, p.form).length;
              return (
                <motion.li key={p.id} layout exit={{ opacity: 0, x: 30 }} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-semibold">{p.title}</p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                      <span className={`rounded-full px-2 ${p.status === 'draft' ? 'bg-gold/15 text-gold' : 'bg-sage-soft text-sage-deep'}`}>{p.status === 'draft' ? 'مسودة' : 'منشورة'}</span>
                      <span>{countLabel(n, p.form === 'free')}</span>
                      {p.meter && <span>{p.meter}</span>}
                      {p.theme && <span>{p.theme}</span>}
                      <span>♥ {num(p.likes)}</span>
                      <span>تعليقات {num(p.comments)}</span>
                      <span>قراءات {num(p.views)}</span>
                      {p.sort !== 0 && <span>أولوية {num(p.sort)}</span>}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button className={btn} onClick={() => go('edit', p.id)}>تحرير</button>
                    {p.status === 'published' && <Link className={btn} href={`/poem/${p.id}`} target="_blank">عرض</Link>}
                    <button
                      className={btnDanger}
                      onClick={async () => {
                        if (!confirm(`حذف قصيدة «${p.title}» نهائيًا مع إعجاباتها وتعليقاتها؟`)) return;
                        try {
                          await call(`/api/admin/poems/${p.id}`, { method: 'DELETE' });
                          setData((ps) => (ps || []).filter((x) => x.id !== p.id));
                          refreshSite();
                          toast('حُذفت القصيدة');
                        } catch (e) { toast((e as Error).message); }
                      }}
                    >حذف</button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">{poems.length ? 'لا نتائج.' : 'لا قصائد بعد. ابدأ بإضافة أول قصيدة.'}</p>
      )}
    </>
  );
}

// ── المحرر ──
type Draft = { title: string; body: string; form: 'amudi' | 'free'; meter: string; rhyme: string; theme: string; intro: string; written_at: string; place: string; status: 'published' | 'draft'; sort: string };
const EMPTY: Draft = { title: '', body: '', form: 'amudi', meter: '', rhyme: '', theme: '', intro: '', written_at: '', place: '', status: 'published', sort: '0' };

function Editor({ call, go, dirty, refreshSite, id: initialId }: Ctx & { id: number | null }) {
  const [id, setId] = useState(initialId);
  const [d, setD] = useState<Draft | null>(initialId ? null : EMPTY);
  const [themes, setThemes] = useState<string[]>(THEMES);
  const [isDirty, setIsDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    call<AdminPoem[]>('/api/admin/poems').then((ps) => setThemes(Array.from(new Set([...THEMES, ...(ps.map((p) => p.theme).filter(Boolean) as string[])])))).catch(() => {});
    if (initialId)
      call<AdminPoem>(`/api/admin/poems/${initialId}`)
        .then((p) => setD({ title: p.title, body: p.body, form: p.form, meter: p.meter || '', rhyme: p.rhyme || '', theme: p.theme || '', intro: p.intro || '', written_at: p.written_at || '', place: p.place || '', status: p.status, sort: String(p.sort || 0) }))
        .catch((e) => toast((e as Error).message));
  }, [initialId, call]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => (x ? { ...x, [k]: v } : x));
    setIsDirty(true);
    dirty.current = true;
  };

  const save = useCallback(
    async (thenView = false) => {
      if (!d) return;
      setBusy(true);
      try {
        const r = id ? await call<{ id: number }>(`/api/admin/poems/${id}`, { method: 'PUT', body: d }) : await call<{ id: number }>('/api/admin/poems', { method: 'POST', body: d });
        setId(r.id);
        setIsDirty(false);
        dirty.current = false;
        refreshSite();
        toast(`حُفظت القصيدة، ${LIVE_NOTE}`);
        if (thenView && d.status === 'published') window.open(`/poem/${r.id}`, '_blank');
      } catch (e) {
        toast((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [d, id, call, dirty, refreshSite]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [save]);

  if (!d) return <Loading />;
  const amudiDetected = isAmudi(parsePoem(d.body, 'amudi'));
  const F = ({ label, children, full, help }: { label: string; children: React.ReactNode; full?: boolean; help?: string }) => (
    <label className={`block ${full ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs leading-6 text-muted">{help}</span>}
    </label>
  );

  return (
    <>
      <Head title={id ? 'تحرير قصيدة' : 'قصيدة جديدة'}>
        <button className={btn} onClick={() => go('poems')}>→ رجوع إلى القصائد</button>
      </Head>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div>
          <div className={`${panel} grid gap-4 sm:grid-cols-2`}>
            {F({ label: 'عنوان القصيدة', full: true, children: <input className={input} value={d.title} onChange={(e) => set('title', e.target.value)} maxLength={200} /> })}
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-2">الشكل</span>
              <div className="inline-flex rounded-xl border border-line bg-bg p-1">
                {(['amudi', 'free'] as const).map((f) => (
                  <button key={f} type="button" onClick={() => set('form', f)} className={`relative isolate rounded-lg px-4 py-1.5 text-sm font-medium ${d.form === f ? 'text-bg' : 'text-ink-2'}`}>
                    {d.form === f && <motion.span layoutId="form-seg" className="absolute inset-0 -z-10 rounded-lg bg-ink" />}
                    {f === 'amudi' ? 'عمودي' : 'تفعيلة / حر'}
                  </button>
                ))}
              </div>
            </div>
            {F({ label: 'البحر', children: <input className={input} list="meters" value={d.meter} onChange={(e) => set('meter', e.target.value)} placeholder="مثلًا: الكامل" /> })}
            {F({ label: 'القافية (حرف الرويّ)', help: 'تُستخرج تلقائيًا من النص؛ اكتبها هنا فقط إن أردت تصحيحها.', children: <input className={input} value={d.rhyme} onChange={(e) => set('rhyme', e.target.value)} placeholder={detectRhyme(d.body, d.form) || 'مثلًا: الراء'} /> })}
            {F({ label: 'الغرض', children: <input className={input} list="themes" value={d.theme} onChange={(e) => set('theme', e.target.value)} placeholder="مثلًا: حنين" /> })}
            {F({ label: 'أولوية الظهور', help: 'الرقم الأكبر يظهر أولًا. اتركه ٠ للترتيب حسب الأحدث.', children: <input className={input} type="number" step={1} value={d.sort} onChange={(e) => set('sort', e.target.value)} /> })}
            {F({
              label: 'نص القصيدة',
              full: true,
              help: 'كل بيت في سطر، وافصل بين الصدر والعجز بـ *** (أو |). اترك سطرًا فارغًا بين المقاطع.',
              children: (
                <textarea
                  className={`${input} min-h-[26rem] resize-y font-poem text-lg leading-9`}
                  value={d.body}
                  onChange={(e) => set('body', e.target.value)}
                  placeholder={'صدر البيت الأول   ***   عجز البيت الأول\nصدر البيت الثاني   ***   عجز البيت الثاني'}
                />
              ),
            })}
            {d.form === 'free' && amudiDetected && <p className="text-xs text-gold sm:col-span-2">لاحظتُ فواصل *** في النص؛ هل القصيدة عمودية؟</p>}
            {F({ label: 'تقديم أو مناسبة القصيدة (اختياري)', full: true, children: <textarea className={`${input} min-h-20 leading-8`} value={d.intro} onChange={(e) => set('intro', e.target.value)} /> })}
            {F({ label: 'مكان الكتابة', children: <input className={input} value={d.place} onChange={(e) => set('place', e.target.value)} placeholder="مثلًا: شانلي أورفا" /> })}
            {F({ label: 'تاريخ الكتابة', children: <input className={input} value={d.written_at} onChange={(e) => set('written_at', e.target.value)} placeholder="مثلًا: شتاء ٢٠٢٥" /> })}
            <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2">
              <input type="checkbox" className="size-4 accent-[var(--sage-deep)]" checked={d.status === 'published'} onChange={(e) => set('status', e.target.checked ? 'published' : 'draft')} />
              <span className="text-sm">منشورة (أزل العلامة لحفظها مسودة لا يراها الزوار)</span>
            </label>
            <datalist id="meters">{METERS.map((m) => <option key={m} value={m} />)}</datalist>
            <datalist id="themes">{themes.map((m) => <option key={m} value={m} />)}</datalist>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className={btnPrimary} disabled={busy} onClick={() => save()}>{busy ? 'يُحفظ…' : 'حفظ'}</button>
            <button className={btn} disabled={busy} onClick={() => save(true)}>حفظ ثم عرض</button>
            <AnimatePresence>{isDirty && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-gold">● تعديلات غير محفوظة</motion.span>}</AnimatePresence>
            <span className="ms-auto text-xs text-muted">اختصار الحفظ: Ctrl + S</span>
          </div>
        </div>
        <aside className={`${panel} lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-auto`}>
          <p className="mb-4 text-center text-xs text-muted">معاينة حيّة</p>
          <h2 className="mb-2 text-center text-2xl font-bold">{d.title || 'عنوان القصيدة'}</h2>
          {d.intro && <p className="mx-auto mb-5 max-w-md whitespace-pre-line text-center font-poem leading-8 text-ink-2">{d.intro}</p>}
          {d.body.trim() ? <div className="[--poem-scale:0.85]"><PoemText body={d.body} form={d.form} animate={false} /></div> : <p className="py-10 text-center text-muted">ستظهر القصيدة هنا كما يراها القارئ.</p>}
        </aside>
      </div>
    </>
  );
}

// ── التعليقات ──
function CommentRow({ c: initial, call, setPending, onRemoved, refreshSite }: { c: AdminComment; call: Ctx['call']; setPending: Ctx['setPending']; onRemoved?: () => void; refreshSite: () => void }) {
  const [c, setC] = useState(initial);
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <motion.div layout className="flex flex-wrap items-start gap-3 rounded-xl border border-line bg-bg px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          <b className="text-sm text-ink">{c.name}</b>
          <span>على «{c.title || 'قصيدة محذوفة'}»</span>
          <span>{ago(c.created_at)}</span>
          {!c.approved && <span className="rounded-full bg-heart/15 px-2 text-heart">بانتظار المراجعة</span>}
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-[0.95rem] leading-7 text-ink-2">{c.body}</p>
      </div>
      <div className="flex gap-1.5">
        <button
          className={btn}
          onClick={async () => {
            try {
              await call(`/api/admin/comments/${c.id}`, { method: 'PATCH', body: { approved: !c.approved } });
              setPending((n) => n + (c.approved ? 1 : -1));
              setC({ ...c, approved: c.approved ? 0 : 1 });
              refreshSite();
            } catch (e) { toast((e as Error).message); }
          }}
        >{c.approved ? 'إخفاء' : 'اعتماد'}</button>
        <button
          className={btnDanger}
          onClick={async () => {
            if (!confirm('حذف هذا التعليق؟')) return;
            try {
              await call(`/api/admin/comments/${c.id}`, { method: 'DELETE' });
              if (!c.approved) setPending((n) => n - 1);
              setGone(true);
              refreshSite();
              onRemoved?.();
            } catch (e) { toast((e as Error).message); }
          }}
        >حذف</button>
      </div>
    </motion.div>
  );
}

function CommentsTab({ call, setPending, refreshSite }: Ctx) {
  const [filter, setFilter] = useState<'all' | 'pending'>('all');
  const { data, error } = useLoad(() => call<AdminComment[]>(`/api/admin/comments${filter === 'pending' ? '?status=pending' : ''}`), [call, filter]);
  useEffect(() => { if (data && filter === 'all') setPending(data.filter((c) => !c.approved).length); }, [data, filter, setPending]);
  return (
    <>
      <Head title="التعليقات">
        <div className="inline-flex rounded-full border border-line bg-surface p-1">
          {(['all', 'pending'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`relative isolate rounded-full px-4 py-1.5 text-sm font-medium ${filter === f ? 'text-bg' : 'text-ink-2'}`}>
              {filter === f && <motion.span layoutId="cfilter" className="absolute inset-0 -z-10 rounded-full bg-ink" />}
              {f === 'all' ? 'الكل' : 'بانتظار المراجعة'}
            </button>
          ))}
        </div>
      </Head>
      {!data ? <Loading error={error} /> : data.length ? (
        <div className="space-y-2">{data.map((c) => <CommentRow key={c.id} c={c} call={call} setPending={setPending} refreshSite={refreshSite} />)}</div>
      ) : <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">لا تعليقات هنا.</p>}
    </>
  );
}

// ── الإعدادات ──
function SettingsTab({ call, dirty, refreshSite }: Ctx) {
  const { data, setData, error } = useLoad(() => call<Site>('/api/admin/settings'), [call]);
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} />;
  const set = (k: keyof Site, v: string) => {
    setData({ ...data, [k]: v });
    dirty.current = true;
  };
  const T = (k: keyof Site, label: string, o: { full?: boolean; area?: number; help?: string } = {}) => (
    <label className={`block ${o.full ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      {o.area ? (
        <textarea rows={o.area} className={`${input} leading-8`} value={data[k] || ''} onChange={(e) => set(k, e.target.value)} />
      ) : (
        <input className={input} value={data[k] || ''} onChange={(e) => set(k, e.target.value)} />
      )}
      {o.help && <span className="mt-1 block text-xs leading-6 text-muted">{o.help}</span>}
    </label>
  );
  const C = (k: keyof Site, label: string) => (
    <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2">
      <input type="checkbox" className="size-4 accent-[var(--sage-deep)]" checked={data[k] === '1'} onChange={(e) => set(k, e.target.checked ? '1' : '0')} />
      <span className="text-sm">{label}</span>
    </label>
  );
  return (
    <>
      <Head title="الإعدادات" />
      <div className="space-y-5">
        <section className={`${panel} grid gap-4 sm:grid-cols-2`}>
          <h2 className="font-semibold sm:col-span-2">الموقع</h2>
          {T('site_title', 'اسم الديوان')}
          {T('site_tagline', 'الوصف القصير')}
          {T('hero_verse', 'بيت الواجهة (اختياري)', { full: true, help: 'بصيغة: الصدر *** العجز. اتركه فارغًا ليُعرض كل يوم بيتٌ من الديوان تلقائيًا.' })}
          {T('footer_note', 'نص التذييل', { full: true })}
        </section>
        <section className={`${panel} grid gap-4 sm:grid-cols-2`}>
          <h2 className="font-semibold sm:col-span-2">الشاعر</h2>
          {T('poet_kunya', 'اللقب / الكنية')}
          {T('poet_short', 'الاسم المختصر')}
          {T('poet_name', 'الاسم الكامل', { full: true })}
          {T('poet_birth', 'المولد', { full: true })}
          {T('poet_study', 'الدراسة', { full: true })}
          {T('travels', 'البلاد التي زارها', { full: true, help: 'افصل بينها بفاصلة (،).' })}
          {T('about', 'نبذة «عن الشاعر»', { full: true, area: 9, help: 'اترك سطرًا فارغًا بين الفقرات.' })}
        </section>
        <section className={`${panel} grid gap-3 sm:grid-cols-2`}>
          <h2 className="font-semibold sm:col-span-2">التعليقات</h2>
          {C('comments_enabled', 'السماح بالتعليقات على القصائد')}
          {C('comments_moderation', 'مراجعة التعليقات قبل ظهورها')}
        </section>
        <button
          className={btnPrimary}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await call('/api/admin/settings', { method: 'PUT', body: data });
              dirty.current = false;
              refreshSite();
              toast(`حُفظت الإعدادات، ${LIVE_NOTE}`);
            } catch (e) { toast((e as Error).message); }
            finally { setBusy(false); }
          }}
        >{busy ? 'يُحفظ…' : 'حفظ الإعدادات'}</button>
      </div>
    </>
  );
}

// ── أدوات ──
type ImportPoem = Partial<Draft> & { title: string; body: string };
function parseImport(text: string): ImportPoem[] {
  const KEYS: Record<string, keyof Draft> = { 'البحر': 'meter', 'القافية': 'rhyme', 'الروي': 'rhyme', 'الغرض': 'theme', 'المكان': 'place', 'التاريخ': 'written_at', 'تقديم': 'intro', 'المناسبة': 'intro', 'الشكل': 'form' };
  return text.replace(/\r/g, '').split(/^\s*={3,}\s*$/m).map((block) => {
    const lines = block.split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    if (!lines.length) return null;
    const p: Record<string, string> = { title: lines.shift()!.replace(/^#+\s*/, '').trim(), status: 'published' };
    while (lines.length) {
      const m = lines[0].trim().match(/^(البحر|القافية|الروي|الغرض|المكان|التاريخ|تقديم|المناسبة|الشكل)\s*[:：]\s*(.*)$/);
      if (!m) break;
      p[KEYS[m[1]]] = m[2].trim();
      lines.shift();
    }
    p.body = lines.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
    p.form = p.form ? (/تفعيل|حر|نثر/.test(p.form) ? 'free' : 'amudi') : isAmudi(parsePoem(p.body, 'amudi')) ? 'amudi' : 'free';
    return p.title && p.body ? (p as unknown as ImportPoem) : null;
  }).filter(Boolean) as ImportPoem[];
}

function ToolsTab({ call, refreshSite, setToken }: Ctx) {
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseImport(text), [text]);
  const [pw, setPw] = useState({ cur: '', next: '', again: '' });
  const [busy, setBusy] = useState('');
  return (
    <>
      <Head title="أدوات" />
      <section className={`${panel} mb-5`}>
        <h2 className="font-semibold">استيراد عدة قصائد دفعة واحدة</h2>
        <p className="mt-1 text-sm leading-7 text-muted">افصل بين القصائد بسطر فيه ===. السطر الأول عنوان القصيدة، وبعده أسطر اختيارية للبحر والغرض والمكان والتاريخ، ثم النص:</p>
        <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-dashed border-line bg-bg p-4 font-poem leading-8 text-ink-2">{'عنوان القصيدة الأولى\nالبحر: الكامل\nالغرض: حنين\nصدر البيت   ***   عجز البيت\n===\nعنوان القصيدة الثانية\nالشكل: تفعيلة\nسطر أول\nسطر ثانٍ'}</pre>
        <textarea className={`${input} mt-4 min-h-64 font-poem text-lg leading-9`} placeholder="الصق القصائد هنا…" value={text} onChange={(e) => setText(e.target.value)} />
        {parsed.length > 0 && <p className="mt-2 text-sm text-ink-2">وُجدت {num(parsed.length)} قصيدة: {parsed.map((p) => `«${p.title}»`).join('، ')}</p>}
        <button
          className={`${btnPrimary} mt-4`}
          disabled={!parsed.length || busy === 'import'}
          onClick={async () => {
            if (!confirm(`استيراد ${parsed.length} قصيدة ونشرها؟`)) return;
            setBusy('import');
            try {
              const r = await call<{ imported: number }>('/api/admin/import', { method: 'POST', body: { poems: parsed } });
              setText('');
              refreshSite();
              toast(`استُوردت ${num(r.imported)} قصيدة، ${LIVE_NOTE}`);
            } catch (e) { toast((e as Error).message); }
            finally { setBusy(''); }
          }}
        >استيراد</button>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="mb-4 font-semibold">تغيير كلمة المرور</h2>
          <div className="space-y-3">
            <input className={input} type="password" placeholder="كلمة المرور الحالية" autoComplete="current-password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} />
            <input className={input} type="password" placeholder="الجديدة (٨ أحرف على الأقل)" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <input className={input} type="password" placeholder="أعد كتابة الجديدة" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
          </div>
          <button
            className={`${btnPrimary} mt-4`}
            disabled={busy === 'pw'}
            onClick={async () => {
              if (pw.next !== pw.again) return toast('كلمتا المرور الجديدتان غير متطابقتين');
              setBusy('pw');
              try {
                const r = await call<{ token: string }>('/api/admin/password', { method: 'POST', body: { current: pw.cur, next: pw.next } });
                setToken(r.token);
                setPw({ cur: '', next: '', again: '' });
                toast('تغيّرت كلمة المرور، وخرجت الأجهزة الأخرى');
              } catch (e) { toast((e as Error).message); }
              finally { setBusy(''); }
            }}
          >تغيير كلمة المرور</button>
        </section>
        <section className={panel}>
          <h2 className="mb-2 font-semibold">النسخ الاحتياطي</h2>
          <p className="mb-4 text-sm leading-7 text-muted">نزّل نسخة كاملة من القصائد والتعليقات والإعدادات، واحفظها عندك بين حين وآخر.</p>
          <button
            className={btn}
            onClick={async () => {
              try {
                const data = await call('/api/admin/export');
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
                a.download = `sifr-albarqaa-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
              } catch (e) { toast((e as Error).message); }
            }}
          >تنزيل نسخة احتياطية (JSON)</button>
        </section>
      </div>
    </>
  );
}
