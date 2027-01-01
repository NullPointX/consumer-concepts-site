/* OCC motion layer (2026-12-30). Pairs with /assets/motion.css. No libraries.
   Scroll reveals, HUD text decode, count-ups, card spotlight, steel-panel tilt,
   scroll progress bar, scan sweep. Turns itself off for prefers-reduced-motion. */
(function () {
  'use strict';
  window.__occMotion = true;
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    if (reduce || !('IntersectionObserver' in window)) { root.classList.add('mo-done'); return; }

    /* ---------- chrome: progress bar + scan sweep ---------- */
    var bar = document.createElement('div'); bar.className = 'occ-progress'; bar.setAttribute('aria-hidden', 'true');
    var sweep = document.createElement('div'); sweep.className = 'occ-sweep'; sweep.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar); document.body.appendChild(sweep);
    var ticking = false;
    function progress() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', h > 0 ? Math.min(1, window.scrollY / h).toFixed(4) : 0);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });
    progress();

    /* ---------- tag elements for reveal ---------- */
    var main = document.getElementById('main') || document.body;
    var plan = [
      ['.section-id', 'left'],
      ['.section-header h2, .frame > h2, .band h2, .registry-entry h3', 'wipe'],
      ['.section-header > p', 'right'],
      ['.directive', 'left'],
      ['.product, .division, .registry-entry, .screen-card, .plan, .memo-card', 'zoom'],
      ['.faq details, .memo-head, .notice, .steel-card, .record > *, .doc > *, .final-cta > *, .actions, .fact', 'up'],
      ['.frame img, .band img', 'up']
    ];
    var tagged = [];
    plan.forEach(function (row) {
      main.querySelectorAll(row[0]).forEach(function (el) {
        if (el.hasAttribute('data-rv')) return;
        if (el.closest('.hero')) return;                       /* hero animates on load in CSS */
        if (el.parentElement && el.parentElement.closest('[data-rv]')) return;  /* no nested reveals */
        if (el.querySelector('[data-rv]')) return;
        el.setAttribute('data-rv', row[1]);
        tagged.push(el);
      });
    });
    /* stagger siblings that arrive together (cards in a grid, directives in a list) */
    tagged.forEach(function (el) {
      var p = el.parentElement, n = 0;
      if (!p) return;
      for (var c = p.firstElementChild; c && c !== el; c = c.nextElementSibling) if (c.hasAttribute('data-rv') && c.getAttribute('data-rv') === el.getAttribute('data-rv')) n++;
      if (el.matches('.doc > *')) n = 0;                       /* long articles: no build-up delay */
      el.style.setProperty('--i', Math.min(n, 6));
    });
    var frames = Array.prototype.slice.call(main.querySelectorAll('.frame'));
    frames.forEach(function (f) { if (!f.closest('.hero')) f.setAttribute('data-rv-frame', ''); });

    /* ---------- HUD text decode for section ids ---------- */
    var GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#<>';
    function decode(el) {
      var nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      while (w.nextNode()) if (w.currentNode.nodeValue.trim()) nodes.push({ n: w.currentNode, t: w.currentNode.nodeValue });
      if (!nodes.length) return;
      el.setAttribute('aria-label', el.textContent.trim());
      var start = null, dur = 750;
      function frame(ts) {
        if (start === null) start = ts;
        var k = Math.min(1, (ts - start) / dur);
        nodes.forEach(function (o) {
          var keep = Math.floor(o.t.length * k), out = o.t.slice(0, keep);
          for (var i = keep; i < o.t.length; i++) out += /\s/.test(o.t[i]) ? o.t[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          o.n.nodeValue = out;
        });
        if (k < 1) requestAnimationFrame(frame); else { nodes.forEach(function (o) { o.n.nodeValue = o.t; }); el.removeAttribute('aria-label'); }
      }
      requestAnimationFrame(frame);
    }

    /* ---------- count-ups ("01", "$8", "50") ---------- */
    function countUp(el) {
      var m = /^(\D*)(\d{1,4})(\D*)$/.exec(el.textContent.trim());
      if (!m) return;
      var pre = m[1], end = parseInt(m[2], 10), post = m[3], pad = m[2].length, start = null, dur = 900;
      el.setAttribute('aria-label', el.textContent.trim());
      function frame(ts) {
        if (start === null) start = ts;
        var k = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - k, 3);
        var v = String(Math.round(end * e)); while (v.length < pad) v = '0' + v;
        el.textContent = pre + v + post;
        if (k < 1) requestAnimationFrame(frame); else el.removeAttribute('aria-label');
      }
      requestAnimationFrame(frame);
    }

    /* ---------- the observer ---------- */
    /* clipped (wipe) elements have no visible area, so watch their parent instead */
    var watch = new Map();
    function track(el) {
      var t = el.getAttribute('data-rv') === 'wipe' && el.parentElement ? el.parentElement : el;
      if (!watch.has(t)) watch.set(t, []);
      watch.get(t).push(el);
      io.observe(t);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        /* reveal on entry, or straight away if it is already above the screen (anchor jumps, restored scroll) */
        if (!en.isIntersecting && en.boundingClientRect.bottom > 0) return;
        io.unobserve(en.target);
        (watch.get(en.target) || [en.target]).forEach(reveal);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    function reveal(el) {
        if (el.classList.contains('in')) return;
        el.classList.add('in');
        if (el.classList.contains('section-id')) setTimeout(function () { decode(el); }, 120);
        el.querySelectorAll('.registry-no, .plan .price').forEach(countUp);
        if (el.matches('.registry-no, .price')) countUp(el);
        setTimeout(function () { el.classList.add('done'); }, 1500);
    }
    tagged.forEach(track);
    frames.forEach(function (f) { if (f.hasAttribute('data-rv-frame')) track(f); });

    /* ---------- pointer spotlight on cards ---------- */
    if (finePointer) {
      var CARDS = '.product, .division, .memo-card, .registry-entry, .screen-card, .plan, .directive';
      var pending = null, lastEv = null;
      document.addEventListener('pointermove', function (e) {
        lastEv = e;
        if (pending) return;
        pending = requestAnimationFrame(function () {
          pending = null;
          var card = lastEv.target.closest && lastEv.target.closest(CARDS);
          if (!card) return;
          var r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (lastEv.clientX - r.left) + 'px');
          card.style.setProperty('--my', (lastEv.clientY - r.top) + 'px');
        });
      }, { passive: true });

      /* ---------- steel panel 3D tilt ---------- */
      document.querySelectorAll('.steel-card').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          card.classList.add('tilting');
          card.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
          card.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', function () {
          card.classList.remove('tilting');
          card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg');
        });
      });
    }
  });
}());
