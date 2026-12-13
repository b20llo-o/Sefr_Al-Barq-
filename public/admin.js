/* سِفرُ البرقاء — لوحة الإدارة */
(function () {
  'use strict';
  var B = window.Barq, el = B.el;
  var root = document.getElementById('admin');
  var token = localStorage.getItem('barq_admin') || '';
  var tab = 'overview';
  var dirty = false;
  var pendingCount = 0;

  var METERS = ['الطويل', 'المديد', 'البسيط', 'الوافر', 'الكامل', 'الهزج', 'الرجز', 'الرمل', 'السريع', 'المنسرح', 'الخفيف', 'المضارع', 'المقتضب', 'المجتث', 'المتقارب', 'المتدارك'];
  var THEMES = ['غزل', 'رثاء', 'مدح', 'فخر', 'حكمة', 'وصف', 'وطنيات', 'حنين', 'ابتهال', 'اجتماعيات', 'هجاء', 'تأمّل'];

  function bolt() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'bolt');
    s.innerHTML = '<path d="M13.2 2 5 13.4h5.6L9.4 22 19 9.8h-5.8L13.2 2Z"/>';
    return s;
  }

  async function call(path, opts) {
    opts = opts || {};
    opts.token = token;
    try {
      return await B.api(path, opts);
    } catch (e) {
      if (e.status === 401 && path !== '/api/admin/password') { logout(); }
      throw e;
    }
  }
  function logout() {
    token = '';
    localStorage.removeItem('barq_admin');
    showLogin();
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  function confirmLeave() { return !dirty || confirm('لديك تعديلات لم تُحفظ. هل تريد المتابعة دون حفظ؟'); }

  // ── الدخول ──
  function showLogin() {
    var pw = el('input', { type: 'password', id: 'pw', autocomplete: 'current-password', required: true });
    var btn = el('button', { type: 'submit', class: 'btn primary', text: 'دخول' });
    var form = el('form', { class: 'login-card' }, [
      bolt(),
      el('h1', { text: 'لوحة الديوان' }),
      el('p', { text: 'هذه الصفحة خاصة بصاحب الديوان.' }),
      el('div', { class: 'field' }, [el('label', { for: 'pw', text: 'كلمة المرور' }), pw]),
      btn,
    ]);
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      btn.disabled = true;
      try {
        var r = await B.api('/api/admin/login', { method: 'POST', body: { password: pw.value } });
        token = r.token;
        localStorage.setItem('barq_admin', token);
        shell();
      } catch (err) {
        B.toast(err.message);
        pw.select();
      } finally { btn.disabled = false; }
    });
    root.replaceChildren(el('div', { class: 'login' }, [form]));
    pw.focus();
  }

  // ── الإطار ──
  var main, tabsEl;
  var TABS = [['overview', 'نظرة عامة'], ['poems', 'القصائد'], ['comments', 'التعليقات'], ['settings', 'الإعدادات'], ['tools', 'أدوات']];
  function shell() {
    tabsEl = el('nav', { class: 'a-tabs wrap' });
    main = el('main', { class: 'a-main' });
    root.replaceChildren(
      el('header', { class: 'a-top' }, [
        el('div', { class: 'wrap a-top-in' }, [
          el('a', { class: 'brand', href: '/', target: '_blank' }, [bolt(), el('span', { class: 'brand-name', text: 'لوحة البرقاء' })]),
          el('span', { class: 'sp' }),
          el('a', { class: 'btn', href: '/', target: '_blank', text: 'عرض الموقع' }),
          el('button', { type: 'button', class: 'btn', text: 'خروج', onclick: function () { if (confirmLeave()) { dirty = false; logout(); } } }),
        ]),
        tabsEl,
      ]),
      main
    );
    paintTabs();
    open(tab);
  }
  function paintTabs() {
    tabsEl.replaceChildren.apply(tabsEl, TABS.map(function (t) {
      return el('button', { type: 'button', class: tab === t[0] ? 'on' : '', onclick: function () { open(t[0]); } }, [
        t[1], t[0] === 'comments' && pendingCount ? el('span', { class: 'badge', text: B.num(pendingCount) }) : null,
      ]);
    }));
  }
  async function open(name, arg) {
    if (!confirmLeave()) return;
    dirty = false;
    tab = name;
    paintTabs();
    main.replaceChildren(el('div', { class: 'loading' }, [el('span', { class: 'spark' })]));
    window.scrollTo({ top: 0 });
    try {
      var view = { overview: viewOverview, poems: viewPoems, comments: viewComments, settings: viewSettings, tools: viewTools, edit: viewEditor }[name];
      var node = await view(arg);
      main.replaceChildren(el('div', { class: 'wrap fade-in' }, [node]));
    } catch (e) {
      if (token) main.replaceChildren(el('div', { class: 'wrap empty', text: e.message }));
    }
  }

  // ── نظرة عامة ──
  async function viewOverview() {
    var o = await call('/api/admin/overview');
    pendingCount = o.pending; paintTabs();
    function stat(label, n) { return el('div', { class: 'stat' }, [el('small', { text: label }), el('b', { text: B.num(n) })]); }
    return el('div', {}, [
      el('div', { class: 'a-h' }, [
        el('h2', { text: 'أهلًا بك يا أبا البرقاء' }),
        el('button', { type: 'button', class: 'btn primary', text: '+ قصيدة جديدة', onclick: function () { open('edit'); } }),
      ]),
      el('div', { class: 'stats' }, [
        stat('القصائد', o.poems), stat('المسودات', o.drafts), stat('القراءات', o.views),
        stat('الإعجابات', o.likes), stat('التعليقات', o.comments), stat('بانتظار المراجعة', o.pending),
      ]),
      el('div', { class: 'grid2' }, [
        el('section', { class: 'panel' }, [
          el('h3', { text: 'الأكثر إعجابًا' }),
          o.top.length ? el('div', { class: 'rows' }, o.top.map(function (p) {
            return el('div', { class: 'r' }, [
              el('div', { class: 'r-main' }, [el('div', { class: 'r-title', text: p.title }), el('div', { class: 'r-sub' }, [
                el('span', { text: '♥ ' + B.num(p.likes) }), el('span', { text: 'قراءات ' + B.num(p.views) }),
              ])]),
              el('a', { class: 'btn', href: '/p/' + p.id, target: '_blank', text: 'عرض' }),
            ]);
          })) : el('p', { class: 'c-empty', text: 'لا قصائد منشورة بعد.' }),
        ]),
        el('section', { class: 'panel' }, [
          el('h3', { text: 'أحدث التعليقات' }),
          o.recent_comments.length ? el('div', { class: 'rows' }, o.recent_comments.map(function (c) { return commentRow(c); })) : el('p', { class: 'c-empty', text: 'لا تعليقات بعد.' }),
        ]),
      ]),
    ]);
  }

  // ── القصائد ──
  async function viewPoems() {
    var poems = await call('/api/admin/poems');
    var q = el('input', { type: 'search', placeholder: 'ابحث…' });
    var list = el('div', { class: 'rows' });
    function paint() {
      var n = B.norm(q.value.trim());
      var items = poems.filter(function (p) { return !n || B.norm(p.title + ' ' + p.body + ' ' + (p.theme || '')).indexOf(n) >= 0; });
      if (!items.length) { list.replaceChildren(el('p', { class: 'empty', text: poems.length ? 'لا نتائج.' : 'لا قصائد بعد. ابدأ بإضافة أول قصيدة.' })); return; }
      list.replaceChildren.apply(list, items.map(function (p) {
        var vs = B.verses(p.body, p.form);
        return el('div', { class: 'r' }, [
          el('div', { class: 'r-main' }, [
            el('div', { class: 'r-title', text: p.title }),
            el('div', { class: 'r-sub' }, [
              p.status === 'draft' ? el('span', { class: 'pill draft', text: 'مسودة' }) : el('span', { class: 'pill', text: 'منشورة' }),
              el('span', { text: B.num(vs.length) + (p.form === 'free' ? ' سطرًا' : ' بيتًا') }),
              p.meter ? el('span', { text: p.meter }) : null,
              p.theme ? el('span', { text: p.theme }) : null,
              el('span', { text: '♥ ' + B.num(p.likes) }),
              el('span', { text: 'تعليقات ' + B.num(p.comments) }),
              el('span', { text: 'قراءات ' + B.num(p.views) }),
              p.sort ? el('span', { text: 'أولوية ' + B.num(p.sort) }) : null,
            ]),
          ]),
          el('div', { class: 'r-act' }, [
            el('button', { type: 'button', class: 'btn', text: 'تحرير', onclick: function () { open('edit', p.id); } }),
            p.status === 'published' ? el('a', { class: 'btn', href: '/p/' + p.id, target: '_blank', text: 'عرض' }) : null,
            el('button', { type: 'button', class: 'btn danger', text: 'حذف', onclick: async function () {
              if (!confirm('حذف قصيدة «' + p.title + '» نهائيًا مع إعجاباتها وتعليقاتها؟')) return;
              try { await call('/api/admin/poems/' + p.id, { method: 'DELETE' }); poems = poems.filter(function (x) { return x !== p; }); paint(); B.toast('حُذفت القصيدة'); }
              catch (e) { B.toast(e.message); }
            } }),
          ]),
        ]);
      }));
    }
    q.addEventListener('input', paint);
    paint();
    return el('div', {}, [
      el('div', { class: 'a-h' }, [
        el('h2', { text: 'القصائد (' + B.num(poems.length) + ')' }),
        el('div', { style: 'display:flex;gap:.5rem;flex-wrap:wrap' }, [
          el('label', { class: 'field', style: 'min-width:220px' }, [q]),
          el('button', { type: 'button', class: 'btn primary', text: '+ قصيدة جديدة', onclick: function () { open('edit'); } }),
        ]),
      ]),
      list,
    ]);
  }

  // ── المحرر ──
  async function viewEditor(id) {
    var p = id ? await call('/api/admin/poems/' + id) : { title: '', body: '', form: 'amudi', meter: '', theme: '', intro: '', written_at: '', place: '', status: 'published', sort: 0 };
    var all = await call('/api/admin/poems');
    var themes = THEMES.slice();
    all.forEach(function (x) { if (x.theme && themes.indexOf(x.theme) < 0) themes.push(x.theme); });

    var f = {};
    function input(name, attrs) {
      var n = el(attrs && attrs.tag || 'input', Object.assign({ id: 'f_' + name }, attrs || {}));
      delete n.tag; n.removeAttribute('tag');
      n.value = p[name] == null ? '' : p[name];
      n.addEventListener('input', function () { dirty = true; paintDirty(); preview(); });
      f[name] = n;
      return n;
    }
    function field(label, node, opts) {
      opts = opts || {};
      return el('div', { class: 'field' + (opts.full ? ' full' : '') }, [el('label', { for: node.id, text: label }), node, opts.help ? el('small', { text: opts.help }) : null]);
    }
    var dl1 = el('datalist', { id: 'meters' }, METERS.map(function (m) { return el('option', { value: m }); }));
    var dl2 = el('datalist', { id: 'themes' }, themes.map(function (m) { return el('option', { value: m }); }));

    var form = p.form;
    var seg = el('div', { class: 'seg', role: 'group' });
    function paintSeg() {
      seg.replaceChildren(
        el('button', { type: 'button', class: form === 'amudi' ? 'on' : '', text: 'عمودي', onclick: function () { form = 'amudi'; dirty = true; paintSeg(); preview(); paintDirty(); } }),
        el('button', { type: 'button', class: form === 'free' ? 'on' : '', text: 'تفعيلة / حر', onclick: function () { form = 'free'; dirty = true; paintSeg(); preview(); paintDirty(); } })
      );
    }
    paintSeg();

    var published = el('input', { type: 'checkbox' });
    published.checked = p.status !== 'draft';
    published.addEventListener('change', function () { dirty = true; paintDirty(); });

    var body = input('body', { tag: 'textarea', class: 'body', placeholder: 'صدر البيت الأول   ***   عجز البيت الأول\nصدر البيت الثاني   ***   عجز البيت الثاني' });

    var fields = el('div', { class: 'fields' }, [
      field('عنوان القصيدة', input('title', { maxlength: '200', required: true }), { full: true }),
      el('div', { class: 'field' }, [el('span', { text: 'الشكل' }), seg]),
      field('البحر', input('meter', { list: 'meters', placeholder: 'مثلًا: الكامل' })),
      field('الغرض', input('theme', { list: 'themes', placeholder: 'مثلًا: غزل' })),
      field('أولوية الظهور', input('sort', { type: 'number', step: '1' }), { help: 'الرقم الأكبر يظهر أولًا في الفهرس. اتركه ٠ للترتيب حسب الأحدث.' }),
      field('نص القصيدة', body, { full: true, help: 'كل بيت في سطر، وافصل بين الصدر والعجز بـ *** (أو |). اترك سطرًا فارغًا بين المقاطع.' }),
      field('تقديم أو مناسبة القصيدة (اختياري)', input('intro', { tag: 'textarea', rows: '3' }), { full: true }),
      field('مكان الكتابة', input('place', { placeholder: 'مثلًا: شانلي أورفا' })),
      field('تاريخ الكتابة', input('written_at', { placeholder: 'مثلًا: شتاء ٢٠٢٥' })),
      el('label', { class: 'check field full' }, [published, el('span', { text: 'منشورة (أزل العلامة لحفظها مسودة لا يراها الزوار)' })]),
      dl1, dl2,
    ]);

    var pv = el('div');
    function preview() {
      pv.replaceChildren.apply(pv, [
        el('h2', { class: 'poem-title', style: 'font-size:1.8rem;text-align:center', text: f.title.value || 'عنوان القصيدة' }),
        f.intro.value ? el('p', { class: 'intro', style: 'margin:0 auto 1.2rem;font-size:1rem', text: f.intro.value }) : null,
        f.body.value.trim() ? B.renderPoem({ body: f.body.value, form: form }) : el('p', { class: 'c-empty', text: 'ستظهر القصيدة هنا كما يراها القارئ.' }),
      ].filter(Boolean));
    }
    var dirtyEl = el('span', { class: 'dirty' });
    function paintDirty() { dirtyEl.textContent = dirty ? '● تعديلات غير محفوظة' : ''; }

    var saveBtn = el('button', { type: 'button', class: 'btn primary', text: 'حفظ' });
    async function save(thenView) {
      saveBtn.disabled = true;
      var data = {
        title: f.title.value, body: f.body.value, form: form, meter: f.meter.value, theme: f.theme.value,
        intro: f.intro.value, written_at: f.written_at.value, place: f.place.value, sort: f.sort.value,
        status: published.checked ? 'published' : 'draft',
      };
      try {
        var r = id ? await call('/api/admin/poems/' + id, { method: 'PUT', body: data }) : await call('/api/admin/poems', { method: 'POST', body: data });
        dirty = false; paintDirty();
        B.toast('حُفظت القصيدة');
        if (!id) { id = r.id; }
        if (thenView && data.status === 'published') window.open('/p/' + id, '_blank');
      } catch (e) { B.toast(e.message); }
      finally { saveBtn.disabled = false; }
    }
    saveBtn.addEventListener('click', function () { save(false); });
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (tab === 'edit') save(false); }
    }
    document.removeEventListener('keydown', window.__barqKey || function () {});
    window.__barqKey = onKey;
    document.addEventListener('keydown', onKey);

    preview();
    return el('div', {}, [
      el('div', { class: 'a-h' }, [
        el('h2', { text: id ? 'تحرير قصيدة' : 'قصيدة جديدة' }),
        el('button', { type: 'button', class: 'btn', text: '→ رجوع إلى القصائد', onclick: function () { open('poems'); } }),
      ]),
      el('div', { class: 'editor' }, [
        el('div', {}, [
          el('div', { class: 'panel' }, [fields]),
          el('div', { class: 'bar' }, [
            saveBtn,
            el('button', { type: 'button', class: 'btn', text: 'حفظ ثم عرض', onclick: function () { save(true); } }),
            dirtyEl,
            el('span', { class: 'sp' }),
            el('small', { style: 'color:var(--soft)', text: 'اختصار الحفظ: Ctrl + S' }),
          ]),
        ]),
        el('aside', { class: 'preview' }, [el('p', { class: 'preview-label', text: 'معاينة حيّة' }), pv]),
      ]),
    ]);
  }

  // ── التعليقات ──
  function commentRow(c, onChange) {
    var row = el('div', { class: 'r c-row' });
    function paint() {
      row.replaceChildren(
        el('div', { class: 'r-main' }, [
          el('div', { class: 'r-sub' }, [
            el('b', { style: 'color:var(--ink)', text: c.name }),
            el('span', { text: 'على «' + (c.title || 'قصيدة محذوفة') + '»' }),
            el('span', { text: B.ago(c.created_at) }),
            c.approved ? null : el('span', { class: 'pill pending', text: 'بانتظار المراجعة' }),
          ]),
          el('div', { class: 'c-body', text: c.body }),
        ]),
        el('div', { class: 'r-act' }, [
          el('button', { type: 'button', class: 'btn', text: c.approved ? 'إخفاء' : 'اعتماد', onclick: async function () {
            try {
              await call('/api/admin/comments/' + c.id, { method: 'PATCH', body: { approved: !c.approved } });
              c.approved = c.approved ? 0 : 1;
              pendingCount += c.approved ? -1 : 1; paintTabs();
              paint();
            } catch (e) { B.toast(e.message); }
          } }),
          el('button', { type: 'button', class: 'btn danger', text: 'حذف', onclick: async function () {
            if (!confirm('حذف هذا التعليق؟')) return;
            try {
              await call('/api/admin/comments/' + c.id, { method: 'DELETE' });
              if (!c.approved) { pendingCount--; paintTabs(); }
              row.remove();
              if (onChange) onChange();
            } catch (e) { B.toast(e.message); }
          } }),
        ])
      );
    }
    paint();
    return row;
  }

  async function viewComments() {
    var filter = 'all';
    var wrap = el('div', { class: 'rows' });
    var seg = el('div', { class: 'seg' });
    async function load() {
      seg.replaceChildren(
        el('button', { type: 'button', class: filter === 'all' ? 'on' : '', text: 'الكل', onclick: function () { filter = 'all'; load(); } }),
        el('button', { type: 'button', class: filter === 'pending' ? 'on' : '', text: 'بانتظار المراجعة', onclick: function () { filter = 'pending'; load(); } })
      );
      var list = await call('/api/admin/comments' + (filter === 'pending' ? '?status=pending' : ''));
      if (filter === 'all') { pendingCount = list.filter(function (c) { return !c.approved; }).length; paintTabs(); }
      wrap.replaceChildren.apply(wrap, list.length ? list.map(function (c) { return commentRow(c); }) : [el('p', { class: 'empty', text: 'لا تعليقات هنا.' })]);
    }
    await load();
    return el('div', {}, [el('div', { class: 'a-h' }, [el('h2', { text: 'التعليقات' }), seg]), wrap]);
  }

  // ── الإعدادات ──
  async function viewSettings() {
    var s = await call('/api/admin/settings');
    var f = {};
    function inp(key, label, opts) {
      opts = opts || {};
      var n = el(opts.area ? 'textarea' : 'input', { id: 's_' + key, rows: opts.rows || null });
      n.value = s[key] || '';
      n.addEventListener('input', function () { dirty = true; });
      f[key] = n;
      return el('div', { class: 'field' + (opts.full ? ' full' : '') }, [el('label', { for: n.id, text: label }), n, opts.help ? el('small', { text: opts.help }) : null]);
    }
    function chk(key, label) {
      var n = el('input', { type: 'checkbox' });
      n.checked = s[key] === '1';
      n.addEventListener('change', function () { dirty = true; });
      f[key] = n;
      return el('label', { class: 'check field full' }, [n, el('span', { text: label })]);
    }
    var btn = el('button', { type: 'button', class: 'btn primary', text: 'حفظ الإعدادات' });
    btn.addEventListener('click', async function () {
      var data = {};
      Object.keys(f).forEach(function (k) { data[k] = f[k].type === 'checkbox' ? (f[k].checked ? '1' : '0') : f[k].value; });
      btn.disabled = true;
      try { await call('/api/admin/settings', { method: 'PUT', body: data }); dirty = false; B.toast('حُفظت الإعدادات'); }
      catch (e) { B.toast(e.message); }
      finally { btn.disabled = false; }
    });
    return el('div', {}, [
      el('div', { class: 'a-h' }, [el('h2', { text: 'الإعدادات' })]),
      el('section', { class: 'panel' }, [el('h3', { text: 'الموقع' }), el('div', { class: 'fields' }, [
        inp('site_title', 'اسم الديوان'),
        inp('site_tagline', 'الوصف القصير'),
        inp('hero_verse', 'بيت الواجهة (اختياري)', { full: true, help: 'بيت يظهر في أعلى الصفحة الرئيسية، بصيغة: الصدر *** العجز. اتركه فارغًا ليُعرض كل يوم بيتٌ من قصائد الديوان تلقائيًا.' }),
        inp('footer_note', 'نص التذييل', { full: true }),
      ])]),
      el('section', { class: 'panel' }, [el('h3', { text: 'الشاعر' }), el('div', { class: 'fields' }, [
        inp('poet_kunya', 'اللقب / الكنية'),
        inp('poet_short', 'الاسم المختصر'),
        inp('poet_name', 'الاسم الكامل', { full: true }),
        inp('poet_birth', 'المولد', { full: true }),
        inp('poet_study', 'الدراسة', { full: true }),
        inp('travels', 'البلاد التي زارها', { full: true, help: 'افصل بينها بفاصلة (،).' }),
        inp('about', 'نبذة «عن الشاعر»', { full: true, area: true, rows: 9, help: 'اترك سطرًا فارغًا بين الفقرات.' }),
      ])]),
      el('section', { class: 'panel' }, [el('h3', { text: 'التعليقات' }), el('div', { class: 'fields' }, [
        chk('comments_enabled', 'السماح بالتعليقات على القصائد'),
        chk('comments_moderation', 'مراجعة التعليقات قبل ظهورها (لن يظهر تعليق حتى تعتمده)'),
      ])]),
      el('div', { class: 'bar' }, [btn]),
    ]);
  }

  // ── أدوات ──
  function parseImport(text) {
    var KEYS = { 'البحر': 'meter', 'الغرض': 'theme', 'المكان': 'place', 'التاريخ': 'written_at', 'تقديم': 'intro', 'المناسبة': 'intro', 'الشكل': 'form' };
    return text.replace(/\r/g, '').split(/^\s*={3,}\s*$/m).map(function (block) {
      var lines = block.split('\n');
      while (lines.length && !lines[0].trim()) lines.shift();
      if (!lines.length) return null;
      var p = { title: lines.shift().replace(/^#+\s*/, '').trim(), status: 'published' };
      while (lines.length) {
        var m = lines[0].trim().match(/^(البحر|الغرض|المكان|التاريخ|تقديم|المناسبة|الشكل)\s*[:：]\s*(.*)$/);
        if (!m) break;
        p[KEYS[m[1]]] = m[2].trim();
        lines.shift();
      }
      p.body = lines.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
      if (p.form) p.form = /تفعيل|حر|نثر/.test(p.form) ? 'free' : 'amudi';
      else p.form = B.parsePoem(p.body, 'amudi').some(function (s) { return s.some(function (v) { return v.b; }); }) ? 'amudi' : 'free';
      return p.title && p.body ? p : null;
    }).filter(Boolean);
  }

  async function viewTools() {
    // كلمة المرور
    var cur = el('input', { type: 'password', autocomplete: 'current-password', id: 'pw_cur' });
    var nx = el('input', { type: 'password', autocomplete: 'new-password', id: 'pw_new' });
    var nx2 = el('input', { type: 'password', autocomplete: 'new-password', id: 'pw_new2' });
    var pwBtn = el('button', { type: 'button', class: 'btn primary', text: 'تغيير كلمة المرور', onclick: async function () {
      if (nx.value !== nx2.value) return B.toast('كلمتا المرور الجديدتان غير متطابقتين');
      pwBtn.disabled = true;
      try {
        var r = await call('/api/admin/password', { method: 'POST', body: { current: cur.value, next: nx.value } });
        token = r.token; localStorage.setItem('barq_admin', token);
        cur.value = nx.value = nx2.value = '';
        B.toast('تغيّرت كلمة المرور، وخرجت الأجهزة الأخرى');
      } catch (e) { B.toast(e.message); }
      finally { pwBtn.disabled = false; }
    } });

    // الاستيراد
    var area = el('textarea', { rows: '12', class: 'body', style: 'min-height:260px', placeholder: 'الصق القصائد هنا…' });
    var out = el('div', { class: 'import-out' });
    var parsed = [];
    area.addEventListener('input', function () {
      parsed = parseImport(area.value);
      out.textContent = parsed.length ? 'وُجدت ' + B.num(parsed.length) + ' قصيدة: ' + parsed.map(function (p) { return '«' + p.title + '»'; }).join('، ') : '';
    });
    var impBtn = el('button', { type: 'button', class: 'btn primary', text: 'استيراد', onclick: async function () {
      if (!parsed.length) return B.toast('لم أجد قصائد بالصيغة المطلوبة');
      if (!confirm('استيراد ' + parsed.length + ' قصيدة ونشرها؟')) return;
      impBtn.disabled = true;
      try { var r = await call('/api/admin/import', { method: 'POST', body: { poems: parsed } }); B.toast('استُوردت ' + B.num(r.imported) + ' قصيدة'); area.value = ''; parsed = []; out.textContent = ''; }
      catch (e) { B.toast(e.message); }
      finally { impBtn.disabled = false; }
    } });

    var expBtn = el('button', { type: 'button', class: 'btn', text: 'تنزيل نسخة احتياطية (JSON)', onclick: async function () {
      try {
        var data = await call('/api/admin/export');
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        var a = el('a', { href: URL.createObjectURL(blob), download: 'sifr-albarqaa-' + new Date().toISOString().slice(0, 10) + '.json' });
        document.body.appendChild(a); a.click(); a.remove();
      } catch (e) { B.toast(e.message); }
    } });

    return el('div', {}, [
      el('div', { class: 'a-h' }, [el('h2', { text: 'أدوات' })]),
      el('section', { class: 'panel' }, [
        el('h3', { text: 'استيراد عدة قصائد دفعة واحدة' }),
        el('small', { style: 'color:var(--soft)', text: 'افصل بين القصائد بسطر فيه === . السطر الأول عنوان القصيدة، وبعده أسطر اختيارية للبحر والغرض والمكان والتاريخ، ثم النص:' }),
        el('pre', { class: 'fmt', text: 'عنوان القصيدة الأولى\nالبحر: الكامل\nالغرض: حنين\nصدر البيت   ***   عجز البيت\nصدر البيت   ***   عجز البيت\n===\nعنوان القصيدة الثانية\nالشكل: تفعيلة\nسطر أول\nسطر ثانٍ' }),
        el('div', { class: 'field', style: 'margin-top:.8rem' }, [area]),
        out,
        el('div', { class: 'bar' }, [impBtn]),
      ]),
      el('div', { class: 'grid2' }, [
        el('section', { class: 'panel' }, [
          el('h3', { text: 'تغيير كلمة المرور' }),
          el('div', { class: 'fields', style: 'grid-template-columns:1fr' }, [
            el('div', { class: 'field' }, [el('label', { for: 'pw_cur', text: 'الحالية' }), cur]),
            el('div', { class: 'field' }, [el('label', { for: 'pw_new', text: 'الجديدة (٨ أحرف على الأقل)' }), nx]),
            el('div', { class: 'field' }, [el('label', { for: 'pw_new2', text: 'أعد كتابة الجديدة' }), nx2]),
          ]),
          el('div', { class: 'bar' }, [pwBtn]),
        ]),
        el('section', { class: 'panel' }, [
          el('h3', { text: 'النسخ الاحتياطي' }),
          el('p', { style: 'color:var(--soft);margin-top:0', text: 'نزّل نسخة كاملة من القصائد والتعليقات والإعدادات، واحفظها عندك بين حين وآخر.' }),
          expBtn,
        ]),
      ]),
    ]);
  }

  if (token) shell(); else showLogin();
})();
