// سِفرُ البرقاء — Cloudflare Worker
// يخدم صفحات الموقع (Next.js مبنيّ مسبقًا في out/) والواجهة البرمجية /api/* من قاعدة D1.
// بعد أي تعديل من لوحة الإدارة يطلب إعادة بناء الموقع عبر Workers Builds (DEPLOY_HOOK_URL).

const DEFAULTS = {
  site_title: 'سِفرُ البرقاء',
  site_tagline: 'ديوانُ الشاعر أبي البرقاء',
  poet_kunya: 'أبو البرقاء',
  poet_name: 'ميسرة سعيد فتحي عبدالقادر سالم العيساوي',
  poet_short: 'ميسرة العيساوي',
  poet_birth: 'وُلد في ٩ فبراير ٢٠٠٥م، بمحافظة المنوفية في مصر',
  poet_study: 'يدرس الهندسة في جامعة حرّان، بمدينة شانلي أورفا في تركيا',
  travels: 'مصر، الجزائر، المملكة العربية السعودية، ليبيا، تركيا، قطر، تونس',
  hero_verse: '',
  about:
    'أبو البرقاء، هو الشاعر ميسرة سعيد فتحي عبدالقادر سالم العيساوي، وُلد في التاسع من فبراير سنة ٢٠٠٥م بمحافظة المنوفية في مصر.\n\n' +
    'حمل القصيدة معه حيث سار؛ فتنقّل بين الجزائر والمملكة العربية السعودية وليبيا وتركيا وقطر وتونس.\n\n' +
    'يدرس الهندسة في جامعة حرّان بمدينة شانلي أورفا في تركيا، جامعًا بين دقّة المهندس ووجدان الشاعر.\n\n' +
    'وهذا «سِفرُ البرقاء»: ديوانه المفتوح، تُضاف إليه القصائد تباعًا.',
  footer_note: 'جميع القصائد محفوظة الحقوق لشاعرها',
  comments_enabled: '1',
  comments_moderation: '0',
};
const PUBLIC_KEYS = Object.keys(DEFAULTS);

const enc = (s) => new TextEncoder().encode(s);
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const fail = (error, status = 400) => json({ error }, status);

export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      console.error(e && e.stack ? e.stack : e);
      return fail('حدث خطأ غير متوقع، حاول مرة أخرى', 500);
    }
  },
  // كل دقيقتين: إن بقي تعديل لم يُنشر بعد، تُطلب إعادة البناء. وكل ليلة: تحديث «بيت اليوم» والأرقام.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(event.cron === '*/2 * * * *' ? flushBuild(env) : requestBuild(env, true));
  },
};

// ───────────────────────── التوجيه ─────────────────────────

async function handle(req, env, ctx) {
  const url = new URL(req.url);
  let path = url.pathname;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  if (path.startsWith('/api/')) {
    const res = await api(req, env, url, path, ctx);
    res.headers.set('x-content-type-options', 'nosniff');
    return res;
  }
  // الصفحات الثابتة يخدمها Cloudflare مباشرة؛ يصل إلى هنا ما لم يُعثر عليه.
  if (!env.ASSETS) return new Response('الموقع قيد التحديث، عُد بعد قليل.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' } });
  // قصيدة أُضيفت بعد آخر بناء: تُعرض بصفحة تجلب نصّها مباشرة حتى يكتمل البناء التالي
  // (ومعها ملفات التنقّل داخل الموقع التي يطلبها Next.js لتلك الصفحة)
  const live = url.pathname.match(/^\/poem\/\d+(\.txt|\/.+)?\/?$/);
  if (live && (req.method === 'GET' || req.method === 'HEAD')) {
    const shell = await env.ASSETS.fetch(new URL('/poem/0' + (live[1] || '') + url.search, url));
    if (shell.ok) return new Response(shell.body, { status: 200, headers: shell.headers });
  }
  const nf = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(nf.body, { status: 404, headers: nf.headers });
}

// ───────────────────────── إعادة بناء الموقع ─────────────────────────

const BUILD_GAP = 110 * 1000;

async function triggerBuild(env) {
  if (!env.DEPLOY_HOOK_URL) return false;
  const r = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
  if (!r.ok) console.error('deploy hook', r.status, await r.text());
  return r.ok;
}

