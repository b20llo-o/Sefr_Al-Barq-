'use client';
// قائمة القصائد الحيّة: تبدأ بما بُني مع الصفحة، ثم تُستبدل بأحدث نسخة من الواجهة البرمجية
import { useEffect, useState } from 'react';
import type { PoemSummary } from './types';

let pending: Promise<PoemSummary[]> | null = null;
let cached: { at: number; list: PoemSummary[] } | null = null;

function load() {
  if (cached && Date.now() - cached.at < 30_000) return Promise.resolve(cached.list);
  pending ??= fetch('/api/poems', { cache: 'no-store' })
    .then((r) => (r.ok ? (r.json() as Promise<PoemSummary[]>) : Promise.reject()))
    .then((list) => ((cached = { at: Date.now(), list }), list))
    .finally(() => (pending = null));
  return pending;
}

export function useLivePoems(initial: PoemSummary[]) {
  const [poems, setPoems] = useState(cached?.list ?? initial);
  useEffect(() => {
    let on = true;
    load().then((l) => on && setPoems(l)).catch(() => {});
    return () => { on = false; };
  }, []);
  return poems;
}
