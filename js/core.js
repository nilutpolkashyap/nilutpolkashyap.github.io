/*
 * core.js: small helpers every other file uses. Everything hangs off one global, `Desk`.
 */
(() => {
  'use strict';
  const Desk = (window.Desk = window.Desk || {});

  /* Build DOM without innerHTML: el('button.big', { onclick }, 'Label', child) */
  Desk.el = (spec, props, ...kids) => {
    const [tag, ...cls] = spec.split('.');
    const n = document.createElement(tag || 'div');
    if (cls.length) n.className = cls.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'style') for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
      else if (k === 'data') Object.assign(n.dataset, v);
      else if (k in n && typeof v !== 'string') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
    return n;
  };

  /* An SVG from the sprite in art.js: icon('search'), icon('app-files', 'big') */
  Desk.icon = (name, cls = '') => {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', `ic ${cls}`);
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(NS, 'use');
    u.setAttribute('href', `#${name}`);
    s.append(u);
    return s;
  };

  /* A link that leaves the site */
  Desk.out = (url, label, cls = 'a.btn') =>
    Desk.el(cls, { href: url, target: '_blank', rel: 'noopener' }, label, Desk.icon('i-out'), Desk.el('span.vh', null, ' (opens in a new tab)'));

  /* A photo, or the named drawing when there is no photo */
  Desk.picture = (item, alt = '') => {
    if (item.image) return Desk.el('img', { src: item.image, alt, loading: 'lazy', decoding: 'async', draggable: 'false' });
    const d = Desk.el('div.art', alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': 'true' });
    d.innerHTML = Desk.drawings[item.art] || '';
    return d;
  };

  /* Settings that survive a reload. Storage can be blocked, so never rely on it. */
  Desk.store = {
    get(k, fallback) { try { const v = localStorage.getItem(`desk.${k}`); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem(`desk.${k}`, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  const subs = {};
  Desk.on = (name, fn) => { (subs[name] = subs[name] || []).push(fn); return () => { subs[name] = subs[name].filter((f) => f !== fn); }; };
  Desk.emit = (name, data) => (subs[name] || []).slice().forEach((fn) => fn(data));

  /* Apps register themselves here; see js/apps/ */
  Desk.apps = {};
  Desk.app = (def) => { Desk.apps[def.id] = def; };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  Desk.MONTHS = MONTHS;
  Desk.month = (ym, short) => {
    if (!ym) return 'now';
    const [y, m] = ym.split('-').map(Number);
    return `${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]} ${y}`;
  };
  Desk.monthsBetween = (a, b) => {
    const p = (s) => { const [y, m] = s.split('-').map(Number); return y * 12 + m; };
    const d = new Date();
    return p(b || `${d.getFullYear()}-${d.getMonth() + 1}`) - p(a);
  };
  Desk.span = (a, b) => {
    const n = Math.max(1, Desk.monthsBetween(a, b)), y = Math.floor(n / 12), m = n % 12;
    return [y && `${y} yr`, m && `${m} mo`].filter(Boolean).join(' ');
  };

  Desk.calm = matchMedia('(prefers-reduced-motion: reduce)');
  Desk.small = matchMedia('(max-width: 719px)');
  Desk.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
})();
