// جلب البيانات من الواجهة البرمجية وقت بناء الموقع. أي خطأ يوقف البناء فيبقى الإصدار السابق منشورًا.
import 'server-only';
import type { Poem, PoemSummary, Site } from './types';

export const SITE_URL = (process.env.SITE_URL || 'https://sifr-albarqaa.altamohlab00200-147.workers.dev').replace(/\/$/, '');
export const API = (process.env.API_URL || SITE_URL).replace(/\/$/, '');

export const FALLBACK_SITE: Site = {
  site_title: 'سِفرُ البرقاء',
  site_tagline: 'ديوانُ الشاعر أبي البرقاء',
  poet_kunya: 'أبو البرقاء',
  poet_name: 'ميسرة سعيد فتحي عبدالقادر سالم العيساوي',
  poet_short: 'ميسرة العيساوي',
  poet_birth: 'وُلد في ٩ فبراير ٢٠٠٥م، بمحافظة المنوفية في مصر',
  poet_study: 'يدرس الهندسة في جامعة حرّان، بمدينة شانلي أورفا في تركيا',
  travels: 'مصر، الجزائر، المملكة العربية السعودية، ليبيا، تركيا، قطر، تونس',
  hero_verse: '',
  about: '',
  footer_note: 'جميع القصائد محفوظة الحقوق لشاعرها',
  comments_enabled: '1',
  comments_moderation: '0',
};

const memo = new Map<string, Promise<unknown>>();

async function fetchJson<T>(path: string): Promise<T | null> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(API + path, { headers: { accept: 'application/json' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`API ${res.status} ${path}`);
      return (await res.json()) as T;
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}

function get<T>(path: string): Promise<T | null> {
  if (!memo.has(path)) memo.set(path, fetchJson<T>(path));
  return memo.get(path) as Promise<T | null>;
}

export async function getSite(): Promise<Site> {
  return { ...FALLBACK_SITE, ...((await get<Site>('/api/site')) || {}) };
}

export async function getPoems(): Promise<PoemSummary[]> {
  return (await get<PoemSummary[]>('/api/poems')) || [];
}

export async function getPoem(id: number): Promise<Poem | null> {
  return get<Poem>(`/api/poems/${id}`);
}
