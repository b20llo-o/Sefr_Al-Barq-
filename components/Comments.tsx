'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { ago, fmtDate, num } from '@/lib/poem';
import type { Comment } from '@/lib/types';
import { toast } from './Toaster';

export default function Comments({ poemId, comments, onAdd }: { poemId: number; comments: Comment[]; onAdd: (c: Comment) => void }) {
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  useEffect(() => setName(localStorage.getItem('barq_name') || ''), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ comment: Comment; pending: boolean }>(`/api/poems/${poemId}/comments`, { method: 'POST', body: { name, body, website: hp } });
      localStorage.setItem('barq_name', name.trim());
      setBody('');
      if (r.pending) return toast('وصل تعليقك، وسيظهر بعد المراجعة');
      onAdd(r.comment);
      setFresh(r.comment.id);
      toast('شكرًا لتعليقك');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = 'w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none transition-[border-color,box-shadow] placeholder:text-muted/80 focus:border-sage focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--sage)_16%,transparent)]';

  return (
    <section id="comments" className="no-print mx-auto mt-20 max-w-3xl">
      <h2 className="mb-6 flex items-baseline gap-2 text-2xl font-bold">
        التعليقات {comments.length > 0 && <span className="text-base font-normal text-muted">({num(comments.length)})</span>}
      </h2>
      <form onSubmit={submit} className="mb-8 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <input className={field} placeholder="اسمك" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoComplete="name" aria-label="اسمك" />
        <textarea className={`${field} mt-3 min-h-28 resize-y leading-8`} placeholder="اكتب تعليقك على القصيدة…" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} required aria-label="تعليقك" />
        <input className="absolute -z-10 h-px w-px overflow-hidden opacity-0" tabIndex={-1} autoComplete="off" aria-hidden value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
        <div className="mt-3 flex items-center justify-between gap-4">
          <small className="text-muted">كن لطيفًا؛ فالكلمة الطيبة صدقة.</small>
          <motion.button whileTap={{ scale: 0.96 }} type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bg transition-opacity disabled:opacity-60">
            {busy ? 'يُرسَل…' : 'أرسل التعليق'}
          </motion.button>
        </div>
      </form>
      {comments.length === 0 ? (
        <p className="py-6 text-center text-muted">لا تعليقات بعد، كن أول من يكتب عن هذه القصيدة.</p>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {comments.map((c) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className={`rounded-2xl border p-4 transition-colors sm:p-5 ${fresh === c.id ? 'border-sage bg-sage-soft/50' : 'border-line/80 bg-surface/60'}`}
              >
                <div className="mb-1.5 flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sage-soft font-semibold text-sage-deep">{c.name.trim()[0] || '؟'}</span>
                  <span className="font-semibold">{c.name}</span>
                  <time className="ms-auto text-xs text-muted" dateTime={c.created_at} title={fmtDate(c.created_at)} suppressHydrationWarning>
                    {ago(c.created_at)}
                  </time>
                </div>
                <p className="whitespace-pre-line break-words leading-8 text-ink-2">{c.body}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
