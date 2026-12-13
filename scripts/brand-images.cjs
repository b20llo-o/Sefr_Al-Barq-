// يولّد صورة المشاركة (app/opengraph-image.jpg) وأيقونة آبل (app/apple-icon.png) بالشعار والألوان
// التشغيل: node scripts/brand-images.cjs (يتطلب Playwright)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const app = path.join(__dirname, '..', 'app');
const icon = fs.readFileSync(path.join(app, 'icon.svg'), 'utf8');
const P = {
  left: 'M32 21C26 16.5 17.5 15.5 9 17.5V47.5C17.5 45.5 26 46.5 32 51',
  right: 'M32 21C38 16.5 46.5 15.5 55 17.5V47.5C46.5 45.5 38 46.5 32 51',
  lines: 'M14 26c4-.8 8-.6 12 .8M14 32c4-.8 8-.6 12 .8M14 38c3-.6 6-.5 9 .4M50 26c-4-.8-8-.6-12 .8M50 32c-4-.8-8-.6-12 .8M50 38c-3-.6-6-.5-9 .4',
  bolt: 'M37 5 25.6 33h7.1L28.6 59 41 28.6h-7.3L37 5Z',
};
const mark = `<svg width="150" height="150" viewBox="0 0 64 64" fill="none" stroke-linejoin="round" stroke-linecap="round">
<path d="${P.left}" fill="#fffdf9" stroke="#2f3d4a" stroke-width="2.6"/><path d="${P.right}" fill="#fffdf9" stroke="#2f3d4a" stroke-width="2.6"/>
<path d="${P.lines}" stroke="#2f3d4a" stroke-opacity=".28" stroke-width="1.6"/><path d="${P.bolt}" fill="#b8975a" stroke="#fffdf9" stroke-width="1.6"/></svg>`;
const og = `<!doctype html><html dir="rtl"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@500;700&display=block"><style>
body{margin:0;width:1200px;height:630px;font-family:'IBM Plex Sans Arabic';color:#2f3d4a;display:flex;align-items:center;justify-content:center;gap:56px;
background:radial-gradient(700px 420px at 85% 0%,#e4e9e0,transparent 70%),radial-gradient(600px 380px at 0% 100%,#ebe2d2,transparent 70%),#f6f3ed}
.card{width:230px;height:230px;border-radius:56px;background:#fffdf9;border:1.5px solid #e5ded2;display:grid;place-items:center;box-shadow:0 30px 60px -30px rgba(47,61,74,.35)}
h1{font-size:104px;margin:0;line-height:1.15;font-weight:700;letter-spacing:-1px}p{margin:10px 0 0;font-size:36px;color:#5f7366;font-weight:500}
.f{position:absolute;inset:26px;border:1.5px solid rgba(143,156,139,.35);border-radius:28px}</style></head>
<body><div class="f"></div><div class="card">${mark}</div><div><h1>سِفرُ البرقاء</h1><p>ديوان الشاعر أبي البرقاء · ميسرة العيساوي</p></div></body></html>`;
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await chromium.launch({ proxy });
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(og, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(app, 'opengraph-image.jpg'), type: 'jpeg', quality: 90 });
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(`<body style="margin:0">${icon.replace('<svg ', '<svg width="180" height="180" ').replace('rx="15"', 'rx="0"')}</body>`);
  await p.screenshot({ path: path.join(app, 'apple-icon.png'), omitBackground: false });
  await b.close();
})();
