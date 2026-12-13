/* سِفرُ البرقاء — أدوات مشتركة بين الديوان ولوحة الإدارة */
(function (g) {
  'use strict';

  // فواصل الصدر والعجز: *** أو ** أو | أو مسافة جدولة أو ثلاث مسافات فأكثر
  var SEP = /\s*(?:\*{2,}|\||\t+| {3,})\s*/;

  function parsePoem(body, form) {
    var stanzas = [[]];
    String(body || '')
      .replace(/\r/g, '')
      .split('\n')
      .forEach(function (raw) {
        var line = raw.trim();
        var cur = stanzas[stanzas.length - 1];
        if (!line) {
          if (cur.length) stanzas.push([]);
          return;
        }
        if (form === 'free') {
          cur.push({ a: line });
          return;
        }
        var parts = line.split(SEP).filter(Boolean);
        cur.push(parts.length >= 2 ? { a: parts[0], b: parts.slice(1).join(' ') } : { a: parts[0] || line });
      });
    return stanzas.filter(function (s) { return s.length; });
  }

  function verses(body, form) {
    return parsePoem(body, form).reduce(function (all, s) { return all.concat(s); }, []);
  }

  function verseText(v) {
    return v.b ? v.a + '   ***   ' + v.b : v.a;
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  // يرسم القصيدة: مقاطع ← أبيات ← (صدر، عجز)
  function renderPoem(poem) {
    var stanzas = parsePoem(poem.body, poem.form);
    var isAmudi = poem.form !== 'free' && stanzas.some(function (s) { return s.some(function (v) { return v.b; }); });
    var root = el('div', { class: 'poem ' + (isAmudi ? 'is-amudi' : 'is-free') });
    var idx = 0;
    stanzas.forEach(function (s) {
      var st = el('div', { class: 'stanza' });
      s.forEach(function (v) {
        var row = el('div', { class: 'verse' + (v.b ? '' : ' single'), 'data-i': idx++, tabindex: '0' });
        row.appendChild(el('span', { class: 'h h1', text: v.a }));
        if (v.b) row.appendChild(el('span', { class: 'h h2', text: v.b }));
        st.appendChild(row);
      });
      root.appendChild(st);
    });
    return root;
  }

  // تطبيع النص العربي للبحث: بلا تشكيل ولا تطويل، وتوحيد الهمزات والتاء المربوطة والألف المقصورة
  function norm(s) {
    return String(s || '')
      .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .toLowerCase();
  }

  function num(n) {
    return Number(n || 0).toLocaleString('ar-EG');
  }

  function ago(iso) {
    var d = new Date(String(iso).replace(' ', 'T') + (String(iso).indexOf('Z') < 0 ? 'Z' : ''));
    var sec = (d.getTime() - Date.now()) / 1000;
    var rtf = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
    var units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (var i = 0; i < units.length; i++) {
      if (Math.abs(sec) >= units[i][1]) return rtf.format(Math.round(sec / units[i][1]), units[i][0]);
    }
    return 'الآن';
  }

  function fmtDate(iso) {
    var d = new Date(String(iso).replace(' ', 'T') + 'Z');
    return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  async function api(path, opts) {
    opts = opts || {};
    var headers = { 'content-type': 'application/json' };
    if (opts.token) headers.authorization = 'Bearer ' + opts.token;
    var res = await fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var err = new Error((data && data.error) || 'تعذّر الاتصال، حاول مرة أخرى');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      var t = el('textarea', { style: 'position:fixed;opacity:0' });
      t.value = text;
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      t.remove();
      return ok;
    }
  }

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  g.Barq = {
    parsePoem: parsePoem, verses: verses, verseText: verseText, renderPoem: renderPoem,
    el: el, norm: norm, num: num, ago: ago, fmtDate: fmtDate, api: api, copyText: copyText, toast: toast,
  };
})(window);