// يُستدعى بعد كل تعديل: يبني فورًا، أو يؤجّل إن كان بناءٌ قد طُلب قبل لحظات
async function requestBuild(env, force = false) {
  const now = Date.now();
  const last = Number((await getSetting(env, '_build_at')) || 0);
  if (!force && now - last < BUILD_GAP) {
    await setSetting(env, '_build_pending', now).run();
    return;
  }
  await env.DB.batch([setSetting(env, '_build_at', now), setSetting(env, '_build_pending', 0)]);
  await triggerBuild(env);
}

async function flushBuild(env) {
  const pending = Number((await getSetting(env, '_build_pending')) || 0);
  if (pending) await requestBuild(env);
}

// ───────────────────────── أدوات ─────────────────────────

async function getSettings(env) {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
  const s = { ...DEFAULTS };
  for (const r of results) s[r.key] = r.value;
  return s;
}
async function getSetting(env, key) {
  const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  return r ? r.value : null;
}
const setSetting = (env, key, value) =>
  env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(
    key,
    String(value)
  );

const b64u = (buf) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function sha256(s) {
  return b64u(await crypto.subtle.digest('SHA-256', enc(s)));
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc(data)));
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function pbkdf2(password, salt, iter = 100000) {
  const key = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return b64u(bits);
}
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$100000$${b64u(salt)}$${await pbkdf2(password, salt)}`;
}
async function verifyPassword(env, password) {
  const stored = await getSetting(env, 'pw_hash');
  if (stored) {
    const [, iter, salt, hash] = stored.split('$');
    return safeEqual(await pbkdf2(password, unb64u(salt), Number(iter)), hash);
  }
  if (!env.ADMIN_PASSWORD) return false;
  return safeEqual(await sha256(password), await sha256(env.ADMIN_PASSWORD));
}

async function makeToken(env) {
  const v = (await getSetting(env, 'pw_ver')) || '0';
  const payload = b64u(enc(JSON.stringify({ exp: Date.now() + 30 * 864e5, v })));
  return `${payload}.${await hmac(env.SESSION_SECRET, payload)}`;
}
async function isAdmin(req, env) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [payload, sig] = token.split('.');
  if (!payload || !sig || !env.SESSION_SECRET) return false;
  if (!safeEqual(await hmac(env.SESSION_SECRET, payload), sig)) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(unb64u(payload)));
    if (data.exp < Date.now()) return false;
    return String(data.v) === ((await getSetting(env, 'pw_ver')) || '0');
  } catch {
    return false;
  }
}

// عنوان الزائر: يمرّره Vercel في x-forwarded-for، وإلا فعنوان الاتصال المباشر
function clientIp(req) {
  const fwd = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return fwd || req.headers.get('cf-connecting-ip') || 'x';
}
const ipHash = async (req, env) => (await sha256(clientIp(req) + (env.SESSION_SECRET || ''))).slice(0, 22);

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
const clean = (s, max) =>
  String(s ?? '')
    .replace(/\r/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

// ───────────────────────── الواجهة البرمجية ─────────────────────────

const LIST_SQL = `
  SELECT p.id, p.title, p.body, p.form, p.meter, p.rhyme, p.theme, p.written_at, p.place, p.views, p.status, p.sort,
         p.created_at, p.updated_at,
         (SELECT COUNT(*) FROM likes l WHERE l.poem_id = p.id) AS likes,
         (SELECT COUNT(*) FROM comments c WHERE c.poem_id = p.id AND c.approved = 1) AS comments
  FROM poems p`;
// القصيدة الواحدة تحمل تقديمها أيضًا
const POEM_SQL = LIST_SQL.replace('p.theme,', 'p.theme, p.intro,');

async function api(req, env, url, path, ctx) {
  const method = req.method;
  let m;

  // ── عام ──
  if (path === '/api/site' && method === 'GET') {
    const s = await getSettings(env);
    const pub = {};
    for (const k of PUBLIC_KEYS) pub[k] = s[k];
    return json(pub);
  }

  if (path === '/api/poems' && method === 'GET') {
    const { results } = await env.DB.prepare(`${LIST_SQL} WHERE p.status = 'published' ORDER BY p.sort DESC, p.id DESC`).all();
    return json(results.map(({ status, sort, created_at, updated_at, ...r }) => r));
  }

  if ((m = path.match(/^\/api\/poems\/(\d+)$/)) && method === 'GET') {
    const id = Number(m[1]);
    const cid = clean(url.searchParams.get('cid'), 64);
    const poem = await env.DB.prepare(`${POEM_SQL} WHERE p.id = ? AND p.status = 'published'`).bind(id).first();
    if (!poem) return fail('القصيدة غير موجودة', 404);
    const [order, comments, liked] = await env.DB.batch([
      env.DB.prepare("SELECT id, title FROM poems WHERE status = 'published' ORDER BY sort DESC, id DESC"),
      env.DB.prepare('SELECT id, name, body, created_at FROM comments WHERE poem_id = ? AND approved = 1 ORDER BY id').bind(id),
      env.DB.prepare('SELECT 1 AS x FROM likes WHERE poem_id = ? AND client_id = ?').bind(id, cid || '-'),
    ]);
    const list = order.results;
    const i = list.findIndex((p) => p.id === id);
    const { status, sort, created_at, updated_at, ...pub } = poem;
    return json({
      ...pub,
      liked: liked.results.length > 0,
      comment_list: comments.results,
      prev: list[i - 1] || null, // الأحدث (السابقة في الفهرس)
      next: list[i + 1] || null,
    });
  }

  if ((m = path.match(/^\/api\/poems\/(\d+)\/view$/)) && method === 'POST') {
    await env.DB.prepare("UPDATE poems SET views = views + 1 WHERE id = ? AND status = 'published'").bind(Number(m[1])).run();
    return json({ ok: true });
  }

  if ((m = path.match(/^\/api\/poems\/(\d+)\/like$/)) && method === 'POST') {
    const id = Number(m[1]);
    const body = await readJson(req);
    const cid = clean(body.cid, 64);
    if (cid.length < 8) return fail('معرّف غير صالح');
    const exists = await env.DB.prepare("SELECT 1 FROM poems WHERE id = ? AND status = 'published'").bind(id).first();
    if (!exists) return fail('القصيدة غير موجودة', 404);
    const want = body.like !== false;
    await env.DB.prepare(
      want ? 'INSERT OR IGNORE INTO likes (poem_id, client_id) VALUES (?, ?)' : 'DELETE FROM likes WHERE poem_id = ? AND client_id = ?'
    )
      .bind(id, cid)
      .run();
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM likes WHERE poem_id = ?').bind(id).first();
    return json({ liked: want, likes: c.n });
  }

  if ((m = path.match(/^\/api\/poems\/(\d+)\/comments$/)) && method === 'POST') {
    const id = Number(m[1]);
    const body = await readJson(req);
    if (body.website) return json({ ok: true, pending: true }); // فخّ للروبوتات
    const s = await getSettings(env);
    if (s.comments_enabled !== '1') return fail('التعليقات مغلقة حاليًا', 403);
    const name = clean(body.name, 60);
    const text = clean(body.body, 2000).replace(/\n{3,}/g, '\n\n');
    if (name.length < 2) return fail('اكتب اسمك من فضلك');
    if (text.length < 2) return fail('اكتب تعليقك من فضلك');
    const exists = await env.DB.prepare("SELECT 1 FROM poems WHERE id = ? AND status = 'published'").bind(id).first();
    if (!exists) return fail('القصيدة غير موجودة', 404);
    const ip = await ipHash(req, env);
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM comments WHERE ip_hash = ? AND created_at > datetime('now', '-10 minutes')"
    )
      .bind(ip)
      .first();
    if (recent.n >= 5) return fail('تمهّل قليلًا، ثم علّق مرة أخرى', 429);
    const approved = s.comments_moderation === '1' ? 0 : 1;
    const row = await env.DB.prepare(
      'INSERT INTO comments (poem_id, name, body, approved, ip_hash) VALUES (?, ?, ?, ?, ?) RETURNING id, name, body, created_at'
    )
      .bind(id, name, text, approved, ip)
      .first();
    return json({ comment: row, pending: !approved });
  }

  // ── الإدارة ──
  if (path === '/api/admin/login' && method === 'POST') {
    const ip = await ipHash(req, env);
    const since = Date.now() - 15 * 60 * 1000;
    const tries = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND at > ?').bind(ip, since).first();
    if (tries.n >= 8) return fail('محاولات كثيرة، انتظر ربع ساعة ثم حاول', 429);
    const { password } = await readJson(req);
    if (!password || !(await verifyPassword(env, String(password)))) {
      await env.DB.batch([
        env.DB.prepare('INSERT INTO login_attempts (ip_hash, at) VALUES (?, ?)').bind(ip, Date.now()),
        env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(Date.now() - 864e5),
      ]);
      return fail('كلمة المرور غير صحيحة', 401);
    }
    await env.DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ip).run();
    return json({ token: await makeToken(env) });
  }

  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(req, env))) return fail('انتهت الجلسة، سجّل الدخول من جديد', 401);
    const res = await adminApi(req, env, path, method, url);
    // تعديل يغيّر ما يراه الزوار: يُعاد بناء الموقع
    if (res.ok && method !== 'GET' && /^\/api\/admin\/(poems|import|settings)/.test(path)) ctx.waitUntil(requestBuild(env));
    return res;
  }

  return fail('غير موجود', 404);
}

const POEM_FIELDS = {
  title: 200,
  body: 60000,
  form: 10,
  meter: 60,
  rhyme: 40,
  theme: 60,
  intro: 4000,
  written_at: 80,
  place: 120,
  status: 12,
};
function poemInput(b) {
  const p = {};
  for (const [k, max] of Object.entries(POEM_FIELDS)) p[k] = clean(b[k], max);
  p.form = p.form === 'free' ? 'free' : 'amudi';
  p.status = p.status === 'draft' ? 'draft' : 'published';
  p.sort = Number.isFinite(Number(b.sort)) ? Math.trunc(Number(b.sort)) : 0;
  if (!p.title) return { error: 'العنوان مطلوب' };
  if (!p.body) return { error: 'نص القصيدة مطلوب' };
  return { p };
}
const insertPoem = (env, p) =>
  env.DB.prepare(
    'INSERT INTO poems (title, body, form, meter, rhyme, theme, intro, written_at, place, status, sort) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id'
  ).bind(p.title, p.body, p.form, p.meter, p.rhyme, p.theme, p.intro, p.written_at, p.place, p.status, p.sort);

async function adminApi(req, env, path, method, url) {
  let m;

  if (path === '/api/admin/overview' && method === 'GET') {
    const [a, b, c, d, e] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n, SUM(status='draft') AS drafts, COALESCE(SUM(views),0) AS views FROM poems"),
      env.DB.prepare('SELECT COUNT(*) AS n FROM likes'),
      env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(approved = 0),0) AS pending FROM comments'),
      env.DB.prepare(
        'SELECT c.id, c.name, c.body, c.created_at, c.approved, p.title, p.id AS poem_id FROM comments c JOIN poems p ON p.id = c.poem_id ORDER BY c.id DESC LIMIT 5'
      ),
      env.DB.prepare(
        "SELECT p.id, p.title, p.views, (SELECT COUNT(*) FROM likes l WHERE l.poem_id = p.id) AS likes FROM poems p WHERE status='published' ORDER BY likes DESC, views DESC LIMIT 5"
      ),
    ]);
    return json({
      poems: a.results[0].n,
      drafts: a.results[0].drafts || 0,
      views: a.results[0].views,
      likes: b.results[0].n,
      comments: c.results[0].n,
      pending: c.results[0].pending,
      recent_comments: d.results,
      top: e.results,
      build_at: Number((await getSetting(env, '_build_at')) || 0),
    });
  }

  if (path === '/api/admin/poems' && method === 'GET') {
    const { results } = await env.DB.prepare(`${LIST_SQL} ORDER BY p.sort DESC, p.id DESC`).all();
    return json(results);
  }

  if (path === '/api/admin/poems' && method === 'POST') {
    const { p, error } = poemInput(await readJson(req));
    if (error) return fail(error);
    const row = await insertPoem(env, p).first();
    return json({ id: row.id });
  }

  if ((m = path.match(/^\/api\/admin\/poems\/(\d+)$/))) {
    const id = Number(m[1]);
    if (method === 'GET') {
      const row = await env.DB.prepare('SELECT * FROM poems WHERE id = ?').bind(id).first();
      return row ? json(row) : fail('غير موجودة', 404);
    }
    if (method === 'PUT') {
      const { p, error } = poemInput(await readJson(req));
      if (error) return fail(error);
      await env.DB.prepare(
        "UPDATE poems SET title=?, body=?, form=?, meter=?, rhyme=?, theme=?, intro=?, written_at=?, place=?, status=?, sort=?, updated_at=datetime('now') WHERE id=?"
      )
        .bind(p.title, p.body, p.form, p.meter, p.rhyme, p.theme, p.intro, p.written_at, p.place, p.status, p.sort, id)
        .run();
      return json({ id });
    }
    if (method === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM poems WHERE id = ?').bind(id),
        env.DB.prepare('DELETE FROM likes WHERE poem_id = ?').bind(id),
        env.DB.prepare('DELETE FROM comments WHERE poem_id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
  }

  if (path === '/api/admin/comments' && method === 'GET') {
    const status = url.searchParams.get('status');
    const where = status === 'pending' ? 'WHERE c.approved = 0' : '';
    const { results } = await env.DB.prepare(
      `SELECT c.id, c.name, c.body, c.created_at, c.approved, p.title, p.id AS poem_id FROM comments c LEFT JOIN poems p ON p.id = c.poem_id ${where} ORDER BY c.id DESC LIMIT 500`
    ).all();
    return json(results);
  }

  if ((m = path.match(/^\/api\/admin\/comments\/(\d+)$/))) {
    const id = Number(m[1]);
    if (method === 'PATCH') {
      const { approved } = await readJson(req);
      await env.DB.prepare('UPDATE comments SET approved = ? WHERE id = ?').bind(approved ? 1 : 0, id).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM comments WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
  }

  if (path === '/api/admin/settings') {
    if (method === 'GET') {
      const s = await getSettings(env);
      const out = {};
      for (const k of PUBLIC_KEYS) out[k] = s[k];
      return json(out);
    }
    if (method === 'PUT') {
      const b = await readJson(req);
      const stmts = [];
      for (const k of PUBLIC_KEYS) if (k in b) stmts.push(setSetting(env, k, clean(b[k], 8000)));
      if (stmts.length) await env.DB.batch(stmts);
      return json({ ok: true });
    }
  }

  if (path === '/api/admin/password' && method === 'POST') {
    const { current, next } = await readJson(req);
    if (!(await verifyPassword(env, String(current || '')))) return fail('كلمة المرور الحالية غير صحيحة', 401);
    if (String(next || '').length < 8) return fail('اجعل كلمة المرور الجديدة ٨ أحرف على الأقل');
    const ver = String(Number((await getSetting(env, 'pw_ver')) || '0') + 1);
    await env.DB.batch([setSetting(env, 'pw_hash', await hashPassword(String(next))), setSetting(env, 'pw_ver', ver)]);
    return json({ token: await makeToken(env) });
  }

  if (path === '/api/admin/import' && method === 'POST') {
    const { poems } = await readJson(req);
    if (!Array.isArray(poems) || !poems.length) return fail('لا توجد قصائد للاستيراد');
    const stmts = [];
    for (const raw of poems.slice(0, 500)) {
      const { p, error } = poemInput(raw);
      if (error) return fail(`${error} (${clean(raw.title, 40) || 'قصيدة بلا عنوان'})`);
      stmts.push(insertPoem(env, p));
    }
    await env.DB.batch(stmts);
    return json({ imported: stmts.length });
  }

  if (path === '/api/admin/publish' && method === 'POST') {
    await env.DB.batch([setSetting(env, '_build_at', Date.now()), setSetting(env, '_build_pending', 0)]);
    if (!(await triggerBuild(env))) return fail('تعذّر طلب تحديث الموقع', 502);
    return json({ ok: true });
  }

  if (path === '/api/admin/export' && method === 'GET') {
    const [poems, comments, settings] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM poems ORDER BY id'),
      env.DB.prepare('SELECT id, poem_id, name, body, approved, created_at FROM comments ORDER BY id'),
      env.DB.prepare("SELECT key, value FROM settings WHERE key NOT IN ('pw_hash','pw_ver') AND key NOT LIKE '\\_%' ESCAPE '\\'"),
    ]);
    return json({
      exported_at: new Date().toISOString(),
      poems: poems.results,
      comments: comments.results,
      settings: Object.fromEntries(settings.results.map((r) => [r.key, r.value])),
    });
  }

  return fail('غير موجود', 404);
}
