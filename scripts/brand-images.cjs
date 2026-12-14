// يولّد من صورة الشاعر (public/poet.jpg): أيقونة الموقع (app/icon.png)، وأيقونة آبل (app/apple-icon.png)،
// وصورة المشاركة (app/opengraph-image.jpg).
// التشغيل: node scripts/brand-images.cjs (يتطلب Playwright)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const app = path.join(root, 'app');
const photo = `data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'public', 'poet.jpg')).toString('base64')}`;
const og = `<!doctype html><html dir="rtl"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@500;700&display=block"><style>
body{margin:0;width:1200px;height:630px;font-family:'IBM Plex Sans Arabic';color:#2f3d4a;display:flex;align-items:center;justify-content:center;gap:64px;
background:radial-gradient(700px 420px at 85% 0%,#e4e9e0,transparent 70%),radial-gradient(600px 380px at 0% 100%,#ebe2d2,transparent 70%),#f6f3ed}
.ph{width:250px;height:250px;border-radius:50%;padding:12px;border:2px solid #b8975a;box-shadow:0 30px 60px -30px rgba(47,61,74,.45)}
.ph img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
h1{font-size:104px;margin:0;line-height:1.15;font-weight:700;letter-spacing:-1px}p{margin:10px 0 0;font-size:36px;color:#5f7366;font-weight:500}
.f{position:absolute;inset:26px;border:1.5px solid rgba(143,156,139,.35);border-radius:28px}</style></head>
<body><div class="f"></div><div class="ph"><img src="${photo}"></div><div><h1>سِفرُ البرقاء</h1><p>ديوان الشاعر أبي البرقاء — ميسرة العيساوي</p></div></body></html>`;
const square = (s, round) =>
  `<body style="margin:0;background:transparent"><img src="${photo}" style="display:block;width:${s}px;height:${s}px;object-fit:cover;${round ? 'border-radius:50%' : ''}"></body>`;
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const b = await chromium.launch({ proxy });
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(og, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(app, 'opengraph-image.jpg'), type: 'jpeg', quality: 90 });
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(square(180, false));
  await p.screenshot({ path: path.join(app, 'apple-icon.png') });
  await p.setViewportSize({ width: 192, height: 192 });
  await p.setContent(square(192, true));
  await p.screenshot({ path: path.join(app, 'icon.png'), omitBackground: true });
  await b.close();
})();
