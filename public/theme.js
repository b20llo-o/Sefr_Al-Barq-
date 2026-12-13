(function () {
  try {
    var t = localStorage.getItem('barq_theme');
    if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    var f = localStorage.getItem('barq_size');
    if (f) document.documentElement.style.setProperty('--poem-scale', f);
  } catch (e) {}
})();
