(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // Hover or focus a year in the chart to read its counts.
  function tips() {
    all('.chart').forEach(function (chart) {
      var names = all('a', chart)[0].getAttribute('aria-label').replace(/^\d+: /, '').split(', ').map(function (s) { return s.replace(/ \d+$/, ''); });
      function hide() { var t = $('.tip'); if (t) t.remove(); }
      function show(e) {
        var a = e.target.closest('a'); hide(); if (!a) return;
        var tip = document.createElement('div'), n = a.dataset.n.split(','); tip.className = 'tip';
        var y = document.createElement('div'); y.textContent = a.dataset.year; tip.appendChild(y);
        ['a', 'p', 's'].forEach(function (c, i) {
          var row = document.createElement('div'), k = document.createElement('i'), b = document.createElement('b');
          k.className = c; b.textContent = n[i]; row.append(k, b, names[i]); tip.appendChild(row);
        });
        document.body.appendChild(tip);
        var r = a.getBoundingClientRect(), w = tip.offsetWidth;
        tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
        tip.style.top = Math.max(scrollY + 4, r.top + scrollY - tip.offsetHeight - 8) + 'px';
      }
      if (matchMedia('(hover:hover)').matches) { chart.addEventListener('mouseover', show); chart.addEventListener('mouseleave', hide); }
      chart.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) show(e); });
      chart.addEventListener('focusout', hide); chart.addEventListener('click', hide);
    });
  }

  // Results page: type, kind, year and text filters over the static list.
  function results() {
    var box = $('#results'); if (!box) return;
    var st = { t: '', k: '', c: '', y: '', q: '' }, types = { papers: 'a', patents: 'p', standards: 's' };
    var rows = all('.yr li', box).map(function (li) { return { li: li, t: li.dataset.t, k: li.dataset.k, c: li.dataset.c, y: li.closest('.yr').dataset.y, s: li.textContent.toLowerCase() }; });
    function draw() {
      var words = st.q.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      rows.forEach(function (r) {
        var ok = (!st.t || r.t === st.t) && (!st.k || r.k === st.k) && (!st.c || r.c === st.c) && (!st.y || r.y === st.y) && words.every(function (w) { return r.s.indexOf(w) >= 0; });
        r.li.hidden = !ok; if (ok) n++;
      });
      all('.yr', box).forEach(function (s) { s.hidden = !$('li:not([hidden])', s); });
      $('#count').textContent = n; $('#none').hidden = n > 0; $('#clear').hidden = !(st.t || st.y || st.q);
      all('[data-type]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.type === st.t); });
      all('.kinds', box).forEach(function (g) { g.hidden = g.dataset.for !== st.t || (!!g.dataset.under && g.dataset.under !== st.k); });
      all('[data-kind]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.kind === st.k); });
      all('[data-country]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.country === st.c); });
      $('.chart', box).classList.toggle('on', !!st.y);
      all('.chart a', box).forEach(function (a) { if (a.dataset.year === st.y) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      $('#year').value = st.y; if ($('#q').value !== st.q) $('#q').value = st.q;
    }
    function fromHash() {
      var h = location.hash.slice(1);
      if (types[h]) { st.t = types[h]; st.k = st.c = ''; st.y = ''; } else if (/^y\d{4}$/.test(h)) { st.y = h.slice(1); st.t = st.k = st.c = ''; }
      draw();
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]'), a = e.target.closest('.chart a'), k = e.target.closest('[data-kind]'), c = e.target.closest('[data-country]');
      if (b) { st.t = b.dataset.type; st.k = st.c = ''; draw(); }
      if (k) { st.k = k.dataset.kind; st.c = ''; draw(); }
      if (c) { st.c = c.dataset.country; draw(); }
      if (a) { e.preventDefault(); st.y = st.y === a.dataset.year ? '' : a.dataset.year; draw(); }
      if (e.target.id === 'clear') { st = { t: '', k: '', c: '', y: '', q: '' }; draw(); $('#q').focus(); }
    });
    $('#year').addEventListener('change', function () { st.y = this.value; draw(); });
    $('#q').addEventListener('input', function () { st.q = this.value; draw(); });
    $('.filters').addEventListener('submit', function (e) { e.preventDefault(); });
    st.q = new URLSearchParams(location.search).get('q') || '';
    addEventListener('hashchange', fromHash); fromHash();
  }

  // Research demos load and play only while they are on screen.
  function demos() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) e.target.play().catch(function () {}); else e.target.pause(); });
    }, { threshold: 0.35 });
    all('.area video').forEach(function (v) { seen.observe(v); });
  }

  // YouTube: swap the still for the player on click. YouTube refuses players on pages
  // opened from disk, so there the link simply opens youtube.com.
  function videos() {
    all('[data-yt]').forEach(function (a) {
      var img = $('img', a); img.addEventListener('error', function () { img.remove(); });
      if (!/^https?:$/.test(location.protocol)) return;
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&rel=0&playsinline=1';
        f.title = a.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
        a.replaceWith(f); f.focus();
      });
    });
  }

  // People page: the professor and student tabs follow the address (#professor, #students).
  function tabs() {
    var links = all('[data-tab]'); if (!links.length) return;
    function fromHash() {
      var h = location.hash.slice(1), on = links.some(function (a) { return a.dataset.tab === h; }) ? h : links[0].dataset.tab;
      links.forEach(function (a) { if (a.dataset.tab === on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      all('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== on; });
    }
    addEventListener('hashchange', fromHash); fromHash();
  }

  function photos() {
    var box = $('dialog.viewer'); if (!box || !box.showModal) return;
    var shots = all('[data-photo]'), img = $('img', box), cap = $('p', box), at = 0;
    function show(i) { at = (i + shots.length) % shots.length; img.src = shots[at].href; img.alt = cap.textContent = shots[at].dataset.photo; }
    shots.forEach(function (s, i) { s.addEventListener('click', function (e) { e.preventDefault(); show(i); box.showModal(); }); });
    $('[data-prev]', box).addEventListener('click', function () { show(at - 1); });
    $('[data-next]', box).addEventListener('click', function () { show(at + 1); });
    $('[data-close]', box).addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  }
  tips(); results(); demos(); tabs(); videos(); photos();
})();
