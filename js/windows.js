/*
 * windows.js: the window manager.
 *
 * Desk.open('about')            open or focus an app's window
 * Desk.open('projects', 'talks') the second argument goes to the app, see js/apps/
 *
 * Each app has one window. On phones every window is a full-screen sheet.
 */
(() => {
  'use strict';
  const Desk = window.Desk;
  const { el, icon, clamp } = Desk;
  const host = document.getElementById('windows');
  const ghost = document.getElementById('snap');
  const GAP = 8;
  const EASE = 'cubic-bezier(.2,.9,.25,1)';

  const wins = (Desk.wins = []);
  let top = 10;
  Desk.active = null;
  Desk.area = { w: innerWidth, h: innerHeight };      // desktop above the taskbar, kept current by desk.js

  /* Where each snap mode puts a window */
  function slot(mode) {
    const { w, h } = Desk.area, g = GAP, hw = (w - 3 * g) / 2, hh = (h - 2 * g) / 2;
    if (Desk.small.matches) return { x: 0, y: 0, w, h };
    return {
      max: { x: g, y: g, w: w - 2 * g, h: h - g },
      left: { x: g, y: g, w: hw, h: h - g },
      right: { x: 2 * g + hw, y: g, w: hw, h: h - g },
      tl: { x: g, y: g, w: hw, h: hh }, tr: { x: 2 * g + hw, y: g, w: hw, h: hh },
      bl: { x: g, y: 2 * g + hh, w: hw, h: hh }, br: { x: 2 * g + hw, y: 2 * g + hh, w: hw, h: hh },
    }[mode];
  }

  function zoneAt(x, y) {
    const { w, h } = Desk.area, e = 14, c = 110;
    if (x < e) return y < c ? 'tl' : y > h - c ? 'bl' : 'left';
    if (x > w - e) return y < c ? 'tr' : y > h - c ? 'br' : 'right';
    return y < 6 ? 'max' : null;
  }

  function showGhost(mode) {
    if (!mode) { ghost.hidden = true; return; }
    const r = slot(mode);
    ghost.hidden = false;
    Object.assign(ghost.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  }

  class Win {
    constructor(app, arg) {
      this.app = app;
      this.mode = 'free';
      this.min = false;

      const btn = (name, ic, fn) => el(`button.ctl.ctl-${ic}`, { type: 'button', 'aria-label': name, title: name, onclick: fn }, icon(`i-${ic}`));
      this.menuBtn = el('button.win-icon', { type: 'button', 'aria-label': `${app.title} window menu`, 'aria-haspopup': 'menu', onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); this.menu(r.left, r.bottom + 4, e.currentTarget); } }, icon(`app-${app.icon}`));
      this.name = el('h2.win-name', { id: `win-${app.id}` }, app.title);
      this.maxBtn = btn('Maximize', 'max', () => this.toggleMax());
      this.bar = el('header.win-bar', null, this.menuBtn, this.name,
        el('div.win-ctl', null, btn('Minimize', 'min', () => this.minimize()), this.maxBtn, btn('Close', 'close', () => this.close())));
      this.body = el('div.win-body', { class: `win-body app-${app.id}` });
      this.el = el('section.win', { role: 'dialog', 'aria-labelledby': `win-${app.id}`, tabindex: '-1' }, this.bar, this.body,
        ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => el(`i.grip.grip-${d}`, { data: { d } })));

      this.setFree(app.place && !Desk.small.matches ? app.place(Desk.area) : this.cascade());
      if (Desk.small.matches) this.mode = 'max';
      host.append(this.el);
      wins.push(this);
      this.paint();
      this.wire();
      this.view = app.mount(this.body, this, arg) || {};
      if (!Desk.calm.matches) this.el.animate([{ opacity: 0, transform: `translate(${this.x}px,${this.y + 16}px) scale(.965)` }, { opacity: 1, transform: `translate(${this.x}px,${this.y}px) scale(1)` }], { duration: 210, easing: EASE });
    }

    cascade() {
      const { w: aw, h: ah } = Desk.area, n = wins.filter((x) => !x.min).length;
      const w = Math.min(this.app.w, aw - 2 * GAP), h = Math.min(this.app.h, ah - 2 * GAP);
      const step = ((n % 5) - (n ? 1 : 0)) * 28;
      return { w, h, x: (aw - w) / 2 + step, y: Math.max(GAP, (ah - h) * 0.4 + step) };
    }

    setFree(r) {
      const { w: aw, h: ah } = Desk.area;
      r.w = clamp(r.w, Math.min(this.app.minW || 320, aw), aw);
      r.h = clamp(r.h, Math.min(this.app.minH || 260, ah), ah);
      r.x = clamp(r.x, 110 - r.w, aw - 110);
      r.y = clamp(r.y, 0, Math.max(0, ah - 44));
      this.free = { ...r };
      if (this.mode === 'free') Object.assign(this, r);
    }

    /* Keep on screen when the browser is resized */
    refit() {
      if (Desk.small.matches) { this.mode = 'max'; }
      else if (this.wasSmall) { this.mode = 'free'; }
      this.wasSmall = Desk.small.matches;
      const f = this.free;
      this.setFree({ ...f, x: clamp(f.x, 0, Math.max(0, Desk.area.w - f.w)), y: clamp(f.y, 0, Math.max(0, Desk.area.h - f.h)) });
      this.paint();
    }

    paint(glide) {
      if (this.mode !== 'free') Object.assign(this, slot(this.mode));
      const s = this.el.style;
      this.el.classList.toggle('glide', !!glide && !Desk.calm.matches);
      s.transform = `translate(${Math.round(this.x)}px,${Math.round(this.y)}px)`;
      s.width = `${Math.round(this.w)}px`;
      s.height = `${Math.round(this.h)}px`;
      this.el.dataset.mode = this.mode;
      const max = this.mode === 'max';
      if (this.wasMax !== max) {
        this.wasMax = max;
        this.maxBtn.replaceChildren(icon(max ? 'i-restore' : 'i-max'));
        this.maxBtn.setAttribute('aria-label', max ? 'Restore' : 'Maximize');
        this.maxBtn.title = max ? 'Restore' : 'Maximize';
      }
    }

    set title(t) { this.name.textContent = t; }

    snap(mode) { this.mode = mode; this.paint(true); this.focus(); }
    toggleMax() { if (this.mode === 'max') this.backToFree(); else this.snap('max'); }

    focus(quiet) {
      if (this.min) return this.restore();
      if (Desk.active !== this) {
        if (Desk.active) Desk.active.el.classList.remove('on');
        Desk.active = this;
        this.el.style.zIndex = ++top;
        this.el.classList.add('on');
        Desk.emit('windows');
      }
      if (!quiet && !this.el.contains(document.activeElement)) { if (this.view && this.view.focus) this.view.focus(); else this.el.focus({ preventScroll: true }); }
      return this;
    }

    chip() { const b = document.querySelector(`#bar [data-app="${this.app.id}"]`), r = b && b.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: Desk.area.w / 2, y: Desk.area.h + 30 }; }

    fly(out) {
      if (Desk.calm.matches) return Promise.resolve();
      const c = this.chip(), here = `translate(${this.x}px,${this.y}px) scale(1)`, there = `translate(${c.x - this.w / 2}px,${c.y - this.h / 2}px) scale(.12)`;
      const f = [{ transform: here, opacity: 1 }, { transform: there, opacity: 0 }];
      return this.el.animate(out ? f : f.reverse(), { duration: out ? 210 : 230, easing: EASE }).finished.catch(() => {});
    }

    minimize() {
      if (this.min) return;
      this.min = true;
      this.fly(true).then(() => { if (this.min) this.el.hidden = true; });
      this.leave();
      if (this.view.hide) this.view.hide();
    }

    restore() {
      this.min = false;
      this.el.hidden = false;
      this.fly(false);
      if (this.view.show) this.view.show();
      return this.focus();
    }

    close() {
      if (this.gone) return;
      this.gone = true;
      wins.splice(wins.indexOf(this), 1);
      if (this.view.close) this.view.close();
      this.leave();
      const end = () => this.el.remove();
      if (Desk.calm.matches) end();
      else this.el.animate([{ opacity: 1, transform: `translate(${this.x}px,${this.y}px) scale(1)` }, { opacity: 0, transform: `translate(${this.x}px,${this.y + 8}px) scale(.97)` }], { duration: 130, easing: 'ease-in' }).finished.then(end, end);
    }

    /* Hand focus to the next window down */
    leave() {
      this.el.classList.remove('on');
      if (Desk.active === this) Desk.active = null;
      const next = wins.filter((w) => !w.min && w !== this).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
      if (next) next.focus();
      Desk.emit('windows');
    }

    menu(x, y, from) {
      const small = Desk.small.matches;
      Desk.menu(x, y, [
        !small && { label: this.mode === 'free' ? 'Maximize' : 'Restore', icon: this.mode === 'free' ? 'i-max' : 'i-restore', run: () => (this.mode === 'free' ? this.snap('max') : this.backToFree()) },
        !small && { label: 'Fill left half', icon: 'i-half-l', run: () => this.snap('left') },
        !small && { label: 'Fill right half', icon: 'i-half-r', run: () => this.snap('right') },
        { label: 'Minimize', icon: 'i-min', run: () => this.minimize() },
        '-',
        { label: 'Close', icon: 'i-close', run: () => this.close() },
      ], from);
    }

    backToFree() { this.mode = 'free'; Object.assign(this, this.free); this.paint(true); this.focus(); }

    wire() {
      this.el.addEventListener('pointerdown', () => this.focus(true), true);
      this.el.addEventListener('focusin', () => this.focus(true));
      this.bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button') && !Desk.small.matches) (this.mode === 'free' ? this.snap('max') : this.backToFree()); });
      this.bar.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this.menu(e.clientX, e.clientY); });

      const track = (node, onStart) => node.addEventListener('pointerdown', (e) => {
        if (e.button || e.target.closest('button') || Desk.small.matches) return;
        const job = onStart(e);
        node.setPointerCapture(e.pointerId);
        const move = (ev) => job.move(ev);
        const end = (ev) => {
          node.removeEventListener('pointermove', move);
          node.removeEventListener('pointerup', end);
          node.removeEventListener('pointercancel', end);
          job.end(ev);
        };
        node.addEventListener('pointermove', move);
        node.addEventListener('pointerup', end);
        node.addEventListener('pointercancel', end);
      });

      track(this.bar, (e) => {
        const sx = e.clientX, sy = e.clientY;
        let ox = this.x, oy = this.y, live = false, zone = null;
        return {
          move: (ev) => {
            if (!live) {
              if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
              live = true;
              this.el.classList.add('held');
              if (this.mode !== 'free') {              // pull a snapped window loose, keeping the grip point
                const at = (sx - this.x) / this.w;
                this.mode = 'free';
                this.w = this.free.w; this.h = this.free.h;
                ox = sx - at * this.w;
              }
            }
            this.x = clamp(ox + ev.clientX - sx, 110 - this.w, Desk.area.w - 110);
            this.y = clamp(oy + ev.clientY - sy, 0, Desk.area.h - 44);
            this.paint();
            showGhost((zone = zoneAt(ev.clientX, ev.clientY)));
          },
          end: () => {
            this.el.classList.remove('held');
            showGhost(null);
            if (!live) return;
            if (zone) this.snap(zone);
            else this.free = { x: this.x, y: this.y, w: this.w, h: this.h };
          },
        };
      });

      for (const g of this.el.querySelectorAll('.grip')) track(g, (e) => {
        const d = g.dataset.d, s = { x: this.x, y: this.y, w: this.w, h: this.h }, sx = e.clientX, sy = e.clientY;
        const mw = this.app.minW || 320, mh = this.app.minH || 260;
        this.mode = 'free';
        return {
          move: (ev) => {
            const dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (d.includes('e')) this.w = clamp(s.w + dx, mw, Desk.area.w - s.x);
            if (d.includes('s')) this.h = clamp(s.h + dy, mh, Desk.area.h - s.y);
            if (d.includes('w')) { this.w = clamp(s.w - dx, mw, s.x + s.w); this.x = s.x + s.w - this.w; }
            if (d.includes('n')) { this.h = clamp(s.h - dy, mh, s.y + s.h); this.y = s.y + s.h - this.h; }
            this.paint();
          },
          end: () => { this.free = { x: this.x, y: this.y, w: this.w, h: this.h }; },
        };
      });
    }
  }

  Desk.find = (id) => wins.find((w) => w.app.id === id);

  Desk.open = (id, arg) => {
    const app = Desk.apps[id];
    if (!app) return null;
    let w = Desk.find(id);
    if (w) { w.focus(); if (arg !== undefined && w.view.route) w.view.route(arg); }
    else { w = new Win(app, arg); w.focus(); }
    return w;
  };

  /* Taskbar click: open, bring forward, or tuck away if it is already in front */
  Desk.toggle = (id) => {
    const w = Desk.find(id);
    if (w && !w.min && Desk.active === w) w.minimize(); else Desk.open(id);
  };

  let tucked = [];
  Desk.showDesktop = () => {
    const open = wins.filter((w) => !w.min);
    if (open.length) { tucked = open; open.forEach((w) => w.minimize()); }
    else { tucked.filter((w) => wins.includes(w)).forEach((w) => w.restore()); tucked = []; }
  };

  Desk.windowRects = () => wins.filter((w) => !w.min).map((w) => ({ x: w.x, y: w.y, w: w.w, h: w.h, kind: 'window', label: w.name.textContent, front: w === Desk.active }));
  Desk.refit = () => wins.forEach((w) => w.refit());
})();
