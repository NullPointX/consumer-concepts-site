/* OCC flipbook (2026-12-30). Pairs with /assets/flipbook.css. No libraries.
   Each .flipbook holds .leaf elements in reading order. Leaf i shows its front on the
   right; once flipped, its back shows on the left. Drag a page (mouse or touch), click it,
   use the buttons, or the arrow keys when the book has focus. */
(function () {
  'use strict';
  function init(book) {
    var leaves = Array.prototype.slice.call(book.querySelectorAll('.leaf'));
    var stage = book.closest('.flip-stage');
    var prevBtn = stage && stage.querySelector('.flip-btn.prev');
    var nextBtn = stage && stage.querySelector('.flip-btn.next');
    var count = stage && stage.querySelector('.flip-count');
    var labels = (book.getAttribute('data-labels') || '').split('|');
    var cur = 0;                                   /* number of flipped leaves */

    function layout() {
      leaves.forEach(function (lf, i) {
        var flipped = i < cur;
        lf.classList.toggle('flipped', flipped);
        /* flipped leaves stack left (last flipped on top); unflipped stack right (next on top) */
        lf.style.setProperty('--z', flipped ? i + 1 : leaves.length - i + 1);
        lf.classList.toggle('peel-target', i === cur);
        lf.setAttribute('aria-hidden', String(!(i === cur || i === cur - 1)));
      });
      book.setAttribute('data-state', cur === 0 ? 'closed' : cur === leaves.length ? 'end' : 'open');
      if (prevBtn) prevBtn.disabled = cur === 0;
      if (nextBtn) nextBtn.disabled = cur === leaves.length;
      if (count) count.textContent = labels[cur] || '';
    }
    function go(n) {
      n = Math.max(0, Math.min(leaves.length, n));
      if (n === cur) return;
      var lf = leaves[n > cur ? cur : n];
      lf.classList.add('turning');
      lf.style.setProperty('--z', 99);
      cur = n;
      setTimeout(function () { lf.classList.remove('turning'); layout(); }, 900);
      lf.classList.toggle('flipped', n > leaves.indexOf(lf));
      if (prevBtn) prevBtn.disabled = cur === 0;
      if (nextBtn) nextBtn.disabled = cur === leaves.length;
      book.setAttribute('data-state', cur === 0 ? 'closed' : cur === leaves.length ? 'end' : 'open');
      if (count) count.textContent = labels[cur] || '';
    }

    /* drag to turn: horizontal movement maps to the leaf angle */
    var drag = null;
    book.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button')) return;
      var lf = e.target.closest('.leaf');
      if (!lf) return;
      var i = leaves.indexOf(lf), flipped = i < cur;
      if (!(i === cur || i === cur - 1)) return;
      drag = { lf: lf, i: i, flipped: flipped, x: e.clientX, w: book.getBoundingClientRect().width / 2, moved: false, id: e.pointerId };
      lf.style.setProperty('--z', 99);
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) { drag.moved = true; drag.lf.classList.add('dragging', 'turning'); try { book.setPointerCapture(e.pointerId); } catch (_) {} }
      var base = drag.flipped ? -180 : 0;
      var ang = Math.max(-180, Math.min(0, base + (dx / (drag.w * 2)) * 180 * 1.15));
      drag.lf.style.setProperty('--turn', ang + 'deg');
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      d.lf.classList.remove('dragging');
      var ang = parseFloat(d.lf.style.getPropertyValue('--turn')) || (d.flipped ? -180 : 0);
      d.lf.style.removeProperty('--turn');
      if (!d.moved) {                               /* a click: turn the way the page faces */
        d.lf.classList.remove('turning');
        go(d.flipped ? cur - 1 : cur + 1);
        return;
      }
      var target = ang < -90 ? d.i + 1 : d.i;      /* past halfway: complete the turn */
      if (target !== cur) go(target); else { d.lf.classList.remove('turning'); layout(); }
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);

    if (prevBtn) prevBtn.addEventListener('click', function () { go(cur - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(cur + 1); });
    book.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    layout();

    /* first time the book scrolls into view, open it a crack to show it turns */
    if ('IntersectionObserver' in window && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        if (cur !== 0) return;
        var lf = leaves[0];
        setTimeout(function () {
          if (cur !== 0 || drag) return;
          lf.classList.add('turning'); lf.style.setProperty('--turn', '-28deg');
          setTimeout(function () { lf.style.removeProperty('--turn'); setTimeout(function () { lf.classList.remove('turning'); }, 900); }, 700);
        }, 600);
      }, { threshold: 0.6 });
      io.observe(book);
    }
  }
  function boot() { document.querySelectorAll('.flipbook').forEach(init); }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
}());
