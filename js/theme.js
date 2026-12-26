/* ============================================================
   Theme manager — loaded in <head> (blocking) on EVERY page.
   Single source of truth for dark / light mode.

   Why the old version broke: every page pinned its own copy of the
   theme (localStorage is per-file on file:// in Firefox, cookies do
   not work on file://), so each page kept whatever it first saw.

   Fix: every saved choice carries a timestamp ("dark.1766012345678");
   on load we read ALL storage layers and the newest explicit choice
   wins. Layers: localStorage → cookie → window.name → ?theme= URL hop.
   Nothing is written until the visitor actually clicks the toggle.
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'theme';
  var root = document.documentElement;

  function parse(raw) {
    var m = /^(light|dark)(?:\.(\d+))?$/.exec(String(raw || ''));
    return m ? { t: m[1], ts: +(m[2] || 0) } : null;
  }
  function encode(c) { return c.t + '.' + c.ts; }

  /* ---------- storage layers ---------- */
  var layers = [
    { // 1 · localStorage
      read: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
      write: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    },
    { // 2 · cookie (works on http/https even when localStorage is blocked)
      read: function () {
        try {
          var m = document.cookie.match(new RegExp('(?:^|; )' + KEY + '=([^;]+)'));
          return m ? decodeURIComponent(m[1]) : null;
        } catch (e) { return null; }
      },
      write: function (v) {
        try { document.cookie = KEY + '=' + encodeURIComponent(v) + '; max-age=31536000; path=/; SameSite=Lax'; } catch (e) {}
      }
    },
    { // 3 · window.name (survives same-tab navigation, even on file://)
      read: function () {
        var m = /(?:^|;)theme=([a-z0-9.]+)/.exec(window.name || '');
        return m ? m[1] : null;
      },
      write: function (v) {
        if (!window.name || /^theme=[a-z0-9.]+$/.test(window.name)) window.name = 'theme=' + v;
      }
    },
    { // 4 · ?theme= query parameter (set on link clicks when storage can't be shared)
      read: function () {
        try { return new URLSearchParams(location.search).get(KEY); } catch (e) { return null; }
      },
      write: function () {}
    }
  ];

  function newestChoice() {
    var best = null;
    layers.forEach(function (l) {
      var c = parse(l.read());
      if (c && (!best || c.ts > best.ts)) best = c;
    });
    return best;
  }
  function persist(c) {
    var v = encode(c);
    layers.forEach(function (l) { l.write(v); });
  }

  /* ---------- apply ---------- */
  var choice = newestChoice();
  var mq = null;
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
  function system() { return mq && mq.matches ? 'dark' : 'light'; }

  function apply(t) {
    root.setAttribute('data-theme', t);
    try { document.dispatchEvent(new CustomEvent('themechange', { detail: t })); } catch (e) {}
  }
  function get() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  apply(choice ? choice.t : system());
  if (choice) persist(choice);            // heal stale per-page copies (same timestamp)

  // Remove the ?theme= hop parameter from the address bar once consumed
  try {
    var u = new URL(location.href);
    if (u.searchParams.has(KEY)) {
      u.searchParams.delete(KEY);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
  } catch (e) {}

  function set(t) {
    choice = { t: t, ts: Date.now() };
    root.classList.add('theme-anim');
    persist(choice);
    apply(t);
    setTimeout(function () { root.classList.remove('theme-anim'); }, 350);
  }
  function toggle() { set(get() === 'dark' ? 'light' : 'dark'); }

  /* ---------- keep everything in sync ---------- */
  // Another tab changed the theme
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { var c = newestChoice(); if (c) { choice = c; apply(c.t); } }
  });
  // Back/forward cache restored an old page
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { var c = newestChoice(); if (c) { choice = c; apply(c.t); } }
  });
  // Follow the OS setting until the visitor makes an explicit choice
  if (mq) {
    var onSys = function () { if (!choice) apply(system()); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }

  /* ---------- URL hop for file:// or blocked storage ---------- */
  var storageOK = false;
  try { localStorage.setItem('__t', '1'); storageOK = localStorage.getItem('__t') === '1'; localStorage.removeItem('__t'); } catch (e) {}
  var needsHop = location.protocol === 'file:' || !storageOK;

  function hop(e) {
    if (!needsHop || !choice) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    try {
      var u = new URL(a.href, location.href);
      if (u.protocol !== location.protocol || u.host !== location.host) return;
      if (u.pathname === location.pathname) return;               // same-page anchor
      u.searchParams.set(KEY, encode(choice));
      a.href = u.href;
    } catch (err) {}
  }
  document.addEventListener('click', hop, true);
  document.addEventListener('auxclick', hop, true);

  window.Theme = { get: get, set: set, toggle: toggle };
})();
