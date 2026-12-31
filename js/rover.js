/*
 * rover.js: the robot that lives on the desktop.
 *
 * It is a small but real navigation stack, laid out like Nav2:
 *   costmap     every open window, icon and tree is an obstacle, inflated by the robot's radius
 *   planner     A* over the costmap, then shortcut and smoothed
 *   controller  regulated pure pursuit for a differential drive, with acceleration limits
 *   lidar       ray casts against the same obstacles
 *   behaviour   patrol, go to a flag, back out from under a window, dock and charge
 *
 * Units: 1 px on the desktop is 1 cm for the robot. Angles are radians, y points down.
 */
(() => {
  'use strict';
  const Desk = window.Desk;
  const { clamp } = Desk;
  const TAU = Math.PI * 2;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const BEAMS = 200;
  const V_MAX = 118;            // px/s
  const W_MAX = 2.7;            // rad/s
  const ACC = 190, DEC = 300;   // px/s^2
  const LETHAL = 254, INSCRIBED = 253;

  class Rover {
    constructor() {
      this.W = this.H = 0;
      this.k = 1;                        // size on screen, 1 = 60 px long
      this.x = this.y = this.th = 0;
      this.v = this.w = 0;
      this.state = 'docked';
      this.goal = null;                  // { x, y, th, by: 'you' | 'patrol' | 'dock' }
      this.path = [];
      this.seg = 0;
      this.battery = 0.86;
      this.patrol = true;
      this.avoid = true;                 // treat windows as obstacles
      this.timer = 1.4;
      this.obstacles = [];
      this.fixed = [];                   // trees
      this.hits = [];
      this.scan = new Float32Array(BEAMS);
      this.sweep = 0;
      this.trail = [];
      this.odo = 0;
      this.seen = [];                    // recent patrol goals, so it keeps exploring
      this.tour = [];
      this.stick = null;                 // { v, w } while someone drives by hand
      this.stats = { ms: 0, cells: 0, plans: 0, length: 0 };
      this.stale = false;
      this.replanIn = 0;
      this.stuck = 0;
      this.mapVersion = 0;
    }

    /* ---------- Costmap ---------- */

    setWorld({ W, H, k, trees, dock, tour }) {
      const first = !this.W, wasDocked = this.state === 'docked';
      Object.assign(this, { W, H, k, dock, tour: tour || [] });
      this.fixed = trees.map((t) => ({ x: t.x, y: t.y, r: t.r * 0.86 }));
      this.R = 29 * k;
      this.range = 230 * k;
      this.cell = Math.max(8, Math.ceil(Math.sqrt((W * H) / 15000)));
      this.cols = Math.ceil(W / this.cell);
      this.rows = Math.ceil(H / this.cell);
      const n = this.cols * this.rows;
      this.dist = new Float32Array(n);
      this.cost = new Uint8Array(n);
      this.g = new Float32Array(n);
      this.from = new Int32Array(n);
      this.mark = new Int32Array(n);
      this.round = 0;
      this.sig = null;
      if (first || wasDocked) { this.x = dock.x; this.y = dock.y; this.th = dock.th; this.v = this.w = 0; }
      else { this.x = clamp(this.x, this.R, W - this.R); this.y = clamp(this.y, this.R, H - this.R); }
      if (this.goal) { this.goal = null; this.path = []; this.state = 'idle'; this.timer = 0.6; }
      this.trail = [];
    }

    /* Called every frame with the current window and icon rectangles. Rebuilds only on change. */
    setObstacles(rects) {
      if (!this.avoid) rects = rects.filter((r) => r.kind !== 'window');
      let sig = '';
      for (const r of rects) sig += `${r.x | 0},${r.y | 0},${r.w | 0},${r.h | 0};`;
      if (sig === this.sig) return;
      this.sig = sig;
      this.obstacles = rects;
      this.buildMap();
      this.stale = true;
    }

    gap(px, py) {                        // distance from a point to the nearest obstacle
      let d = Math.min(px, py, this.W - px, this.H - py) + 8 * this.k;
      for (const o of this.obstacles) {
        const dx = Math.max(o.x - px, px - o.x - o.w), dy = Math.max(o.y - py, py - o.y - o.h);
        const e = dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy);
        if (e < d) d = e;
      }
      for (const o of this.fixed) { const e = Math.hypot(px - o.x, py - o.y) - o.r; if (e < d) d = e; }
      return d;
    }

    buildMap() {
      const { cols, rows, cell, R, dist, cost, k } = this;
      for (let j = 0, n = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++, n++) {
          const d = this.gap((i + 0.5) * cell, (j + 0.5) * cell);
          dist[n] = d;
          cost[n] = d <= 0 ? LETHAL : d < R ? INSCRIBED : d < R + 80 * k ? 1 + 250 * Math.exp((-0.045 * (d - R)) / k) : 0;
        }
      }
      this.mapVersion++;
    }

    at(x, y) { return clamp((y / this.cell) | 0, 0, this.rows - 1) * this.cols + clamp((x / this.cell) | 0, 0, this.cols - 1); }

    nearestFree(x, y, margin = 6) {
      const { cols, cell, dist } = this, need = this.R + margin * this.k;
      let best = null, bd = Infinity;
      for (let n = 0; n < dist.length; n++) {
        if (dist[n] < need) continue;
        const px = ((n % cols) + 0.5) * cell, py = (((n / cols) | 0) + 0.5) * cell;
        const d = (px - x) ** 2 + (py - y) ** 2;
        if (d < bd) { bd = d; best = { x: px, y: py }; }
      }
      return best;
    }

    /* ---------- Planner ---------- */

    plan(gx, gy) {
      const t0 = performance.now();
      const { cols, rows, cell, dist, cost, R, g, from, mark } = this;
      const s = this.at(this.x, this.y), t = this.at(gx, gy);
      if (dist[t] < R) return null;
      const open = ++this.round * 2, done = open + 1;          // stamps, so arrays never need clearing
      if (this.round > 5e8) { mark.fill(0); this.round = 1; }
      const heap = [], key = [];
      const push = (n, f) => {
        let i = heap.length; heap.push(n); key.push(f);
        while (i) { const p = (i - 1) >> 1; if (key[p] <= f) break; heap[i] = heap[p]; key[i] = key[p]; i = p; }
        heap[i] = n; key[i] = f;
      };
      const pop = () => {
        const top = heap[0], n = heap.pop(), f = key.pop();
        if (heap.length) {
          let i = 0;
          for (;;) {
            let c = 2 * i + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && key[c + 1] < key[c]) c++;
            if (key[c] >= f) break;
            heap[i] = heap[c]; key[i] = key[c]; i = c;
          }
          heap[i] = n; key[i] = f;
        }
        return top;
      };
      const tx = t % cols, ty = (t / cols) | 0;
      const h = (i, j) => { const a = Math.abs(i - tx), b = Math.abs(j - ty); return Math.max(a, b) + 0.4142 * Math.min(a, b); };

      g[s] = 0; from[s] = s; mark[s] = open; push(s, h(s % cols, (s / cols) | 0));
      let cells = 0, found = false;
      while (heap.length) {
        const n = pop();
        if (mark[n] === done) continue;
        mark[n] = done; cells++;
        if (n === t) { found = true; break; }
        const i = n % cols, j = (n / cols) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
          const m = b * cols + a;
          if (mark[m] === done || dist[m] < R) continue;
          const c = g[n] + (di && dj ? 1.4142 : 1) * (1 + cost[m] / 48);
          if (mark[m] === open && g[m] <= c) continue;
          g[m] = c; from[m] = n; mark[m] = open; push(m, c + h(a, b));
        }
      }
      let out = null;
      if (found) {
        const pts = [];
        for (let n = t; n !== s; n = from[n]) pts.push({ x: ((n % cols) + 0.5) * cell, y: (((n / cols) | 0) + 0.5) * cell });
        pts.push({ x: this.x, y: this.y });
        pts.reverse();
        pts[pts.length - 1] = { x: gx, y: gy };
        out = this.smooth(pts);
      }
      this.stats.ms = performance.now() - t0;
      this.stats.cells = cells;
      this.stats.plans++;
      this.stats.length = out ? out[out.length - 1].s : 0;
      return out;
    }

    clear(a, b) {
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(L / (this.cell * 0.7));
      const need = Math.min(this.R + 16 * this.k, Math.max(this.R + 1, Math.min(this.dist[this.at(a.x, a.y)], this.dist[this.at(b.x, b.y)]) - 1));
      for (let i = 1; i < n; i++) if (this.dist[this.at(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)] < need) return false;
      return true;
    }

    smooth(pts) {
      const cut = [pts[0]];
      for (let i = 0; i < pts.length - 1;) {
        let j = Math.min(pts.length - 1, i + 70);
        while (j > i + 1 && !this.clear(pts[i], pts[j])) j--;
        cut.push(pts[j]); i = j;
      }
      const p = [];
      const step = 8 * this.k;
      for (let i = 0; i < cut.length - 1; i++) {
        const a = cut[i], b = cut[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
        for (let q = 0; q < n; q++) p.push({ x: a.x + ((b.x - a.x) * q) / n, y: a.y + ((b.y - a.y) * q) / n });
      }
      p.push({ ...cut[cut.length - 1] });
      for (let it = 0; it < 60; it++) for (let i = 1; i < p.length - 1; i++) {
        const x = p[i].x + 0.5 * ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x), y = p[i].y + 0.5 * ((p[i - 1].y + p[i + 1].y) / 2 - p[i].y);
        if (this.gap(x, y) > this.R + 3 * this.k) { p[i].x = x; p[i].y = y; }
      }
      let s = 0;
      p[0].s = 0;
      for (let i = 1; i < p.length; i++) { s += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); p[i].s = s; }
      return p;
    }

    /* ---------- Commands ---------- */

    sendTo(x, y, th = null, by = 'you') {
      const d = this.dist[this.at(x, y)];
      if (d < this.R + 3 * this.k) { const f = this.nearestFree(x, y, 4); if (!f) return false; x = f.x; y = f.y; }
      this.goal = { x, y, th, by, born: performance.now() };
      this.stick = null;
      return this.replan();
    }

    replan() {
      this.stale = false;
      this.replanIn = 0.12;
      if (!this.goal) return false;
      if (this.gap(this.x, this.y) < this.R - 7 * this.k && this.state !== 'docked') { this.state = 'recover'; this.path = []; return true; }
      const p = this.plan(this.goal.x, this.goal.y);
      if (p) { this.path = p; this.seg = 0; this.state = 'drive'; this.stuck = 0; return true; }
      this.path = []; this.state = 'blocked';
      return false;
    }

    goHome() {
      if (this.state === 'docked') return;
      const d = this.dock, r = 74 * this.k;
      this.sendTo(d.x + Math.cos(d.th) * r, d.y + Math.sin(d.th) * r, d.th, 'dock');
    }

    stop() { this.goal = null; this.path = []; this.stick = null; if (this.state !== 'docked') { this.state = 'idle'; this.timer = 8; } }

    setPatrol(on) {
      this.patrol = on;
      if (!on && this.goal && this.goal.by === 'patrol') this.stop();
      if (on && this.state === 'idle') this.timer = 0.2;
    }

    /* ---------- Behaviour, run every frame ---------- */

    step(dt) {
      if (!this.W) return;
      dt = Math.min(dt, 0.05);
      this.replanIn -= dt;
      this.sweep = (this.sweep + dt * 7.5) % TAU;

      const moving = Math.abs(this.v) > 2;
      if (this.state === 'docked') this.battery = Math.min(1, this.battery + dt / 40);
      else this.battery = Math.max(0.02, this.battery - dt * (moving ? 1 / 480 : 1 / 2400));

      if (this.stick) {
        if (this.state !== 'drive-by-hand') { this.state = 'drive-by-hand'; this.goal = null; this.path = []; }
        this.byHand(dt);
      } else if (this.state === 'drive-by-hand') { this.state = 'idle'; this.timer = 6; }

      const covered = this.gap(this.x, this.y) < this.R - 7 * this.k;

      switch (this.state) {
        case 'docked':
          this.v = this.w = 0;
          this.timer -= dt;
          if (this.timer <= 0 && this.patrol && this.battery > 0.8) this.nextPatrol();
          break;

        case 'idle':
          this.drive(0, 0, dt);
          if (covered) { this.state = 'recover'; break; }
          this.timer -= dt;
          if (this.battery < 0.2) this.goHome();
          else if (this.patrol && this.timer <= 0) this.nextPatrol();
          break;

        case 'drive':
          if (covered) { this.state = 'recover'; this.path = []; break; }
          if (this.stale && this.replanIn <= 0) { this.replan(); if (this.state !== 'drive') break; }
          if (this.battery < 0.12 && this.goal.by === 'patrol') { this.goHome(); break; }
          if (this.follow(dt)) this.arrive();
          break;

        case 'align': {
          const e = wrap(this.goal.th - this.th);
          this.drive(0, clamp(e * 4.2, -W_MAX, W_MAX), dt);
          if (Math.abs(e) < 0.03 && Math.abs(this.w) < 0.25) {
            if (this.goal.by === 'dock') this.state = 'docking';
            else this.done();
          }
          break;
        }

        case 'docking': {              // reverse onto the charger, facing out
          const { x, y, th } = this.dock, dx = this.x - x, dy = this.y - y;
          const along = dx * Math.cos(th) + dy * Math.sin(th), side = -dx * Math.sin(th) + dy * Math.cos(th);
          const want = th + clamp((side * 0.03) / this.k, -0.4, 0.4);
          this.drive(-Math.min(46 * this.k, 10 + along * 1.6), clamp(wrap(want - this.th) * 3.5, -1.2, 1.2), dt);
          if (along < 1.2) { this.state = 'docked'; this.goal = null; this.v = this.w = 0; this.timer = this.battery > 0.8 ? 7 : 3; }
          break;
        }

        case 'recover': {              // a window landed on the robot: head for the nearest gap
          const f = this.nearestFree(this.x, this.y, 8);
          if (!f) { this.drive(0, 0, dt); break; }
          let a = wrap(Math.atan2(f.y - this.y, f.x - this.x) - this.th);
          const back = Math.abs(a) > Math.PI / 2;
          if (back) a = wrap(a + Math.PI);
          const go = Math.abs(a) < 0.5 ? 74 * this.k : 0;
          this.drive(back ? -go : go, clamp(a * 4, -W_MAX, W_MAX), dt);
          if (this.gap(this.x, this.y) > this.R + 4 * this.k) {
            if (this.goal) this.replan(); else { this.state = 'idle'; this.timer = 0.8; }
          }
          break;
        }

        case 'blocked':
          this.drive(0, 0, dt);
          this.stuck += dt;
          if (covered) { this.state = 'recover'; break; }
          if (this.stale && this.replanIn <= 0) this.replan();
          if (this.state === 'blocked' && this.stuck > (this.goal && this.goal.by === 'patrol' ? 0.6 : 6)) { this.goal = null; this.state = 'idle'; this.timer = 1; this.stuck = 0; }
          break;
      }

      this.lookAround();
      const last = this.trail[this.trail.length - 1];
      if (this.state !== 'docked' && (!last || Math.hypot(last.x - this.x, last.y - this.y) > 5.5 * this.k)) {
        this.trail.push({ x: this.x, y: this.y, c: Math.cos(this.th), s: Math.sin(this.th), t: performance.now() });
        if (this.trail.length > 420) this.trail.shift();
      }
    }

    arrive() {
      if (this.goal.th != null) this.state = 'align';
      else this.done();
    }

    done() {
      const by = this.goal.by;
      this.goal = null; this.path = [];
      this.state = 'idle';
      this.timer = by === 'you' ? 7 : 1 + Math.random() * 1.8;
      Desk.emit('rover:arrived', by);
    }

    nextPatrol() {
      if (this.tour.length) {
        const t = this.tour.shift();
        if (this.dist[this.at(t.x, t.y)] > this.R + 8 * this.k && this.sendTo(t.x, t.y, null, 'patrol')) return;
      }
      let best = null, bs = -1e9;
      for (let i = 0; i < 40; i++) {
        const x = Math.random() * this.W, y = Math.random() * this.H, d = this.dist[this.at(x, y)];
        if (d < this.R + 16 * this.k) continue;
        const far = Math.hypot(x - this.x, y - this.y);
        if (far < 130 * this.k) continue;
        let fresh = 600;
        for (const p of this.seen) fresh = Math.min(fresh, Math.hypot(p.x - x, p.y - y));
        const s = fresh + Math.min(d, 90) * 0.8 - Math.abs(far - 380 * this.k) * 0.35 + Math.random() * 90;
        if (s > bs) { bs = s; best = { x, y }; }
      }
      if (!best) { this.state = this.state === 'docked' ? 'docked' : 'idle'; this.timer = 2; return; }
      this.seen.push(best);
      if (this.seen.length > 6) this.seen.shift();
      this.sendTo(best.x, best.y, null, 'patrol');
    }

    /* ---------- Controller ---------- */

    follow(dt) {
      const P = this.path, k = this.k;
      let i = this.seg, bd = Infinity;
      for (let j = i; j < Math.min(P.length, i + 40); j++) {
        const d = (P[j].x - this.x) ** 2 + (P[j].y - this.y) ** 2;
        if (d < bd) { bd = d; this.seg = j; }
      }
      i = this.seg;
      const end = P[P.length - 1];
      const left = end.s - P[i].s + Math.sqrt(bd) * 0.5;
      const straight = Math.hypot(end.x - this.x, end.y - this.y);
      if (straight < 5 * k || (i === P.length - 1 && straight < 12 * k)) return true;

      const look = clamp(24 * k + this.v * 0.26, 24 * k, 58 * k);
      let j = i;
      while (j < P.length - 1 && P[j].s - P[i].s < look) j++;
      const t = P[j], a = wrap(Math.atan2(t.y - this.y, t.x - this.x) - this.th);
      if (Math.abs(a) > 1.05) { this.drive(0, clamp(a * 3.4, -W_MAX, W_MAX), dt); return false; }

      const curve = (2 * Math.sin(a)) / Math.max(12 * k, Math.hypot(t.x - this.x, t.y - this.y));
      const room = clamp((this.gap(this.x, this.y) - this.R) / (46 * k), 0, 1);
      let v = (V_MAX * k * (0.5 + 0.5 * room)) / (1 + Math.abs(curve) * 85 * k);
      v = Math.min(v, Math.sqrt(2 * DEC * 0.4 * k * Math.max(0, left)) + 6 * k);
      this.drive(v, clamp(v * curve + a * 0.9, -W_MAX, W_MAX), dt);
      return false;
    }

    byHand(dt) {
      let v = this.stick.v * V_MAX * this.k, w = this.stick.w * W_MAX;
      const ahead = (Math.sign(v) * 16 + v * 0.16) * 1;
      const now = this.gap(this.x, this.y);
      const then = this.gap(this.x + Math.cos(this.th) * ahead, this.y + Math.sin(this.th) * ahead);
      if (then < this.R - 3 * this.k && then < now) { v = 0; if (Math.abs(this.v) > 1) this.v *= 0.6; }
      this.drive(v, w, dt);
    }

    drive(v, w, dt) {
      const lim = Math.abs(v) > Math.abs(this.v) ? ACC : DEC;
      this.v += clamp(v - this.v, -lim * dt, lim * dt);
      this.w += clamp(w - this.w, -15 * dt, 15 * dt);
      if (!v && Math.abs(this.v) < 0.4) this.v = 0;
      if (!w && Math.abs(this.w) < 0.02) this.w = 0;
      this.th = wrap(this.th + this.w * dt);
      const d = this.v * dt;
      this.x = clamp(this.x + Math.cos(this.th) * d, 20 * this.k, this.W - 20 * this.k);
      this.y = clamp(this.y + Math.sin(this.th) * d, 20 * this.k, this.H - 20 * this.k);
      this.odo += Math.abs(d);
    }

    /* ---------- Lidar ---------- */

    lookAround() {
      const ox = this.x - Math.cos(this.th) * 12.5 * this.k, oy = this.y - Math.sin(this.th) * 12.5 * this.k, far = this.range;
      const near = this.obstacles.filter((o) => {
        const dx = Math.max(o.x - ox, 0, ox - o.x - o.w), dy = Math.max(o.y - oy, 0, oy - o.y - o.h);
        return dx * dx + dy * dy < far * far && !(ox > o.x && ox < o.x + o.w && oy > o.y && oy < o.y + o.h);
      });
      const trees = this.fixed.filter((o) => Math.hypot(o.x - ox, o.y - oy) - o.r < far);
      const hits = [];
      for (let b = 0; b < BEAMS; b++) {
        const a = (b / BEAMS) * TAU, c = Math.cos(a), s = Math.sin(a);
        let t = far;
        for (const o of near) {
          const x1 = (o.x - ox) / c, x2 = (o.x + o.w - ox) / c, y1 = (o.y - oy) / s, y2 = (o.y + o.h - oy) / s;
          const lo = Math.max(Math.min(x1, x2), Math.min(y1, y2)), hi = Math.min(Math.max(x1, x2), Math.max(y1, y2));
          if (lo > 0 && lo <= hi && lo < t) t = lo;
        }
        for (const o of trees) {
          const dx = o.x - ox, dy = o.y - oy, m = dx * c + dy * s, q = o.r * o.r - (dx * dx + dy * dy - m * m);
          if (m > 0 && q > 0) { const r = m - Math.sqrt(q); if (r > 0 && r < t) t = r; }
        }
        this.scan[b] = t;
        if (t < far) hits.push({ x: ox + c * (t - 2), y: oy + s * (t - 2), d: t / far, a });
      }
      this.hits = hits;
      this.eye = { x: ox, y: oy };
    }

    /* ---------- Words for the taskbar ---------- */

    get label() {
      const g = this.goal;
      switch (this.state) {
        case 'docked': return this.battery < 0.98 ? 'Charging' : 'Docked';
        case 'drive': case 'align': return g.by === 'you' ? 'Driving to your flag' : g.by === 'dock' ? 'Heading to the dock' : 'On patrol';
        case 'docking': return 'Backing onto the dock';
        case 'recover': return this.nearestFree(this.x, this.y, 8) ? 'Getting out from under' : 'Covered by a window';
        case 'blocked': return 'No way through';
        case 'drive-by-hand': return 'You’re driving';
        default: return this.patrol ? 'Looking around' : 'Parked';
      }
    }

    /* ---------- Drawing ---------- */

    sprite(dpr) {
      const px = Math.ceil(72 * this.k * dpr);
      if (this.spritePx === px) return this.spriteCv;
      if (!this.spriteImg) {
        this.spriteImg = new Image();
        this.spriteImg.src = `data:image/svg+xml,${encodeURIComponent(Desk.roverSVG)}`;
      }
      if (!this.spriteImg.complete || !this.spriteImg.naturalWidth) return null;
      const make = (tint) => {
        const c = document.createElement('canvas');
        c.width = px; c.height = Math.ceil((px * 68) / 72);
        const g = c.getContext('2d');
        g.drawImage(this.spriteImg, 0, 0, c.width, c.height);
        if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); }
        return c;
      };
      this.spritePx = px;
      this.spriteCv = [make(null), make('rgba(9,20,38,.62)')];
      return this.spriteCv;
    }

    draw(c, { night = 0, dpr = 1, time = 0, showPath = true, showScan = false, aim = null, beams = false, signal = '#ff5a43' }) {
      const { k } = this, now = performance.now();
      c.lineCap = 'round'; c.lineJoin = 'round';

      // Tyre marks, fading as the ground recovers
      const marks = Array.from({ length: 6 }, () => []);
      for (const p of this.trail) { const age = (now - p.t) / 26000; if (age < 1) marks[(age * 6) | 0].push(p); }
      marks.forEach((list, b) => {
        if (!list.length) return;
        c.beginPath();
        for (const p of list) for (const side of [-24.3 * k, 24.3 * k]) {
          const x = p.x - p.c * 15 * k - p.s * side, y = p.y - p.s * 15 * k + p.c * side;
          c.moveTo(x - p.s * 3 * k, y + p.c * 3 * k); c.lineTo(x + p.s * 3 * k, y - p.c * 3 * k);
        }
        c.strokeStyle = `rgba(10,24,18,${0.34 * (1 - b / 6)})`;
        c.lineWidth = 1.9 * k;
        c.stroke();
      });

      this.drawDock(c, night, time);

      // Planned path
      if (showPath && this.path.length > 1 && this.goal) {
        const mine = this.goal.by === 'you';
        c.beginPath();
        for (let i = this.seg + 1, s = this.path[this.seg].s + 26 * k; i < this.path.length; i++) {
          const p = this.path[i];
          if (p.s >= s) { s = p.s + 13 * k; c.moveTo(p.x, p.y); c.lineTo(p.x + 0.01, p.y); }
        }
        c.strokeStyle = 'rgba(8,24,17,.35)'; c.lineWidth = 6.4 * k; c.stroke();
        c.strokeStyle = mine ? signal : 'rgba(255,255,255,.82)'; c.lineWidth = 4 * k; c.stroke();
      }

      // Lidar: a rotating fan, and a dot wherever a beam lands
      if (this.eye && this.state !== 'docked') {
        const e = this.eye;
        if (showScan) {
          c.beginPath();
          for (let b = 0; b < BEAMS; b++) { const a = (b / BEAMS) * TAU, r = this.scan[b]; c.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); }
          c.closePath();
          c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.stroke();
        }
        c.beginPath();
        for (let b = 0; b < 26; b++) {
          const n = (((this.sweep / TAU) * BEAMS) | 0) - b, i = (n + BEAMS) % BEAMS, a = (i / BEAMS) * TAU, r = this.scan[i];
          c.moveTo(e.x + Math.cos(a) * 14 * k, e.y + Math.sin(a) * 14 * k); c.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
        }
        c.strokeStyle = `rgba(255,255,255,${showScan ? 0.2 : 0.085})`; c.lineWidth = 1.1; c.stroke();
        for (const h of this.hits) {
          const lag = ((this.sweep - h.a + TAU) % TAU) / TAU;
          c.globalAlpha = (1 - lag * 0.65) * (1 - h.d * 0.45);
          c.fillStyle = signal;
          c.beginPath(); c.arc(h.x, h.y, 2 * k, 0, TAU); c.fill();
        }
        c.globalAlpha = 1;
      }

      if (this.goal && this.goal.by === 'you') this.drawFlag(c, this.goal, time, signal, Math.min(1, (now - this.goal.born) / 260));
      if (aim) this.drawAim(c, aim, signal);

      if (beams && night > 0.02) this.drawBeams(c, night);

      // The robot
      const sp = this.sprite(dpr);
      const cs = Math.cos(this.th), sn = Math.sin(this.th);
      c.save();
      c.translate(this.x + 6.5 * k, this.y + 7.5 * k); c.rotate(this.th); c.scale(k, k);
      c.fillStyle = `rgba(6,18,13,${0.36 - 0.12 * night})`;
      c.beginPath();
      c.moveTo(-31, -14); c.lineTo(-26, -20); c.lineTo(17, -20); c.lineTo(30, -9.5); c.lineTo(30, 9.5); c.lineTo(17, 20); c.lineTo(-26, 20); c.lineTo(-31, 14); c.closePath();
      c.roundRect(-26, -29, 22, 9.5, 3); c.roundRect(-26, 19.5, 22, 9.5, 3);
      c.fill();
      c.restore();
      if (sp) {
        c.save();
        c.translate(this.x, this.y); c.rotate(this.th);
        const w = 72 * k, h = 68 * k;
        c.drawImage(sp[0], -w / 2, -h / 2, w, h);
        if (night > 0.01) { c.globalAlpha = night; c.drawImage(sp[1], -w / 2, -h / 2, w, h); c.globalAlpha = 1; }
        c.scale(k, k);
        // Treads roll with the odometer
        const roll = ((this.odo * Math.sign(this.v || 1)) / k) % 4;
        c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.beginPath();
        for (let x = -24 + ((roll + 4) % 4); x < -5; x += 4) { c.moveTo(x, -27); c.lineTo(x, -21); c.moveTo(x, 21.5); c.lineTo(x, 27.5); }
        c.stroke();
        // The lidar head turns
        const q = this.sweep - this.th;
        c.strokeStyle = `rgba(255,255,255,${0.6 - 0.2 * night})`; c.lineWidth = 1.6;
        c.beginPath(); c.arc(-12.5, 0, 7.2, q - 0.42, q + 0.42); c.stroke();
        c.restore();
      }
      // Status light, and headlamps after dark
      const bad = this.state === 'blocked' || this.state === 'recover';
      const lit = bad ? Math.sin(time * 9) > 0 : true;
      c.fillStyle = bad ? '#ff4b36' : this.state === 'docked' ? '#ffd166' : '#7dffb0';
      if (lit) { c.beginPath(); c.arc(this.x - cs * 28 * k, this.y - sn * 28 * k, 1.7 * k, 0, TAU); c.fill(); }
      if (night > 0.02) for (const side of [-11, 11]) {
        const x = this.x + (cs * 24 - sn * side) * k, y = this.y + (sn * 24 + cs * side) * k;
        const g = c.createRadialGradient(x, y, 0, x, y, 9 * k);
        g.addColorStop(0, `rgba(255,248,224,${night})`); g.addColorStop(0.28, `rgba(255,232,176,${0.75 * night})`); g.addColorStop(1, 'rgba(255,214,140,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, 9 * k, 0, TAU); c.fill();
      }
    }

    /* Plain headlight cones, for when the wallpaper shader isn't lighting the field itself */
    drawBeams(c, night) {
      const k = this.k, far = 340 * k;
      c.save();
      c.translate(this.x, this.y); c.rotate(this.th);
      for (const side of [-1, 1]) {
        const x = 24 * k, y = 11 * k * side, g = c.createRadialGradient(x, y, 0, x, y, far);
        g.addColorStop(0, `rgba(255,236,186,${0.2 * night})`); g.addColorStop(0.45, `rgba(255,228,168,${0.085 * night})`); g.addColorStop(1, 'rgba(255,220,150,0)');
        c.fillStyle = g;
        for (const half of [0.5, 0.38, 0.25]) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, far, side * 0.07 - half, side * 0.07 + half); c.closePath(); c.fill(); }
      }
      c.restore();
    }

    drawDock(c, night, time) {
      const { x, y, th } = this.dock, k = this.k;
      c.save();
      c.translate(x, y); c.rotate(th); c.scale(k, k);
      c.fillStyle = 'rgba(6,18,13,.28)'; c.beginPath(); c.roundRect(-35, -27, 48, 64, 7); c.fill();
      c.fillStyle = night > 0.5 ? '#3a4449' : '#5d696e'; c.beginPath(); c.roundRect(-40, -32, 48, 64, 7); c.fill();
      c.fillStyle = night > 0.5 ? '#2a3236' : '#465156'; c.beginPath(); c.roundRect(-40, -32, 11, 64, [7, 0, 0, 7]); c.fill();
      c.strokeStyle = '#f0c35a'; c.lineWidth = 2.4; c.globalAlpha = 0.9;
      c.beginPath(); c.moveTo(2, -26); c.lineTo(-22, -26); c.moveTo(2, 26); c.lineTo(-22, 26); c.stroke();
      c.globalAlpha = 1;
      const on = this.state === 'docked';
      c.fillStyle = on ? `rgba(125,255,176,${0.65 + 0.35 * Math.sin(time * 3)})` : 'rgba(255,209,102,.9)';
      c.beginPath(); c.arc(-34.5, 0, 2.6, 0, TAU); c.fill();
      if (!on) { c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.moveTo(-9, -11); c.lineTo(-19, 3); c.lineTo(-12.5, 3); c.lineTo(-14.5, 12); c.lineTo(-4, -2.5); c.lineTo(-10.5, -2.5); c.closePath(); c.fill(); }
      c.restore();
    }

    /* A survey flag, the wire kind used to mark spots in a field */
    drawFlag(c, g, time, signal, grow) {
      const k = this.k, h = 34 * k * (1 - (1 - grow) ** 3), wave = Math.sin(time * 4.5) * 1.8 * k;
      c.save();
      c.translate(g.x, g.y);
      c.strokeStyle = 'rgba(6,18,13,.32)'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(0, 0); c.lineTo(h * 0.72, h * 0.62); c.stroke();
      c.fillStyle = 'rgba(6,18,13,.26)'; c.beginPath(); c.moveTo(h * 0.72, h * 0.62); c.lineTo(h * 0.72 + 15 * k, h * 0.62 - 2 * k); c.lineTo(h * 0.42 + 13 * k, h * 0.36 - 1 * k); c.lineTo(h * 0.4, h * 0.34); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5 * k; c.beginPath(); c.ellipse(0, 0, 7 * k, 4.6 * k, 0, 0, TAU); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 2.1 * k; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke();
      c.fillStyle = signal; c.beginPath();
      c.moveTo(0, -h); c.quadraticCurveTo(9 * k, -h - 2 * k + wave, 19 * k, -h + 1 * k); c.lineTo(19 * k, -h + 13 * k); c.quadraticCurveTo(9 * k, -h + 10 * k + wave, 0, -h + 13 * k); c.closePath(); c.fill();
      if (g.th != null) { c.rotate(g.th); c.strokeStyle = signal; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(11 * k, 0); c.lineTo(30 * k, 0); c.moveTo(23 * k, -6 * k); c.lineTo(30 * k, 0); c.lineTo(23 * k, 6 * k); c.stroke(); }
      c.restore();
    }

    /* Press and drag sets the heading too, like RViz's 2D Goal Pose tool */
    drawAim(c, a, signal) {
      c.save();
      c.translate(a.x, a.y);
      c.strokeStyle = signal; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke();
      if (a.th != null) { c.rotate(a.th); c.lineWidth = 5; c.beginPath(); c.moveTo(9, 0); c.lineTo(56, 0); c.moveTo(44, -11); c.lineTo(57, 0); c.lineTo(44, 11); c.stroke(); }
      c.restore();
    }
  }

  Desk.rover = new Rover();
  Desk.LIDAR_BEAMS = BEAMS;
})();
