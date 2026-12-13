/* سِفرُ البرقاء — واجهة الديوان */
(function () {
  'use strict';
  var B = window.Barq, el = B.el;
  var app = document.getElementById('app');
  var site = {};
  var poemsCache = null;
  var current = null; // القصيدة المعروضة
  var selected = new Set();

  // معرّف مجهول للمتصفح لحفظ الإعجاب
  var cid = localStorage.getItem('barq_cid');
  if (!cid) {
    cid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, '');
    localStorage.setItem('barq_cid', cid);
  }

  // ── أيقونات ──
  var ICONS = {
    heart: '<path d="M12 20.3s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10-7.5 10Z"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-4.8-4.8-9.2 8.3"/>',
    chat: '<path d="M4.5 18.6V7a2.5 2.5 0 0 1 2.5-2.5h10A2.5 2.5 0 0 1 19.5 7v7a2.5 2.5 0 0 1-2.5 2.5H8.2l-3.7 2.1Z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m20 20-4.6-4.6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    download: '<path d="M12 4v11m0 0-4.2-4.2M12 15l4.2-4.2M4.5 19.5h15"/>',
    bolt: '<path d="M13.2 2 5 13.4h5.6L9.4 22 19 9.8h-5.8L13.2 2Z"/>',
  };
  function icon(name, extra) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    if (extra) s.setAttribute('class', extra);
    s.innerHTML = ICONS[name];
    return s;
  }
  function boltIcon() {
    var s = icon('bolt', 'bolt');
    return s;
  }

  // ── الوضع الليلي ──
  document.getElementById('themeBtn').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('barq_theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.removeAttribute('media'), m.setAttribute('content', t === 'dark' ? '#13151b' : '#f6f0e4');
  });
  document.getElementById('year').textContent = B.num(new Date().getFullYear()).replace(/٬/g, '');

  // ── التنقّل ──
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var href = a.getAttribute('href');
    if (!href || href[0] !== '/' || href.indexOf('/admin') === 0 || href.indexOf('/api') === 0) return;
    e.preventDefault();
    go(href);
  });
  window.addEventListener('popstate', function () { route(false); });

  function go(path) {
    if (path === location.pathname) return window.scrollTo({ top: 0 });
    history.pushState(null, '', path);
    route(true);
  }

  function setTitle(t) {
    document.title = t ? t + ' — ' + site.site_title : site.site_title + ' — ' + site.site_tagline;
  }

  async function route(scroll) {
    clearSelection();
    current = null;
    var path = location.pathname.replace(/\/+$/, '') || '/';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      a.classList.toggle('on', (a.dataset.nav === 'home' && (path === '/' || path.indexOf('/p/') === 0)) || (a.dataset.nav === 'about' && path === '/about'));
    });
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    var m = path.match(/^\/p\/(\d+)$/);
    try {
      if (path === '/') await viewHome();
      else if (path === '/about') viewAbout();
      else if (m) await viewPoem(Number(m[1]));
      else viewNotFound();
    } catch (err) {
      if (err.status === 404) viewNotFound();
      else mount(el('div', { class: 'wrap notfound' }, [el('h1', { text: 'تعذّر التحميل' }), el('p', { text: err.message }), el('a', { class: 'btn', href: location.pathname, text: 'أعد المحاولة' })]));
    }
    if (scroll) app.focus({ preventScroll: true });
  }

  function mount(node) {
    app.replaceChildren(node);
    node.classList.add('fade-in');
  }

  async function loadPoems(force) {
    if (!poemsCache || force) poemsCache = await B.api('/api/poems');
    return poemsCache;
  }

  // ── الصفحة الرئيسية ──
  async function viewHome() {
    if (!poemsCache) app.replaceChildren(el('div', { class: 'loading' }, [el('span', { class: 'spark' })]));
    var poems = await loadPoems();
    setTitle('');

    var totalVerses = 0, totalLikes = 0;
    poems.forEach(function (p) { totalVerses += B.verses(p.body, p.form).length; totalLikes += p.likes; });

    // بيت الواجهة: من الإعدادات، أو بيت من الديوان يتغيّر يوميًا
    var heroPoem = null, heroVerse = null;
    if (site.hero_verse && site.hero_verse.trim()) {
      heroVerse = B.verses(site.hero_verse, 'amudi');
    } else {
      var pool = poems.filter(function (p) { return p.form !== 'free'; });
      if (!pool.length) pool = poems;
      if (pool.length) {
        heroPoem = pool[Math.floor(Date.now() / 864e5) % pool.length];
        var vs = B.verses(heroPoem.body, heroPoem.form);
        heroVerse = [vs[0]];
      }
    }

    var hero = el('section', { class: 'hero wrap' }, [
      el('p', { class: 'hero-kicker', text: site.site_tagline }),
      el('h1', { class: 'hero-title', text: site.site_title }),
      el('p', { class: 'hero-sub' }, [el('b', { text: site.poet_kunya }), ' · ' + site.poet_short]),
      el('div', { class: 'orn', 'aria-hidden': 'true' }, [el('span'), boltIcon(), el('span')]),
    ]);
    if (heroVerse && heroVerse.length) {
      var hv = el('div', { class: 'hero-verse' }, [
        B.renderPoem({ body: heroVerse.map(B.verseText).join('\n'), form: heroVerse[0].b ? 'amudi' : 'free' }),
      ]);
      if (heroPoem) hv.appendChild(el('p', { class: 'meta', style: 'justify-content:center;margin-top:.4rem' }, [
        el('span', { text: 'من قصيدة' }), el('a', { href: '/p/' + heroPoem.id, text: '«' + heroPoem.title + '»', style: 'color:var(--accent);text-decoration:none' }),
      ]));
      hero.appendChild(hv);
    }
    if (poems.length) {
      hero.appendChild(el('div', { class: 'hero-stats' }, [
        el('div', {}, [el('b', { text: B.num(poems.length) }), 'قصيدة']),
        el('div', {}, [el('b', { text: B.num(totalVerses) }), 'بيتًا وسطرًا']),
        el('div', {}, [el('b', { text: B.num(totalLikes) }), 'إعجابًا']),
      ]));
    }

    // الفهرس
    var themes = [];
    poems.forEach(function (p) { if (p.theme && themes.indexOf(p.theme) < 0) themes.push(p.theme); });
    var state = { q: '', theme: '' };
    var listEl = el('div', { class: 'list' });
    var input = el('input', { type: 'search', placeholder: 'ابحث في القصائد والأبيات…', 'aria-label': 'بحث' });
    var chips = el('div', { class: 'chips' });
    function chip(label, val) {
      return el('button', {
        type: 'button', class: 'chip' + (state.theme === val ? ' on' : ''), text: label,
        onclick: function () { state.theme = val; renderChips(); renderList(); },
      });
    }
    function renderChips() {
      chips.replaceChildren.apply(chips, [chip('الكل', '')].concat(themes.map(function (t) { return chip(t, t); })));
    }
    function renderList() {
      var q = B.norm(state.q.trim());
      var items = poems.filter(function (p) {
        if (state.theme && p.theme !== state.theme) return false;
        if (!q) return true;
        return B.norm([p.title, p.body, p.theme, p.meter, p.place].join(' ')).indexOf(q) >= 0;
      });
      if (!items.length) {
        listEl.replaceChildren(el('div', { class: 'empty', style: 'grid-column:1/-1' }, [
          poems.length ? 'لا نتائج لبحثك… جرّب كلمة أخرى' : 'القصائد في طريقها إلى هذا السِّفر… عُد قريبًا',
        ]));
        return;
      }
      listEl.replaceChildren.apply(listEl, items.map(function (p) { return poemCard(p, poems.indexOf(p) + 1); }));
    }
    input.addEventListener('input', function () { state.q = input.value; renderList(); });

    var section = el('section', { class: 'wrap', id: 'index' }, [
      el('div', { class: 'section-head' }, [
        el('h2', { class: 'section-title', text: 'فهرس الديوان' }),
        poems.length ? el('label', { class: 'search' }, [input, icon('search')]) : null,
      ]),
      themes.length > 1 ? chips : null,
      listEl,
    ]);
    renderChips();
    renderList();
    mount(el('div', {}, [hero, section]));
  }

  function poemCard(p, n) {
    var v = B.verses(p.body, p.form);
    var first = v[0] || { a: '' };
    var verseLine = el('p', { class: 'card-verse' }, first.b ? [first.a, el('span', { class: 'dot', text: '✦' }), first.b] : [first.a]);
    var meta = el('div', { class: 'meta' }, [
      p.theme ? el('span', { class: 'tag', text: p.theme }) : null,
      p.meter ? el('span', { text: p.meter }) : null,
      el('span', { text: B.num(v.length) + (p.form === 'free' ? ' سطرًا' : ' بيتًا') }),
      el('span', { class: 'ico', title: 'إعجاب' }, [icon('heart'), B.num(p.likes)]),
      el('span', { class: 'ico', title: 'تعليقات' }, [icon('chat'), B.num(p.comments)]),
    ]);
    return el('a', { class: 'card', href: '/p/' + p.id }, [
      el('span', { class: 'card-num', text: B.num(n) }),
      el('h3', { text: p.title }),
      verseLine,
      meta,
    ]);
  }

  // ── صفحة القصيدة ──
  async function viewPoem(id) {
    app.replaceChildren(el('div', { class: 'loading' }, [el('span', { class: 'spark' })]));
    var p = await B.api('/api/poems/' + id + '?cid=' + encodeURIComponent(cid));
    current = p;
    setTitle(p.title);
    var key = 'barq_v_' + id;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      fetch('/api/poems/' + id + '/view', { method: 'POST' }).catch(function () {});
    }
    var vs = B.verses(p.body, p.form);

    var head = el('header', { class: 'poem-head' }, [
      el('nav', { class: 'crumbs' }, [el('a', { href: '/', text: site.site_title }), ' / ', el('span', { text: 'قصيدة' })]),
      el('h1', { class: 'poem-title', text: p.title }),
      el('div', { class: 'meta' }, [
        p.theme ? el('span', { class: 'tag', text: p.theme }) : null,
        p.meter ? el('span', { text: 'بحر ' + p.meter.replace(/^بحر\s*/, '') }) : null,
        el('span', { text: B.num(vs.length) + (p.form === 'free' ? ' سطرًا' : ' بيتًا') }),
        el('span', { class: 'ico' }, [icon('eye'), B.num(p.views + 1)]),
      ]),
      p.intro ? el('p', { class: 'intro', text: p.intro }) : null,
    ]);

    var poemEl = B.renderPoem(p);
    poemEl.addEventListener('click', onVerseClick);
    poemEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onVerseClick(e); }
    });

    var place = [p.place, p.written_at].filter(Boolean).join('، ');

    var likeBtn = el('button', { type: 'button', class: 'btn like' + (p.liked ? ' on' : ''), 'aria-pressed': String(!!p.liked) }, [
      icon('heart'), el('span', { text: 'أعجبتني' }), el('span', { class: 'n', text: B.num(p.likes) }),
    ]);
    likeBtn.addEventListener('click', function () { toggleLike(p, likeBtn); });

    var sizer = el('div', { class: 'sizer', role: 'group', 'aria-label': 'حجم الخط' }, [
      el('button', { type: 'button', text: 'أ+', 'aria-label': 'تكبير الخط', onclick: function () { scale(0.1); } }),
      el('button', { type: 'button', text: 'أ−', 'aria-label': 'تصغير الخط', onclick: function () { scale(-0.1); } }),
    ]);

    var tools = el('div', { class: 'tools' }, [
      likeBtn,
      el('button', { type: 'button', class: 'btn', onclick: function () { copyPoem(p); } }, [icon('copy'), 'نسخ القصيدة']),
      el('button', { type: 'button', class: 'btn', onclick: function () { openShare(p); } }, [icon('share'), 'نشر']),
      el('button', { type: 'button', class: 'btn', onclick: function () { openCard(p, selectedVerses().length ? selectedVerses() : vs.slice(0, Math.min(2, vs.length))); } }, [icon('image'), 'بطاقة']),
      sizer,
    ]);

    var pager = el('nav', { class: 'pager', 'aria-label': 'التنقل بين القصائد' }, [
      p.prev ? el('a', { class: 'prev', href: '/p/' + p.prev.id }, [el('small', { text: '→ القصيدة السابقة' }), el('span', { text: p.prev.title })]) : null,
      p.next ? el('a', { class: 'next', href: '/p/' + p.next.id }, [el('small', { text: 'القصيدة التالية ←' }), el('span', { text: p.next.title })]) : null,
    ]);

    mount(el('article', { class: 'poem-page wrap' }, [
      head,
      poemEl,
      place ? el('p', { class: 'place', text: '— ' + place + ' —' }) : null,
      el('div', { class: 'orn poem-end', 'aria-hidden': 'true' }, [el('span'), boltIcon(), el('span')]),
      tools,
      el('p', { class: 'hint', text: 'انقر على أي بيت لتحديده، ثم انسخه أو انشره أو اصنع منه بطاقة.' }),
      pager,
      site.comments_enabled === '1' ? commentsBlock(p) : null,
    ]));
  }

  function scale(d) {
    var cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--poem-scale')) || 1;
    var next = Math.min(1.6, Math.max(0.8, Math.round((cur + d) * 10) / 10));
    document.documentElement.style.setProperty('--poem-scale', next);
    localStorage.setItem('barq_size', next);
  }

  async function toggleLike(p, btn) {
    var want = !p.liked;
    p.liked = want;
    p.likes += want ? 1 : -1;
    paintLike(p, btn);
    if (want) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    try {
      var r = await B.api('/api/poems/' + p.id + '/like', { method: 'POST', body: { cid: cid, like: want } });
      p.liked = r.liked; p.likes = r.likes;
      paintLike(p, btn);
      if (poemsCache) poemsCache.forEach(function (x) { if (x.id === p.id) x.likes = r.likes; });
    } catch (e) {
      p.liked = !want; p.likes += want ? -1 : 1; paintLike(p, btn); B.toast(e.message);
    }
  }
  function paintLike(p, btn) {
    btn.classList.toggle('on', p.liked);
    btn.setAttribute('aria-pressed', String(p.liked));
    btn.querySelector('.n').textContent = B.num(p.likes);
  }

  function attribution(p) {
    return '— ' + site.poet_kunya + '، من قصيدة «' + p.title + '»';
  }
  function poemUrl(p) { return location.origin + '/p/' + p.id; }

  async function copyPoem(p) {
    var text = p.title + '\n\n' + B.parsePoem(p.body, p.form).map(function (s) { return s.map(B.verseText).join('\n'); }).join('\n\n') +
      '\n\n— ' + site.poet_kunya + ' (' + site.poet_short + ')\n' + poemUrl(p);
    B.toast((await B.copyText(text)) ? 'نُسخت القصيدة' : 'تعذّر النسخ');
  }

  // ── تحديد الأبيات ──
  var selbar = document.getElementById('selbar');
  function onVerseClick(e) {
    var v = e.target.closest('.verse');
    if (!v || !current) return;
    if (window.getSelection && String(window.getSelection()).length > 0) return; // المستخدم يحدّد نصًّا بنفسه
    var i = Number(v.dataset.i);
    if (selected.has(i)) selected.delete(i); else selected.add(i);
    v.classList.toggle('sel', selected.has(i));
    paintSelbar();
  }
  function selectedVerses() {
    if (!current) return [];
    var vs = B.verses(current.body, current.form);
    return Array.from(selected).sort(function (a, b) { return a - b; }).map(function (i) { return vs[i]; }).filter(Boolean);
  }
  function paintSelbar() {
    if (!selected.size) { selbar.hidden = true; return; }
    selbar.hidden = false;
    selbar.querySelector('.selbar-count').textContent = 'حُدِّد ' + B.num(selected.size) + (selected.size === 1 ? ' بيت' : ' أبيات');
  }
  function clearSelection() {
    selected.clear();
    document.querySelectorAll('.verse.sel').forEach(function (v) { v.classList.remove('sel'); });
    paintSelbar();
  }
  selbar.addEventListener('click', async function (e) {
    var b = e.target.closest('button');
    if (!b || !current) return;
    var vs = selectedVerses();
    var act = b.dataset.sel;
    if (act === 'clear') return clearSelection();
    var text = vs.map(B.verseText).join('\n') + '\n\n' + attribution(current);
    if (act === 'copy') B.toast((await B.copyText(text + '\n' + poemUrl(current))) ? 'نُسخت الأبيات' : 'تعذّر النسخ');
    if (act === 'share') openShare(current, text);
    if (act === 'card') openCard(current, vs);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!sheet.hidden) closeSheet(); else clearSelection(); }
  });

  // ── النافذة ──
  var sheet = document.getElementById('sheet');
  var lastFocus = null;
  function openSheet(title, body) {
    lastFocus = document.activeElement;
    sheet.querySelector('#sheetTitle').textContent = title;
    sheet.querySelector('.sheet-body').replaceChildren(body);
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    sheet.querySelector('.sheet-x').focus();
  }
  function closeSheet() {
    sheet.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  sheet.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeSheet(); });

  // ── النشر ──
  function openShare(p, customText) {
    var url = poemUrl(p);
    var vs = B.verses(p.body, p.form);
    var text = customText || ('«' + p.title + '» — ' + site.poet_kunya + '\n\n' + (vs[0] ? B.verseText(vs[0]) : ''));
    var full = text + '\n\n' + url;
    var enc = encodeURIComponent;
    function ext(label, href) {
      return el('a', { class: 'btn', href: href, target: '_blank', rel: 'noopener', text: label });
    }
    var grid = el('div', { class: 'share-grid' }, [
      navigator.share ? el('button', { type: 'button', class: 'btn primary', onclick: function () {
        navigator.share({ title: p.title, text: text, url: url }).catch(function () {});
      } }, [icon('share'), 'مشاركة…']) : null,
      ext('واتساب', 'https://wa.me/?text=' + enc(full)),
      ext('تيليجرام', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text)),
      ext('إكس (تويتر)', 'https://x.com/intent/post?text=' + enc(full)),
      ext('فيسبوك', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)),
      el('button', { type: 'button', class: 'btn', onclick: async function () {
        B.toast((await B.copyText(full)) ? 'نُسخ النص مع الرابط' : 'تعذّر النسخ');
      } }, [icon('copy'), 'نسخ النص']),
    ]);
    var linkInput = el('input', { readonly: true, value: url, 'aria-label': 'رابط القصيدة' });
    var linkRow = el('div', { class: 'share-link' }, [
      linkInput,
      el('button', { type: 'button', class: 'btn', onclick: async function () {
        B.toast((await B.copyText(url)) ? 'نُسخ الرابط' : 'تعذّر النسخ');
      } }, [icon('link'), 'نسخ الرابط']),
    ]);
    openSheet('انشر القصيدة', el('div', {}, [grid, linkRow]));
  }

  // ── بطاقة الأبيات (صورة) ──
  var CARD_THEMES = {
    paper: { bg: '#f6f0e4', bg2: '#ebdfc6', ink: '#241d15', soft: '#7d6f5d', accent: '#9c6a1c', label: 'ورق' },
    night: { bg: '#14161d', bg2: '#1f2330', ink: '#efe5d2', soft: '#9a907f', accent: '#d9ac52', label: 'ليل' },
    ink: { bg: '#18263d', bg2: '#0f1829', ink: '#f3ead8', soft: '#a7b0c0', accent: '#e0b15c', label: 'حبر' },
  };
  async function drawCard(p, vs, themeKey) {
    var t = CARD_THEMES[themeKey];
    try {
      await Promise.all([document.fonts.load('400 60px Amiri'), document.fonts.load('700 60px Amiri'), document.fonts.load('700 60px "Aref Ruqaa"')]);
    } catch (e) {}
    var W = 1080, pad = 120;
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    var lines = [];
    vs.forEach(function (v, i) {
      if (i) lines.push(null);
      lines.push(v.a);
      if (v.b) lines.push(v.b);
    });
    var size = 72;
    ctx.font = '400 ' + size + 'px Amiri';
    lines.forEach(function (l) {
      if (!l) return;
      while (size > 30) {
        ctx.font = '400 ' + size + 'px Amiri';
        if (ctx.measureText(l).width <= W - pad * 2) break;
        size -= 2;
      }
    });
    var lh = size * 1.95, gap = size * 0.9;
    var textH = lines.reduce(function (h, l) { return h + (l ? lh : gap); }, 0);
    var H = Math.max(1080, Math.round(textH + 560));
    c.width = W; c.height = H;
    ctx = c.getContext('2d');
    ctx.direction = 'rtl';

    var g = ctx.createRadialGradient(W * 0.8, 0, 50, W * 0.6, H * 0.4, H);
    g.addColorStop(0, t.bg2); g.addColorStop(1, t.bg);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = t.accent; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.globalAlpha = 0.18; ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.globalAlpha = 1;

    function bolt(cx, cy, s) {
      ctx.save(); ctx.translate(cx - 12 * s, cy - 12 * s); ctx.scale(s, s);
      ctx.fillStyle = t.accent; ctx.fill(new Path2D(ICONS.bolt.match(/d="([^"]+)"/)[1])); ctx.restore();
    }
    function rule(y) {
      ctx.strokeStyle = t.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W / 2 - 150, y); ctx.lineTo(W / 2 - 36, y); ctx.moveTo(W / 2 + 36, y); ctx.lineTo(W / 2 + 150, y); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    var y = (H - textH) / 2 - 40;
    bolt(W / 2, y - 70, 1.6); rule(y - 70);

    ctx.fillStyle = t.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 ' + size + 'px Amiri';
    var cursor = y;
    lines.forEach(function (l) {
      if (!l) { cursor += gap; return; }
      ctx.fillText(l, W / 2, cursor + lh / 2);
      cursor += lh;
    });

    var fy = cursor + 70;
    rule(fy);
    ctx.fillStyle = t.accent; ctx.font = '700 44px "Aref Ruqaa", Amiri';
    ctx.fillText(site.poet_kunya, W / 2, fy + 62);
    ctx.fillStyle = t.soft; ctx.font = '400 30px Amiri';
    ctx.fillText('من قصيدة «' + p.title + '»', W / 2, fy + 118);
    ctx.font = '400 24px Amiri'; ctx.globalAlpha = 0.85;
    ctx.fillText(site.site_title + ' · ' + location.host, W / 2, H - 92);
    ctx.globalAlpha = 1;
    return c;
  }

  function openCard(p, vs) {
    if (!vs.length) return;
    if (vs.length > 6) { B.toast('اختر ستة أبيات على الأكثر للبطاقة'); return; }
    var themeKey = document.documentElement.dataset.theme === 'dark' ? 'night' : 'paper';
    var img = el('img', { class: 'card-preview', alt: 'بطاقة الأبيات' });
    var canvas = null;
    var swatches = el('div', { class: 'card-opts', role: 'group', 'aria-label': 'لون البطاقة' });
    function paintSwatches() {
      swatches.replaceChildren.apply(swatches, Object.keys(CARD_THEMES).map(function (k) {
        return el('button', {
          type: 'button', class: 'swatch' + (k === themeKey ? ' on' : ''), title: CARD_THEMES[k].label, 'aria-label': CARD_THEMES[k].label,
          style: 'background:' + CARD_THEMES[k].bg, onclick: function () { themeKey = k; paintSwatches(); render(); },
        });
      }));
    }
    async function render() {
      canvas = await drawCard(p, vs, themeKey);
      img.src = canvas.toDataURL('image/png');
    }
    function blob() { return new Promise(function (r) { canvas.toBlob(r, 'image/png'); }); }
    var fname = 'البرقاء-' + p.title.replace(/[\\/:*?"<>|\s]+/g, '-') + '.png';
    var actions = el('div', { class: 'sheet-actions' }, [
      el('button', { type: 'button', class: 'btn primary', onclick: async function () {
        var b = await blob();
        var file = new File([b], fname, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: p.title, text: attribution(p) + '\n' + poemUrl(p) }).catch(function () {});
        } else download(b);
      } }, [icon('share'), 'مشاركة الصورة']),
      el('button', { type: 'button', class: 'btn', onclick: async function () { download(await blob()); } }, [icon('download'), 'تنزيل']),
    ]);
    function download(b) {
      var a = el('a', { href: URL.createObjectURL(b), download: fname });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      B.toast('حُفظت البطاقة');
    }
    paintSwatches();
    openSheet('بطاقة الأبيات', el('div', {}, [img, swatches, actions]));
    render();
  }

  // ── التعليقات ──
  function commentsBlock(p) {
    var list = el('div', { class: 'c-list' });
    var count = el('small');
    function paintCount() { count.textContent = p.comment_list.length ? '(' + B.num(p.comment_list.length) + ')' : ''; }
    function item(c, isNew) {
      return el('div', { class: 'c-item' + (isNew ? ' new' : '') }, [
        el('div', { class: 'c-head' }, [
          el('span', { class: 'avatar', text: (c.name.trim()[0] || '؟') }),
          el('span', { class: 'c-name', text: c.name }),
          el('time', { class: 'c-time', datetime: c.created_at, title: B.fmtDate(c.created_at), text: B.ago(c.created_at) }),
        ]),
        el('div', { class: 'c-body', text: c.body }),
      ]);
    }
    function paint() {
      if (!p.comment_list.length) list.replaceChildren(el('p', { class: 'c-empty', text: 'لا تعليقات بعد، كن أول من يكتب عن هذه القصيدة.' }));
      else list.replaceChildren.apply(list, p.comment_list.map(function (c) { return item(c); }));
      paintCount();
    }

    var name = el('input', { name: 'name', placeholder: 'اسمك', maxlength: '60', required: true, autocomplete: 'name' });
    name.value = localStorage.getItem('barq_name') || '';
    var body = el('textarea', { name: 'body', placeholder: 'اكتب تعليقك على القصيدة…', maxlength: '2000', required: true });
    var hp = el('input', { name: 'website', class: 'hp', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    var submit = el('button', { type: 'submit', class: 'btn primary', text: 'أرسل التعليق' });
    var form = el('form', { class: 'c-form' }, [
      name, body, hp,
      el('div', { class: 'row' }, [el('small', { text: 'كن لطيفًا؛ فالكلمة الطيبة صدقة.' }), submit]),
    ]);
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      submit.disabled = true;
      try {
        var r = await B.api('/api/poems/' + p.id + '/comments', { method: 'POST', body: { name: name.value, body: body.value, website: hp.value } });
        localStorage.setItem('barq_name', name.value.trim());
        body.value = '';
        if (r.pending) { B.toast('وصل تعليقك، وسيظهر بعد المراجعة'); return; }
        if (!p.comment_list.length) list.replaceChildren();
        p.comment_list.push(r.comment);
        list.appendChild(item(r.comment, true));
        paintCount();
        if (poemsCache) poemsCache.forEach(function (x) { if (x.id === p.id) x.comments = p.comment_list.length; });
        B.toast('شكرًا لتعليقك');
      } catch (err) {
        B.toast(err.message);
      } finally {
        submit.disabled = false;
      }
    });
    paint();
    return el('section', { class: 'comments', id: 'comments' }, [el('h2', {}, ['التعليقات', count]), form, list]);
  }

  // ── عن الشاعر ──
  function viewAbout() {
    setTitle('عن الشاعر');
    var travels = String(site.travels || '').split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean);
    mount(el('article', { class: 'about wrap' }, [
      el('header', { class: 'about-head' }, [
        el('div', { class: 'about-mark' }, [icon('bolt')]),
        el('h1', { class: 'about-kunya', text: site.poet_kunya }),
        el('p', { class: 'about-name', text: site.poet_name }),
      ]),
      el('div', { class: 'facts' }, [
        site.poet_birth ? el('div', { class: 'fact' }, [el('small', { text: 'المولد' }), el('p', { text: site.poet_birth })]) : null,
        site.poet_study ? el('div', { class: 'fact' }, [el('small', { text: 'الدراسة' }), el('p', { text: site.poet_study })]) : null,
        travels.length ? el('div', { class: 'fact', style: 'grid-column:1/-1' }, [
          el('small', { text: 'بلادٌ مرّ بها' }),
          el('div', { class: 'travels' }, travels.map(function (t) { return el('span', { text: t }); })),
        ]) : null,
      ]),
      el('div', { class: 'prose' }, String(site.about || '').split(/\n\s*\n/).map(function (para) { return el('p', { text: para.trim() }); })),
      el('div', { class: 'orn', style: 'margin-top:2.5rem', 'aria-hidden': 'true' }, [el('span'), boltIcon(), el('span')]),
      el('p', { style: 'text-align:center;margin-top:1.5rem' }, [el('a', { class: 'btn primary', href: '/' }, ['اقرأ الديوان'])]),
    ]));
  }

  function viewNotFound() {
    setTitle('صفحة غير موجودة');
    mount(el('div', { class: 'wrap notfound' }, [
      boltIcon(),
      el('h1', { text: 'لم نجد ما تبحث عنه' }),
      el('p', { style: 'color:var(--soft)', text: 'ربما نُقلت القصيدة أو تغيّر رابطها.' }),
      el('a', { class: 'btn primary', href: '/', text: 'العودة إلى الديوان' }),
    ]));
  }

  // ── البدء ──
  B.api('/api/site')
    .then(function (s) {
      site = s;
      document.querySelectorAll('[data-s]').forEach(function (n) { if (s[n.dataset.s]) n.textContent = s[n.dataset.s]; });
    })
    .catch(function () {
      site = { site_title: 'سِفرُ البرقاء', site_tagline: 'ديوانُ الشاعر أبي البرقاء', poet_kunya: 'أبو البرقاء', poet_short: 'ميسرة العيساوي', comments_enabled: '1' };
    })
    .then(function () { route(false); });
})();
