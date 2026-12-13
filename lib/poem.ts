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
