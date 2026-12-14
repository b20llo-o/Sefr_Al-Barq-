// أدوات القصيدة: تحليل الصدر والعجز، والبحث، والأرقام العربية

export type Verse = { a: string; b?: string };

// فواصل الصدر والعجز: *** أو ** أو | أو مسافة جدولة أو ثلاث مسافات فأكثر
const SEP = /\s*(?:\*{2,}|\||\t+| {3,})\s*/;

export function parsePoem(body: string | null | undefined, form?: string): Verse[][] {
  const stanzas: Verse[][] = [[]];
  for (const raw of String(body || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    const cur = stanzas[stanzas.length - 1];
    if (!line) {
      if (cur.length) stanzas.push([]);
      continue;
    }
    if (form === 'free') {
      cur.push({ a: line });
      continue;
    }
    const parts = line.split(SEP).filter(Boolean);
    cur.push(parts.length >= 2 ? { a: parts[0], b: parts.slice(1).join(' ') } : { a: parts[0] || line });
  }
  return stanzas.filter((s) => s.length);
}

export const flatVerses = (body: string | null | undefined, form?: string) => parsePoem(body, form).flat();

export const isAmudi = (stanzas: Verse[][]) => stanzas.some((s) => s.some((v) => v.b));

export const verseText = (v: Verse) => (v.b ? `${v.a}   ***   ${v.b}` : v.a);

export function norm(s: string | null | undefined) {
  return String(s || '')
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase();
}

export const num = (n: number | null | undefined) => Number(n || 0).toLocaleString('ar-EG');

export function countLabel(n: number, free?: boolean) {
  const unit = free ? ['سطر', 'سطران', 'أسطر', 'سطرًا'] : ['بيت', 'بيتان', 'أبيات', 'بيتًا'];
  if (n === 1) return `${unit[0]} واحد`;
  if (n === 2) return unit[1];
  if (n >= 3 && n <= 10) return `${num(n)} ${unit[2]}`;
  return `${num(n)} ${unit[3]}`;
}

function toDate(iso: string) {
  const s = String(iso).replace(' ', 'T');
  return new Date(/Z|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z');
}

export function ago(iso: string) {
  const sec = (toDate(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  for (const [u, s] of units) if (Math.abs(sec) >= s) return rtf.format(Math.round(sec / s), u);
  return 'الآن';
}

export const fmtDate = (iso: string) =>
  toDate(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

export const splitList = (s: string | null | undefined) =>
  String(s || '').split(/[،,]/).map((x) => x.trim()).filter(Boolean);

export const paragraphs = (s: string | null | undefined) =>
  String(s || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);

// الكنية مجرورة بعد حرف جر أو مضاف: «أبو البرقاء» ← «أبي البرقاء»
export const kunyaGen = (k: string) => k.replace(/^(أبو|أبا)(\s)/, 'أبي$2');

// ── القافية ──
// يُستخرج حرف الرويّ من آخر كلمة في كل عجز: تُحذف ألف الإطلاق، وهاء الوصل بعد متحرك،
// وياء الإشباع بعد كسر وواوه بعد ضم، ثم يُؤخذ الحرف الأكثر تكرارًا.
const LETTER_NAMES: Record<string, string> = {
  ء: 'الهمزة', ا: 'الألف', ب: 'الباء', ت: 'التاء', ث: 'الثاء', ج: 'الجيم', ح: 'الحاء', خ: 'الخاء', د: 'الدال', ذ: 'الذال',
  ر: 'الراء', ز: 'الزاي', س: 'السين', ش: 'الشين', ص: 'الصاد', ض: 'الضاد', ط: 'الطاء', ظ: 'الظاء', ع: 'العين', غ: 'الغين',
  ف: 'الفاء', ق: 'القاف', ك: 'الكاف', ل: 'اللام', م: 'الميم', ن: 'النون', ه: 'الهاء', و: 'الواو', ي: 'الياء',
};
const VOWEL = /[ً-ِ]/; // فتح وضم وكسر وتنوين
const MADD = 'اوي';

function rawiOf(line: string): string | null {
  const word = line.trim().split(/\s+/).pop() || '';
  const s = word.replace(/ـ/g, '').replace(/[^ء-غف-يً-ٰٟ]/g, '');
  const t: { c: string; m: string }[] = [];
  for (const ch of s) {
    if (/[ً-ٰٟ]/.test(ch)) { if (t.length) t[t.length - 1].m += ch; }
    else t.push({ c: ch, m: '' });
  }
  const marked = t.some((x) => x.m);
  const last = () => t[t.length - 1];
  const prev = () => t[t.length - 2];
  if (t.length > 1 && 'اى'.includes(last().c)) t.pop();
  if (t.length > 1 && 'هة'.includes(last().c)) {
    const p = prev();
    const pMadd = MADD.includes(p.c) && !VOWEL.test(p.m);
    if (pMadd || p.m.includes('ْ')) return 'ه';
    if (VOWEL.test(p.m) || !marked) t.pop();
  }
  if (t.length > 1 && 'يو'.includes(last().c) && !VOWEL.test(last().m)) {
    const p = prev();
    const kasra = last().c === 'ي' ? 'ِ' : 'ُ';
    if (p.m.includes(kasra) || (!marked && !MADD.includes(p.c))) t.pop();
  }
  const c = t.length ? last().c : '';
  return c ? c.replace(/[أإآؤئ]/, 'ء').replace('ة', 'ه').replace('ى', 'ا') : null;
}

// اسم حرف الرويّ، مثل «الراء»، أو null إن لم يتبيّن
export function detectRhyme(body: string | null | undefined, form?: string): string | null {
  if (form === 'free') return null;
  const ends = flatVerses(body, form).map((v) => rawiOf(v.b || v.a)).filter(Boolean) as string[];
  if (ends.length < 2) return null;
  const counts = new Map<string, number>();
  for (const e of ends) counts.set(e, (counts.get(e) || 0) + 1);
  const [top, n] = [...counts].sort((x, y) => y[1] - x[1])[0];
  return n / ends.length >= 0.6 ? LETTER_NAMES[top] || null : null;
}

// القافية المُدخلة يدويًا: حرف مفرد يُكتب باسمه («ر» ← «الراء»)، وإلا تُستخرج من النص
export function rhymeOf(p: { body: string; form: string; rhyme?: string | null }) {
  const r = String(p.rhyme || '').trim();
  if (!r) return detectRhyme(p.body, p.form);
  const one = r.replace(/[ً-ْ]/g, '');
  return one.length === 1 ? LETTER_NAMES[one.replace(/[أإآؤئ]/, 'ء')] || r : r;
}

// «من ٣٩ بيتًا»: العدد مع المعدود مجرورًا
function countGen(n: number, free?: boolean) {
  const u = free ? ['سطر واحد', 'سطرين', 'أسطر', 'سطرًا', 'سطر'] : ['بيت واحد', 'بيتين', 'أبيات', 'بيتًا', 'بيت'];
  if (n === 1) return u[0];
  if (n === 2) return u[1];
  const r = n % 100;
  if (n >= 100 && r === 0) return `${num(n)} ${u[4]}`;
  if (r >= 3 && r <= 10) return `${num(n)} ${u[2]}`;
  return `${num(n)} ${u[3]}`;
}

export const meterName = (m: string | null | undefined) => String(m || '').replace(/^بحر\s*/, '').trim();

// نبذة بسيطة: «قصيدة من ٣٩ بيتًا على بحر الكامل، قافيتها الراء.»
export function poemSummary(p: { body: string; form: string; meter?: string | null; rhyme?: string | null }) {
  const free = p.form === 'free';
  const n = flatVerses(p.body, p.form).length;
  const meter = meterName(p.meter);
  const rhyme = rhymeOf(p);
  let s = `${free ? 'قصيدة تفعيلة' : 'قصيدة'} من ${countGen(n, free)}`;
  if (meter) s += ` على بحر ${meter}`;
  if (rhyme) s += `، قافيتها ${rhyme}`;
  return s + '.';
}
