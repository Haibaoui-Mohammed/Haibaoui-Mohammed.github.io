/* ============================================================
   Mohammed Haibaoui — Portfolio · Shared scripts
   (theme logic lives in js/theme.js)
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Theme toggle button ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function syncThemeBtn() {
    if (!themeBtn || !window.Theme) return;
    var dark = window.Theme.get() === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeBtn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  }
  if (themeBtn && window.Theme) {
    themeBtn.addEventListener('click', function () { window.Theme.toggle(); });
    document.addEventListener('themechange', syncThemeBtn);
    syncThemeBtn();
  }

  /* ---------- Mobile menu ---------- */
  var burger = document.getElementById('hamburger');
  var links = document.getElementById('nav-links');
  function closeMenu() {
    if (!links || !burger) return;
    links.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && links) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); burger.focus(); } });
    document.addEventListener('click', function (e) {
      if (!links.contains(e.target) && !burger.contains(e.target)) closeMenu();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) closeMenu(); });
  }

  /* ---------- Generic filters (+ live result count) ---------- */
  document.querySelectorAll('.filter-bar[data-target]').forEach(function (bar) {
    var items = document.querySelectorAll(bar.getAttribute('data-target'));
    var counter = bar.parentNode.querySelector('.result-count');
    function updateCount() {
      if (!counter) return;
      var shown = Array.prototype.filter.call(items, function (i) { return !i.hidden; }).length;
      counter.textContent = 'Showing ' + shown + ' of ' + items.length;
    }
    bar.querySelectorAll('.filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bar.querySelectorAll('.filter-btn').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        var f = btn.getAttribute('data-filter');
        items.forEach(function (item) {
          var cats = (item.getAttribute('data-cat') || '').split(/\s+/);
          item.hidden = !(f === 'all' || cats.indexOf(f) !== -1);
        });
        updateCount();
      });
    });
    updateCount();
  });

  /* ---------- Hide placeholder links (href="#") until real URLs are added ----------
     Recruiters shouldn't hit dead links. Put a real URL in the HTML and the
     link (and its group) appears automatically. */
  document.querySelectorAll('.social-row a[href="#"], .footer-grid a[href="#"], .project-links a[href="#"]')
    .forEach(function (a) {
      var li = a.closest('li');
      (li || a).hidden = true;
    });
  document.querySelectorAll('.social-row, .project-links').forEach(function (g) {
    if (!g.querySelector('a:not([hidden])')) g.hidden = true;
  });
  document.querySelectorAll('.footer-grid > div').forEach(function (col) {
    var ul = col.querySelector('ul');
    if (ul && !ul.querySelector('li:not([hidden])')) col.hidden = true;
  });

  /* ---------- Profile photo fallback ---------- */
  document.querySelectorAll('img.hero-photo').forEach(function (img) {
    function fallback() {
      var d = document.createElement('div');
      d.className = 'hero-photo hero-photo-fallback';
      d.setAttribute('role', 'img');
      d.setAttribute('aria-label', img.alt);
      d.textContent = 'MH';
      img.replaceWith(d);
    }
    img.addEventListener('error', fallback);
    if (img.complete && img.naturalWidth === 0) fallback();
  });

  /* ---------- Copy-to-clipboard buttons ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      function done(ok) {
        btn.textContent = ok ? 'Copied ✓' : 'Press Ctrl+C to copy';
        setTimeout(function () { btn.textContent = label; }, 1800);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        var t = document.createElement('textarea');
        t.value = text; document.body.appendChild(t); t.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(t); done(ok);
      }
    });
  });

  /* ---------- Dynamic footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Back to top ---------- */
  var topBtn = document.createElement('button');
  topBtn.id = 'back-to-top';
  topBtn.type = 'button';
  topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(topBtn);
  var onScroll = function () { topBtn.classList.toggle('visible', window.scrollY > 500); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
})();
