// Avyaan CNC ERP Guide: menu toggle, search, image zoom, "on this page" highlight. No libraries; works from file://.
(function () {
  var root = window.GUIDE_ROOT || '';
  var index = window.GUIDE_INDEX || [];

  // ---- mobile menu ----
  var toggle = document.querySelector('.nav-toggle');
  if (toggle) toggle.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  document.addEventListener('click', function (e) {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.sidebar') && !e.target.closest('.nav-toggle')) document.body.classList.remove('nav-open');
  });
  var active = document.querySelector('.sidebar a.active');
  if (active) active.scrollIntoView({ block: 'center' });

  // ---- search ----
  var q = document.getElementById('q');
  var box = document.getElementById('results');
  var sel = -1;
  function escHtml(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(text, words) {
    var out = escHtml(text);
    words.forEach(function (w) { out = out.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); });
    return out;
  }
  function snippet(text, word, phrase) {
    var low = text.toLowerCase();
    var i = phrase ? low.indexOf(phrase) : -1;
    if (i < 0) i = low.indexOf(word);
    if (i < 0) return '';
    var s = Math.max(0, i - 50);
    return (s > 0 ? '…' : '') + text.slice(s, i + 90) + '…';
  }
  function search(term) {
    var words = term.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) return [];
    var hits = [];
    index.forEach(function (p) {
      var t = p.t.toLowerCase(), x = p.x.toLowerCase();
      var all = words.every(function (w) { return t.indexOf(w) >= 0 || x.indexOf(w) >= 0 || p.h.some(function (h) { return h[1].toLowerCase().indexOf(w) >= 0; }); });
      if (!all) return;
      var score = 0, head = null;
      words.forEach(function (w) {
        if (t.indexOf(w) >= 0) score += 20;
        p.h.forEach(function (h) { if (h[1].toLowerCase().indexOf(w) >= 0) { score += 6; if (!head) head = h; } });
        var n = x.split(w).length - 1; score += Math.min(n, 10);
      });
      var phrase = words.length > 1 ? words.join(' ') : '';
      if (phrase) { score += 10 * Math.min(x.split(phrase).length - 1, 5) + (t.indexOf(phrase) >= 0 ? 30 : 0); }
      hits.push({ p: p, score: score, head: head, snip: head ? '' : snippet(p.x, words[0], phrase) });
    });
    return hits.sort(function (a, b) { return b.score - a.score; }).slice(0, 12).map(function (h) { h.words = words; return h; });
  }
  function show(term) {
    var hits = search(term);
    sel = -1;
    if (!term.trim()) { box.hidden = true; return; }
    box.innerHTML = hits.length ? hits.map(function (h) {
      var url = root + h.p.u + (h.head ? '#' + h.head[0] : '');
      var sub = h.head ? '§ ' + mark(h.head[1], h.words) : mark(h.snip, h.words);
      return '<a href="' + url + '"><div class="r-title">' + mark(h.p.t, h.words) + '</div><div class="r-sub">' + sub + '</div></a>';
    }).join('') : '<div class="empty">No match. Try a field name, a screen or an error message.</div>';
    box.hidden = false;
  }
  if (q && box) {
    var timer;
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { show(q.value); }, 120); });
    q.addEventListener('keydown', function (e) {
      var items = box.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
      } else if (e.key === 'Enter') {
        var go = items[sel >= 0 ? sel : 0]; if (go) location.href = go.getAttribute('href');
      } else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== q && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.hidden = true; });
  }

  // ---- image zoom ----
  var lb = document.getElementById('lightbox');
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.zoom');
    if (!a || !lb) return;
    e.preventDefault();
    lb.querySelector('img').src = a.getAttribute('href');
    lb.querySelector('.lightbox-cap').textContent = (a.querySelector('img') || {}).alt || '';
    lb.hidden = false;
  });
  if (lb) lb.addEventListener('click', function () { lb.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb) lb.hidden = true; });

  // ---- "on this page" highlight ----
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) { links.forEach(function (a) { a.classList.remove('on'); }); map[en.target.id].classList.add('on'); }
      });
    }, { rootMargin: '-60px 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var h = document.getElementById(id); if (h) obs.observe(h); });
  }
})();
