// يرسم بطاقة صورة للأبيات المختارة (للمشاركة في الحالات ووسائل التواصل)
import { LOGO_PATHS } from './Logo';
import type { Verse } from '@/lib/poem';

export const CARD_THEMES = {
  ivory: { label: 'عاجي', bg: '#f6f3ed', bg2: '#ebe4d6', ink: '#2f3d4a', soft: '#7d8994', gold: '#b8975a', page: '#fffdf9' },
  sage: { label: 'مريمية', bg: '#e4e9e0', bg2: '#d3dccd', ink: '#2f3d4a', soft: '#5f7366', gold: '#a8874c', page: '#f3f5f0' },
  slate: { label: 'أزرق رمادي', bg: '#2f3d4a', bg2: '#3c4c5b', ink: '#f6f3ed', soft: '#b8c2ce', gold: '#d2b47a', page: '#2f3d4a' },
  night: { label: 'ليل', bg: '#14191f', bg2: '#1f2731', ink: '#e8e4dc', soft: '#8d99a5', gold: '#d2b47a', page: '#14191f' },
} as const;
export type CardTheme = keyof typeof CARD_THEMES;

export async function drawVerseCard(opts: { verses: Verse[]; title: string; kunya: string; site: string; theme: CardTheme }) {
  const t = CARD_THEMES[opts.theme];
  const root = getComputedStyle(document.documentElement);
  const poemFont = root.getPropertyValue('--font-naskh').trim() || 'serif';
  const uiFont = root.getPropertyValue('--font-plex').trim() || 'sans-serif';
  try {
    await Promise.all([document.fonts.load(`500 60px ${poemFont}`), document.fonts.load(`700 40px ${uiFont}`)]);
  } catch {}

  const W = 1080;
  const pad = 120;
  const lines: (string | null)[] = [];
  opts.verses.forEach((v, i) => {
    if (i) lines.push(null);
    lines.push(v.a);
    if (v.b) lines.push(v.b);
  });

  const probe = document.createElement('canvas').getContext('2d')!;
  let size = 66;
  for (const l of lines) {
    if (!l) continue;
    while (size > 32) {
      probe.font = `500 ${size}px ${poemFont}`;
      if (probe.measureText(l).width <= W - pad * 2) break;
      size -= 2;
    }
  }
  const lh = size * 1.9;
  const gap = size * 0.85;
  const textH = lines.reduce<number>((h, l) => h + (l ? lh : gap), 0);
  const H = Math.max(1080, Math.round(textH + 620));

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.direction = 'rtl';

  const g = ctx.createRadialGradient(W * 0.85, 0, 40, W * 0.6, H * 0.45, H);
  g.addColorStop(0, t.bg2);
  g.addColorStop(1, t.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // إطار رقيق
  ctx.strokeStyle = t.soft;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  roundRect(ctx, 48, 48, W - 96, H - 96, 36);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // الشعار
  const top = (H - textH) / 2 - 150;
  ctx.save();
  ctx.translate(W / 2 - 48, top);
  ctx.scale(1.5, 1.5);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = t.page;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 2.6;
  for (const d of [LOGO_PATHS.left, LOGO_PATHS.right]) {
    const p = new Path2D(d);
    ctx.fill(p);
    ctx.stroke(p);
  }
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.6;
  ctx.stroke(new Path2D(LOGO_PATHS.lines));
  ctx.globalAlpha = 1;
  ctx.fillStyle = t.gold;
  ctx.strokeStyle = t.page;
  ctx.lineWidth = 1.6;
  const bolt = new Path2D(LOGO_PATHS.bolt);
  ctx.fill(bolt);
  ctx.stroke(bolt);
  ctx.restore();

  // الأبيات
  ctx.fillStyle = t.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${size}px ${poemFont}`;
  let y = (H - textH) / 2 - 10;
  for (const l of lines) {
    if (!l) {
      y += gap;
      continue;
    }
    ctx.fillText(l, W / 2, y + lh / 2);
    y += lh;
  }

  // التوقيع
  y += 60;
  ctx.strokeStyle = t.gold;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 40, y);
  ctx.lineTo(W / 2 + 40, y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = t.ink;
  ctx.font = `700 40px ${uiFont}`;
  ctx.fillText(opts.kunya, W / 2, y + 56);
  ctx.fillStyle = t.soft;
  ctx.font = `400 28px ${uiFont}`;
  ctx.fillText(`من قصيدة «${opts.title}»`, W / 2, y + 108);
  ctx.font = `500 24px ${uiFont}`;
  ctx.globalAlpha = 0.85;
  ctx.fillText(opts.site, W / 2, H - 96);
  ctx.globalAlpha = 1;
  return c;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
