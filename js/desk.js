/*
 * desk.js: the desktop itself. Lays out the scene, builds the taskbar, Start menu, calendar and
 * menus, connects the field to the robot, and runs the one animation loop. Loaded last.
 */
(() => {
  'use strict';
  const Desk = window.Desk, C = window.CONTENT;
  const { el, icon, clamp, store, rover, small, calm } = Desk;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const desk = $('desk'), wall = $('wall'), world = $('world'), iconsEl = $('icons'), plate = $('plate'), bar = $('bar');
  const FONT = '"Desk Sans", "Ubuntu Sans", system-ui, sans-serif';

  /* ---------- Settings ---------- */

  const prefs = (Desk.prefs = {
    theme: store.get('theme', 'auto'),       // auto | day | night
    accent: store.get('accent', 'field'),
    patrol: store.get('patrol', !calm.matches),
    path: store.get('path', true),
    scan: store.get('scan', false),
    avoid: store.get('avoid', true),
    clouds: store.get('clouds', !calm.matches),
  });
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let night = 0, nightTo = 0;
  Desk.isNight = () => nightTo === 1;

  Desk.set = (key, value) => {
    prefs[key] = value;
    store.set(key, value);
    applyPrefs();
    Desk.emit('prefs', key);
  };
  function applyPrefs(first) {
    const n = prefs.theme === 'night' || (prefs.theme === 'auto' && dark.matches);
    nightTo = n ? 1 : 0;
    if (first || calm.matches) night = nightTo;
    root.dataset.theme = n ? 'night' : 'day';
    root.dataset.accent = prefs.accent;
    document.querySelector('meta[name=theme-color]').content = n ? '#14221c' : '#2a6148';
    rover.avoid = prefs.avoid; rover.sig = null;
    if (rover.patrol !== prefs.patrol) rover.setPatrol(prefs.patrol);
    fieldDirty = true;
  }
  dark.addEventListener('change', () => applyPrefs());

  /* ---------- Scene: where the name, trees, dock and icons go ---------- */

  let field = null, fieldDirty = true, dpr = 1, k = 1, W = 0, H = 0;
  const cellW = 92;
  let cellH = 92;                            // icons close up a little on short screens
  const iconApps = ['about', 'projects', 'publications', 'experience', 'awards', 'contact', 'navigator', 'terminal'];
  const spots = new Map();                   // app id -> { x, y } of its desktop icon

  function layout() {
    W = innerWidth; H = innerHeight;
    const sm = small.matches, tall = W < H * 0.95;
    const area = (Desk.area = { w: W, h: sm ? Math.round(bar.getBoundingClientRect().top) : H - 76 });
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (W * H)));
    dpr = Math.max(1, dpr);
    const S = clamp(Math.sqrt(W * H) / 1140, 0.6, 1.7);
    k = clamp(S, 0.74, 1.25);

    // Icons: a column on the left, or a grid above the taskbar on phones
    const apps = sm ? [...iconApps, 'settings'] : iconApps;
    cellH = clamp(Math.floor((area.h - 12) / apps.length), 76, 92);
    iconsEl.classList.toggle('tight', !sm && cellH < 88);
    const rows = sm ? Math.ceil(apps.length / 4) : Math.max(1, Math.floor((area.h - 12) / cellH));
    const colsN = Math.ceil(apps.length / rows);
    apps.forEach((id, i) => {
      const w = sm ? (W - 16) / 4 : cellW;
      spots.set(id, sm
        ? { x: 8 + (i % 4) * w, y: area.h - rows * 96 - 10 + Math.floor(i / 4) * 96, w, h: 90 }
        : { x: 10 + Math.floor(i / rows) * w, y: 12 + (i % rows) * cellH, w: cellW - 4, h: cellH - 4 });
    });
    for (const id of [...spots.keys()]) if (!apps.includes(id)) spots.delete(id);

    // The name: calm part of the field, lower left. Both lines share one width.
    const lx = sm ? 20 : Math.max(W * 0.098, colsN * cellW + 34);
    const lw = sm ? W - 40 : tall ? W * 0.62 : Math.min(W * 0.385, area.h * 0.8, W * 0.52 - lx);
    const c = document.createElement('canvas').getContext('2d');
    c.font = `800 100px ${FONT}`;
    const box = C.person.lettering.map((t) => { const m = c.measureText(t); return { l: -m.actualBoundingBoxLeft, w: m.actualBoundingBoxRight + m.actualBoundingBoxLeft }; });
    const fit = box.map((b) => (100 * lw) / b.w);
    const cap = Math.min(...fit) * 1.12;
    const lead = lw * 0.045;
    const sizes = fit.map((f) => Math.min(f, cap));
    const total = sizes.reduce((a, f) => a + f * 0.693, 0) + lead * (sizes.length - 1);
    let y = sm ? area.h * 0.36 : tall ? area.h * 0.66 : area.h * 0.55;
    y = Math.min(y, area.h - total - (sm ? 300 : 120));
    const topY = y;
    const lettering = C.person.lettering.map((text, i) => { y += sizes[i] * 0.693 + (i ? lead : 0); return { text, x: lx - (box[i].l * sizes[i]) / 100, y, font: `800 ${sizes[i]}px ${FONT}` }; });
    Object.assign(plate.style, { left: `${lx}px`, top: `${y + 18 * S}px`, width: `${Math.min(lw, 470)}px` });
    plate.style.setProperty('--name', `${sizes[0]}px`);
    plate.style.setProperty('--rise', `${y + 18 * S - topY}px`);

    // Trees frame the edges; one stands alone in the field
    const T = (a, b, r) => ({ x: a, y: b, r: r * S });
    const trees = !field ? [] : sm              // the still picture used without WebGL has no trees
      ? [T(W * 0.93, area.h * 0.30 - 40, 26), T(W * 0.42, -6, 30), T(W * 0.55, 4, 22), T(W * 1.0, area.h * 0.5 + 62, 34)]
      : [T(lx + lw * 0.93, y + 88 * S, 34), T(W * 0.30, 14, 26), T(W * 0.345, -12, 36), T(W * 0.40, 12, 24),
        T(W * 0.985, H * 0.80, 44), T(W * 0.955, H * 0.90, 36), T(W * 1.0, H * 0.93, 40), T(W * 0.60, H * 0.955, 30), T(W * 0.66, H * 0.985, 40), T(W * 0.72, H * 0.93, 27)];

    // The dock takes the next free place after the icons: below them, or at the top of a new column
    const iconsEnd = 12 + (((apps.length - 1) % rows) + 1) * cellH, lastCol = 10 + (colsN - 1) * cellW;
    const dock = sm ? { x: 48 * k, y: 52 * k, th: 0 }
      : area.h - iconsEnd > 92 * k ? { x: lastCol + 48 * k, y: colsN > 1 ? iconsEnd + 44 * k : area.h - 44 * k, th: 0 }
        : { x: lastCol + cellW + 48 * k, y: 12 + 40 * k, th: 0 };

    rover.setWorld({
      W: area.w, H: area.h, k, trees, dock,
      tour: sm ? [{ x: W * 0.6, y: area.h * 0.2 }, { x: W * 0.3, y: area.h * 0.24 }]
        : [{ x: lx + lw * 0.42, y: topY - 74 * S }, { x: lx + lw * 0.95, y: topY - 150 * S }, { x: lx + lw * 0.3, y: topY - 230 * S }],
    });
    Object.assign(world, { width: Math.round(W * dpr), height: Math.round(H * dpr) });

    if (field) {
      // The calm strip of field runs behind the name
      const mid = { x: W / 2, y: sm ? topY + total / 2 + 28 : tall ? topY + total / 2 : H / 2 };
      field.bake({ W, H, dpr, S, mid, lettering, trees, pivot: { x: W - 70 * S, y: 70 * S, r: sm ? Math.min(270 * S, topY - 70 * S - 12) : 270 * S } });
      fieldDirty = true;
    }
    const verb = matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click';
    plate.querySelector('.hint').textContent = sm ? 'Tap the field and the robot drives there.' : `${verb} anywhere in the field and the robot drives there. Open windows are its obstacles, so try moving one.`;
    placeIcons();
    Desk.refit();
  }

  /* ---------- Desktop icons ---------- */

  const iconNodes = new Map();
  function placeIcons() {
    for (const [id, s] of spots) {
      let n = iconNodes.get(id);
      if (!n) {
        const app = Desk.apps[id];
        n = el('a.shortcut', { href: `#${id}`, draggable: 'false' }, icon(`app-${app.icon}`), el('span', null, app.short || app.title));
        n.addEventListener('click', (e) => { e.preventDefault(); if (!n.moved) Desk.open(id); });
        dragIcon(n, id);
        iconNodes.set(id, n);
      }
      Object.assign(n.style, { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px` });
      if (!n.isConnected) iconsEl.append(n);
    }
    for (const [id, n] of iconNodes) if (!spots.has(id)) n.remove();
  }

  function dragIcon(n, id) {
    n.addEventListener('pointerdown', (e) => {
      n.moved = false;
      if (e.button || small.matches) return;
      const s = spots.get(id), sx = e.clientX, sy = e.clientY, ox = s.x, oy = s.y;
      const move = (ev) => {
        if (!n.moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!n.moved) { n.moved = true; n.setPointerCapture(e.pointerId); n.classList.add('held'); }
        s.x = clamp(ox + ev.clientX - sx, 0, W - s.w); s.y = clamp(oy + ev.clientY - sy, 0, Desk.area.h - s.h);
        n.style.left = `${s.x}px`; n.style.top = `${s.y}px`;
      };
      const end = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        n.classList.remove('held');
        if (!n.moved) return;
        // Settle on the grid, in the nearest free cell
        const cols = Math.floor((W - 10) / cellW), rows = Math.floor((Desk.area.h - 12) / cellH);
        let best = null, bd = Infinity;
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const x = 10 + i * cellW, y = 12 + j * cellH, d = (x - s.x) ** 2 + (y - s.y) ** 2;
          const onDock = x < rover.dock.x + 90 * k && x + s.w > rover.dock.x - 48 * k && y < rover.dock.y + 34 * k && y + s.h > rover.dock.y - 34 * k;
          if (d < bd && !onDock && ![...spots].some(([o, q]) => o !== id && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 40)) { bd = d; best = { x, y }; }
        }
        Object.assign(s, best || { x: ox, y: oy });
        n.style.left = `${s.x}px`; n.style.top = `${s.y}px`;
        setTimeout(() => { n.moved = false; }, 0);
      };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
  }

  /* ---------- Panels: Start, calendar and context menu. One at a time. ---------- */

  let panel = null;                          // { node, anchor, done }
  function closePanel(refocus) {
    if (!panel) return;
    const p = panel;
    panel = null;
    p.node.hidden = true;
    if (p.anchor) p.anchor.setAttribute('aria-expanded', 'false');
    if (p.done) p.done();
    if (refocus && p.anchor) p.anchor.focus();
    armBack();
  }
  function openPanel(node, anchor, done) {
    closePanel();
    node.hidden = false;
    if (anchor) anchor.setAttribute('aria-expanded', 'true');
    panel = { node, anchor, done };
    armBack();
    if (!calm.matches) node.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.9,.25,1)' });
  }
  addEventListener('pointerdown', (e) => {
    if (panel && !panel.node.contains(e.target) && !(panel.anchor && panel.anchor.contains(e.target))) { closePanel(); dismissed = e.timeStamp; }
  }, true);
  let dismissed = 0;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel) { e.preventDefault(); closePanel(true); }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openStart(); }
  });
  addEventListener('blur', () => { if (panel && panel.node.id === 'menu') closePanel(); });

  const menuEl = el('div.panel', { id: 'menu', role: 'menu', hidden: true });
  document.body.append(menuEl);
  Desk.menu = (x, y, items, from) => {
    menuEl.replaceChildren(...items.filter(Boolean).map((it) => (it === '-' ? el('hr') : el('button', {
      type: 'button', role: it.on == null ? 'menuitem' : 'menuitemcheckbox', 'aria-checked': it.on == null ? null : String(!!it.on), tabindex: '-1',
      onclick: () => { closePanel(!!from); it.run(); },
    }, it.on ? icon('i-check') : it.icon ? icon(it.icon) : el('span.ic'), it.label))));
    openPanel(menuEl, from);
    const r = menuEl.getBoundingClientRect();
    menuEl.style.left = `${clamp(x, 8, innerWidth - r.width - 8)}px`;
    menuEl.style.top = `${y + r.height > innerHeight - 8 ? Math.max(8, y - r.height) : y}px`;
    const b = menuEl.querySelector('button');
    if (b) b.focus({ preventScroll: true });
  };
  menuEl.addEventListener('keydown', (e) => {
    const all = [...menuEl.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to != null) { e.preventDefault(); all[(to + all.length) % all.length].focus(); }
    if (e.key === 'Tab') closePanel(true);
  });
  menuEl.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- Search ---------- */

  const openFile = (path) => () => Desk.open('projects', path);
  const index = [
    ...Object.values(Desk.apps).map((a) => ({ t: a.title, s: a.about || 'App', ic: `app-${a.icon}`, x: a.words || '', go: () => Desk.open(a.id), w: 3 })),
    ...C.projects.map((p) => ({ t: p.title, s: p.summary, ic: 'app-files', x: p.tags.join(' '), go: openFile(`projects/${p.slug}`), w: 2 })),
    ...C.experience.map((e, i) => ({ t: e.org, s: `${e.role}, ${Desk.month(e.from, 1)} to ${Desk.month(e.to, 1)}`, ic: 'app-experience', x: [...e.skills, ...e.points, e.place].join(' '), go: () => Desk.open('experience', i), w: 2 })),
    ...C.talks.map((e, i) => ({ t: e.title, s: `${e.kind}, ${e.event}`, ic: 'app-files', x: 'speaking', go: openFile(`talks/${i}`), w: 1 })),
    ...C.writing.map((e, i) => ({ t: e.title, s: `Article on ${e.where}`, ic: 'app-files', x: `${e.summary} blog post`, go: openFile(`writing/${i}`), w: 1 })),
    ...C.openSource.map((e, i) => ({ t: e.title, s: e.repo, ic: 'app-files', x: `${e.ref} open source github`, go: openFile(`open-source/${i}`), w: 1 })),
    ...C.awards.map((e, i) => ({ t: e.project || e.event, s: `${e.prize}, ${e.event}`, ic: 'app-awards', x: 'award prize hackathon', go: () => Desk.open('awards', i), w: 1 })),
    ...C.skills.map((e) => ({ t: e.items.join(', '), s: `Skills, ${e.label.toLowerCase()}`, ic: 'app-about', x: e.label, go: () => Desk.open('about', 'skills'), w: 1 })),
    ...C.links.map((e) => ({ t: e.name, s: e.handle && e.icon !== 'discord' ? e.handle : 'Profile', ic: 'app-contact', x: 'profile social link', go: () => window.open(e.url, '_blank', 'noopener'), w: 1 })),
    { t: 'Switch between day and night', s: 'Setting', ic: 'app-settings', x: 'dark light mode theme', go: () => Desk.set('theme', Desk.isNight() ? 'day' : 'night'), w: 4 },
    { t: 'Send the robot to its dock', s: 'Robot', ic: 'app-navigator', x: 'charge home rover', go: () => rover.goHome(), w: 1 },
  ].map((e) => ({ ...e, hay: `${e.t} ${e.s} ${e.x}`.toLowerCase() }));

  function search(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return index.filter((e) => words.every((w) => e.hay.includes(w)))
      .map((e) => { const t = e.t.toLowerCase(), w = words[0]; return { e, n: e.w + (t.startsWith(w) ? 8 : t.includes(` ${w}`) ? 5 : t.includes(w) ? 3 : 0) }; })
      .sort((a, b) => b.n - a.n).slice(0, 8).map((x) => x.e);
  }

  /* ---------- Start menu ---------- */

  const query = el('input', { id: 'start-q', type: 'search', placeholder: 'Search projects, jobs, prizes, skills', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Search this site', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'start-results' });
  const results = el('div', { id: 'start-results', role: 'listbox', 'aria-label': 'Results', hidden: true });
  const row = (e, attrs = {}) => el('button.row', { type: 'button', onclick: () => { closePanel(); e.go(); }, ...attrs }, e.img ? el('img', { src: e.img, alt: '', loading: 'lazy' }) : icon(e.ic), el('span', null, el('b', null, e.t), el('small', null, e.s)));
  const latest = C.experience[0], talk = C.talks[0], star = C.projects[0], post = C.writing[0];
  const best = C.awards.filter((a) => a.prize === 'Best Hardware Hack').length;
  const picks = [
    { t: latest.org, s: `${latest.role}, ${latest.from.slice(0, 4)} to ${latest.to ? latest.to.slice(0, 4) : 'now'}`, ic: 'app-experience', go: () => Desk.open('experience', 0) },
    { t: talk.title.split(':')[0], s: `${talk.kind}, ${talk.event}`, img: talk.image, go: openFile('talks/0') },
    { t: star.title, s: star.tags.slice(0, 3).join(', '), img: star.image, go: openFile(`projects/${star.slug}`) },
    { t: `${C.awards.length} prizes`, s: best > 1 ? `Best Hardware Hack ${best} times` : 'Hackathons and contests', img: `assets/img/awards/${C.awards[1].img[0]}.webp`, go: () => Desk.open('awards') },
    { t: post.title.split(':')[0], s: `Article on ${post.where}`, img: post.image, go: openFile('writing/0') },
    { t: 'The robot’s map', s: 'What it sees of your desktop', ic: 'app-navigator', go: () => Desk.open('navigator') },
  ];
  const home = el('div.start-home', null,
    el('h2', null, 'Apps'),
    el('div.start-apps', null, Object.values(Desk.apps).map((a) => el('button', { type: 'button', onclick: () => { closePanel(); Desk.open(a.id); } }, icon(`app-${a.icon}`), el('span', null, a.short || a.title)))),
    el('h2', null, 'Recommended'),
    el('div.start-picks', null, picks.map((p) => row(p))));
  const start = el('div.panel', { id: 'start', role: 'dialog', 'aria-label': 'Start', hidden: true },
    el('div.start-find', null, icon('i-search'), query),
    results, home,
    el('div.start-foot', null,
      el('button.me', { type: 'button', onclick: () => { closePanel(); Desk.open('about'); } }, el('img', { src: C.person.portrait, alt: '' }), el('span', null, C.person.name)),
      el('span.links', null, C.links.filter((l) => l.main).map((l) => el('a', { href: l.url, target: '_blank', rel: 'noopener', 'aria-label': l.name, title: l.name }, icon(`b-${l.icon}`))))));
  document.body.append(start);

  let pick = 0, found = [];
  function refresh() {
    const q = query.value.trim();
    found = q ? search(q) : [];
    pick = 0;
    home.hidden = !!q; results.hidden = !q;
    query.setAttribute('aria-expanded', String(!!q));
    results.replaceChildren(...(found.length ? found.map((e, i) => row(e, { role: 'option', id: `r-${i}`, tabindex: '-1' })) : q ? [el('p.none', null, `Nothing here matches “${q}”. Try a skill like ROS 2 or Docker.`)] : []));
    mark();
  }
  function mark() {
    [...results.querySelectorAll('.row')].forEach((n, i) => { n.setAttribute('aria-selected', String(i === pick)); if (i === pick) n.scrollIntoView({ block: 'nearest' }); });
    if (found.length) query.setAttribute('aria-activedescendant', `r-${pick}`); else query.removeAttribute('aria-activedescendant');
  }
  query.addEventListener('input', refresh);
  query.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && found.length) { pick = (pick + 1) % found.length; mark(); e.preventDefault(); }
    if (e.key === 'ArrowUp' && found.length) { pick = (pick - 1 + found.length) % found.length; mark(); e.preventDefault(); }
    if (e.key === 'Enter' && found[pick]) { const f = found[pick]; closePanel(); f.go(); }
  });
  function openStart() {
    if (panel && panel.node === start) { closePanel(true); return; }
    query.value = ''; refresh();
    openPanel(start, startBtn);
    if (!small.matches) query.focus();
  }

  /* ---------- Calendar ---------- */

  const cal = el('div.panel', { id: 'calendar', role: 'dialog', 'aria-label': 'Calendar', hidden: true });
  document.body.append(cal);
  const dated = [
    ...C.talks.filter((t) => t.date).map((t) => ({ d: t.date, t: t.kind === 'Organizer' ? 'Helped organize ROSCon India' : `${t.kind} at ${t.event}` })),
    ...C.awards.map((a) => ({ d: a.date, t: `${a.prize}, ${a.event}` })),
    ...C.experience.map((e) => ({ d: e.from, t: `Started at ${e.org}` })),
  ];
  let shown = new Date();
  function drawCalendar() {
    const now = new Date(), y = shown.getFullYear(), m = shown.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const step = (n) => () => { shown = new Date(y, m + n, 1); drawCalendar(); };
    const past = dated.filter((e) => +e.d.slice(5) === m + 1).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
    cal.replaceChildren(
      el('div.cal-head', null, el('h2', null, `${Desk.MONTHS[m]} ${y}`),
        el('button', { type: 'button', 'aria-label': 'Previous month', onclick: step(-1) }, icon('i-back')),
        el('button', { type: 'button', 'aria-label': 'Next month', onclick: step(1) }, icon('i-next'))),
      el('div.cal-grid', null,
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => el('i', null, d.slice(0, 2))),
        Array.from({ length: lead }, () => el('span')),
        Array.from({ length: days }, (_, i) => { const t = i + 1 === now.getDate() && m === now.getMonth() && y === now.getFullYear(); return el('span', { 'aria-current': t ? 'date' : null }, String(i + 1)); })),
      past.length ? el('div.cal-past', null, el('h3', null, `${C.person.firstName} in past ${Desk.MONTHS[m]}s`), el('ul', null, past.map((e) => el('li', null, el('b', null, e.d.slice(0, 4)), e.t)))) : null);
  }

  /* ---------- Taskbar ---------- */

  const task = (id) => {
    const a = Desk.apps[id];
    return el('button.task', { type: 'button', data: { app: id, tip: a.short || a.title }, 'aria-label': a.title, onclick: () => Desk.toggle(id), oncontextmenu: (e) => {
      e.preventDefault(); e.stopPropagation();
      const w = Desk.find(id), r = e.currentTarget.getBoundingClientRect();
      Desk.menu(r.left, r.top - 8, [{ label: w ? 'Bring to front' : 'Open', icon: 'i-out', run: () => Desk.open(id) }, w && { label: 'Close', icon: 'i-close', run: () => w.close() }], e.currentTarget);
    } }, icon(`app-${a.icon}`));
  };
  const chipState = el('b'), chipNums = el('small');
  const chip = el('button.chip', { type: 'button', 'aria-label': 'Open the robot’s map', onclick: () => Desk.toggle('navigator') }, icon('app-start'), el('span', null, chipState, chipNums));
  const startBtn = el('button.task.start-btn', { type: 'button', 'aria-label': 'Start', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', data: { tip: 'Start' }, onclick: openStart }, icon('app-orb'));
  const tasks = Object.keys(Desk.apps).map(task);
  const themeBtn = el('button.task.theme', { type: 'button', onclick: () => Desk.set('theme', Desk.isNight() ? 'day' : 'night') });
  const time = el('b'), date = el('small');
  const clock = el('button.clock', { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => {
    if (panel && panel.node === cal) return closePanel(true);
    shown = new Date(); drawCalendar(); openPanel(cal, clock);
  } }, time, date);
  const peek = el('button.peek', { type: 'button', 'aria-label': 'Show desktop', data: { tip: 'Show desktop' }, onclick: () => Desk.showDesktop() });
  bar.append(el('div.side', null, chip), el('div.mid', null, startBtn, tasks), el('div.side.end', null, themeBtn, clock, peek));

  Desk.on('windows', () => {
    for (const b of tasks) {
      const w = Desk.find(b.dataset.app);
      b.classList.toggle('open', !!w);
      b.classList.toggle('front', !!w && !w.min && Desk.active === w);
    }
    armBack();
    setUrl('replaceState');
  });

  /* On phones, Back closes what is in front instead of leaving the site. While something is open there
     is one spare history entry for Back to use up. */
  let spare = false, ours = false, due = false;
  function setUrl(how) {
    try { history[how](null, '', Desk.active ? `#${Desk.active.app.id}` : location.pathname + location.search); } catch { /* sandboxed */ }
  }
  function armBack() {                        // wait for the tap to finish: it may close one thing and open another
    if (!due) { due = true; queueMicrotask(() => { due = false; settleBack(); }); }
  }
  function settleBack() {
    if (ours) return;                         // our own step back is still under way
    const open = small.matches && (panel || Desk.wins.some((w) => !w.min));
    if (open && !spare) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch { return; }
      spare = true;
      setUrl('pushState');
    } else if (!open && spare) { spare = false; ours = true; history.back(); }
  }
  addEventListener('popstate', () => {
    if (ours) { ours = false; settleBack(); return; }
    if (!spare) return;
    spare = false;
    const w = Desk.active;
    if (panel) closePanel();
    else if (w && !(w.view.back && w.view.back())) w.close();
    armBack();
  });
  Desk.on('prefs', drawTheme);
  function drawTheme() {
    const n = Desk.isNight();
    themeBtn.replaceChildren(icon(n ? 'i-sun' : 'i-moon'));
    themeBtn.setAttribute('aria-label', n ? 'Switch to day' : 'Switch to night');
    themeBtn.dataset.tip = n ? 'Day' : 'Night';
  }
  function drawClock() {
    const d = new Date();
    const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), s = d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
    if (time.textContent !== t) time.textContent = t;
    if (date.textContent !== s) date.textContent = s;
  }

  /* ---------- The field: click to send the robot, drag to set its heading ---------- */

  let aim = null;
  const onField = (t) => t === desk || t === wall || t === world || t === iconsEl || plate.contains(t);
  const overRover = (e) => Math.hypot(e.clientX - rover.x, e.clientY - rover.y) < 36 * k;
  desk.addEventListener('pointerdown', (e) => {
    if (e.button || !onField(e.target) || e.clientY > Desk.area.h || e.timeStamp - dismissed < 30) return;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    aim = { x: e.clientX, y: e.clientY, th: null, bot: overRover(e), id: e.pointerId };
    desk.setPointerCapture(e.pointerId);
  });
  desk.addEventListener('pointermove', (e) => {
    if (!aim) { if (e.pointerType === 'mouse') desk.classList.toggle('on-bot', onField(e.target) && overRover(e)); return; }
    const dx = e.clientX - aim.x, dy = e.clientY - aim.y;
    aim.th = Math.hypot(dx, dy) > 16 ? Math.atan2(dy, dx) : null;
  });
  desk.addEventListener('pointerup', () => {
    if (!aim) return;
    const a = aim; aim = null;
    if (a.bot && a.th == null) { Desk.open('navigator'); return; }
    rover.sendTo(a.x, a.y, a.th);
  });
  desk.addEventListener('pointercancel', () => { aim = null; });
  desk.addEventListener('contextmenu', (e) => {
    if (!onField(e.target)) return;
    e.preventDefault();
    const { clientX: x, clientY: y } = e;
    Desk.menu(x, y, [
      { label: 'Send the robot here', icon: 'i-flag', run: () => rover.sendTo(x, y) },
      { label: 'Send it to the dock', icon: 'i-dock', run: () => rover.goHome() },
      { label: 'Patrol on its own', on: prefs.patrol, run: () => Desk.set('patrol', !prefs.patrol) },
      { label: 'Show the lidar scan', on: prefs.scan, run: () => Desk.set('scan', !prefs.scan) },
      '-',
      { label: 'Open terminal', icon: 'i-code', run: () => Desk.open('terminal') },
      { label: Desk.isNight() ? 'Switch to day' : 'Switch to night', icon: Desk.isNight() ? 'i-sun' : 'i-moon', run: () => Desk.set('theme', Desk.isNight() ? 'day' : 'night') },
      { label: 'Settings', icon: 'i-gear', run: () => Desk.open('settings') },
    ]);
  });

  /* ---------- Main loop ---------- */

  const ctx = world.getContext('2d');
  let last = performance.now(), sky = 12, skyAt = 0, chipAt = 0, lampAt = '';
  const signal = () => (night > 0.5 ? '#ff7a66' : '#f2452f');

  function rects() {
    const out = small.matches ? [] : Desk.windowRects();     // on phones a window is a sheet over the field, not in it
    for (const s of spots.values()) out.push({ x: s.x + 6, y: s.y, w: s.w - 12, h: s.h, kind: 'icon' });
    if (panel && panel.node !== menuEl && !small.matches) { const r = panel.node.getBoundingClientRect(); out.push({ x: r.left, y: r.top, w: r.width, h: r.height, kind: 'window', label: 'Panel' }); }
    return out;
  }

  /* Machines that can't keep up, such as virtual ones with no graphics card, lose the blur, the clouds
     and the headlights that light up each row */
  let slow = 0, lite = false;
  function pace(ms) {
    if (lite || ms > 500) return;                          // over 500: the tab was asleep
    slow = Math.max(0, slow + (ms > 30 ? ms : -2 * ms));
    if (slow > 2500) { lite = fieldDirty = true; root.classList.add('lite'); }
  }

  function frame(t) {
    requestAnimationFrame(frame);
    const ms = t - last, dt = clamp(ms / 1000, 0, 0.25);
    last = t;
    if (document.hidden) return;
    pace(ms);
    if (night !== nightTo) { night = nightTo > night ? Math.min(nightTo, night + dt / 1.3) : Math.max(nightTo, night - dt / 1.3); fieldDirty = true; }

    rover.setObstacles(rects());
    for (let i = Math.ceil(dt / 0.02), h = dt / i; i > 0; i--) rover.step(h);      // small steps, so it drives the same at any frame rate
    Desk.emit('tick', dt);

    // Next to nothing of the field shows around a maximised window, so it only redraws for day and night
    const buried = Desk.wins.some((w) => !w.min && w.mode === 'max');
    const clouds = prefs.clouds && !lite && !buried && night < 1;
    if (clouds) sky += dt;
    const lampNow = night > 0 && !lite ? `${rover.x.toFixed(1)},${rover.y.toFixed(1)},${rover.th.toFixed(3)}` : '';
    if (field && (fieldDirty || (!buried && lampNow !== lampAt) || (clouds && t - skyAt > 95))) {      // clouds drift 3 px a second, so ten looks a second will do
      skyAt = t;
      field.render({ night, time: sky, lamp: lite ? 0 : night, x: rover.x, y: rover.y, th: rover.th });
      fieldDirty = false; lampAt = lampNow;
    }
    if (!buried) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      rover.draw(ctx, { night, dpr, time: t / 1000, showPath: prefs.path, showScan: prefs.scan, aim: aim && !(aim.bot && aim.th == null) ? aim : null, beams: lite || !field, signal: signal() });
    }

    if (t - chipAt > 220) {
      chipAt = t;
      const a = rover.label, b = `${(Math.abs(rover.v) / 100).toFixed(1)} m/s, ${Math.round(rover.battery * 100)}% battery`;
      if (chipState.textContent !== a) chipState.textContent = a;
      if (chipNums.textContent !== b) chipNums.textContent = b;
      drawClock();
    }
  }

  /* ---------- Start up ---------- */

  function route() {
    const [id, ...rest] = decodeURIComponent(location.hash.slice(1)).split('/');
    if (!Desk.apps[id]) return false;
    Desk.open(id, rest.length ? rest.join('/') : undefined);
    return true;
  }
  addEventListener('hashchange', route);

  let resizing = 0;
  addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(layout); });

  plate.querySelector('.who').textContent = C.person.role;
  plate.querySelector('h1').firstChild.textContent = C.person.name;

  async function boot() {
    applyPrefs(true);
    drawTheme(); drawClock();
    try { await Promise.race([Promise.all([document.fonts.load(`800 100px "Desk Sans"`), document.fonts.load('400 15px "Desk Sans"')]), new Promise((r) => setTimeout(r, 1500))]); } catch { /* fall back to an installed font */ }
    field = Desk.createField(wall);
    if (!field) root.classList.add('no-gl');
    layout();
    root.classList.add('ready');
    requestAnimationFrame(frame);
    if (!route() && !small.matches) Desk.open('about');
  }
  boot();
})();
