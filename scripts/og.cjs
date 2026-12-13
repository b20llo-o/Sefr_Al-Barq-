// يولّد صورة المشاركة og.png وأيقونة icon-180.png (يتطلب Playwright)
const { chromium } = require('playwright');
const path = require('path');
const pub = path.join(__dirname, '..', 'public');
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@700&display=block">';
const BOLT = '<svg viewBox="0 0 24 24"><path d="M13.2 2 5 13.4h5.6L9.4 22 19 9.8h-5.8L13.2 2Z" fill="#d9ac52"/></svg>';
const og = `<!doctype html><html dir="rtl"><head>${FONTS}<style>
body{margin:0;width:1200px;height:630px;display:grid;place-items:center;font-family:Amiri;color:#efe5d2;
background:radial-gradient(900px 500px at 80% 0%,#262b3a,transparent 70%),radial-gradient(700px 400px at 0% 100%,#2a2416,transparent 70%),#13151b}
.f{position:absolute;inset:28px;border:1.5px solid rgba(217,172,82,.35)}.f2{position:absolute;inset:38px;border:1px solid rgba(217,172,82,.15)}
.c{text-align:center}.o{display:flex;align-items:center;justify-content:center;gap:22px}.o i{width:120px;height:1.5px;background:linear-gradient(to left,transparent,#d9ac52)}.o i+svg+i{background:linear-gradient(to right,transparent,#d9ac52)}
svg{width:46px;height:46px;filter:drop-shadow(0 0 14px rgba(217,172,82,.55))}
h1{font-family:'Aref Ruqaa';font-size:150px;margin:10px 0 0;line-height:1.25}
p{font-size:40px;margin:4px 0 0;color:#cfc4b0}p b{color:#d9ac52}</style></head><body><div class="f"></div><div class="f2"></div>
<div class="c"><div class="o"><i></i>${BOLT}<i></i></div><h1>سِفرُ البرقاء</h1><p><b>أبو البرقاء</b> · ميسرة العيساوي</p></div></body></html>`;
const icon = `<!doctype html><html><head><style>body{margin:0;width:180px;height:180px;background:#1b1e27;display:grid;place-items:center}svg{width:120px;height:120px}</style></head><body>${BOLT}</body></html>`;
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await chromium.launch({ proxy });
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(og, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(pub, 'og.jpg'), type: 'jpeg', quality: 90 });
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(icon);
  await p.screenshot({ path: path.join(pub, 'icon-180.png') });
  await b.close();
})();
