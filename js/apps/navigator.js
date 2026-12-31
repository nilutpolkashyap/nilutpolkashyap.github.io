/*
 * Robot map: the desktop as the robot sees it. Colours follow RViz's costmap palette, so
 * pink is an obstacle, cyan is too close for the robot's body, and red fades to blue with distance.
 */
(() => {
  'use strict';
  const Desk = window.Desk;
  const { el, icon, rover, clamp } = Desk;

  const LUT = new Uint8ClampedArray(256 * 4);
  for (let v = 1; v < 256; v++) {
    const t = v / 252;
    const c = v === 254 ? [226, 74, 190, 235] : v === 253 ? [66, 214, 220, 215] : [60 + 180 * t, 96 - 34 * t, 226 - 142 * t, 30 + 190 * t];
    LUT.set(c, v * 4);
  }

  /* ROS convention: metres, x right, y up, origin bottom left */
  const pose = () => ({ x: rover.x / 100, y: (rover.H - rover.y) / 100, yaw: -rover.th });
  Desk.pose = pose;

  Desk.app({
    id: 'navigator', title: 'Robot map', icon: 'navigator', about: 'See the desktop as the robot does, and drive it', words: 'navigator rviz costmap lidar nav2 rover joystick teleop simulation',
    w: 700, h: 392, minW: 330, minH: 300,
    place(a) { const w = Math.min(700, a.w - 140), h = Math.min(392, a.h - 40); return { w, h, x: Math.min(118, a.w - w - 10), y: 22 }; },
    mount(body, win) {
      const cv = el('canvas', { role: 'img', 'aria-label': 'Live costmap of this desktop. Click to send the robot somewhere.' }), c = cv.getContext('2d');
      const tile = document.createElement('canvas'), tc = tile.getContext('2d');
      let ver = -1, textAt = 0;

      const state = el('h3'), cells = {};
      const line = (k, name) => el('div', null, el('dt', null, name), (cells[k] = el('dd')));
      const cell = el('i');
      const knob = el('i'), pad = el('div.pad', { role: 'application', tabindex: '0', 'aria-label': 'Joystick. Arrow keys drive the robot.' }, knob);
      body.append(el('div.navi', null,
        el('div.map', null, el('div.view', null, cv),
          el('ul.legend', null, [['lethal', 'Obstacle'], ['near', 'Too close to fit'], ['cost', 'Costs more to cross'], ['path', 'Path'], ['goal', 'Goal'], ['hit', 'Lidar hit']].map(([c, t]) => el('li', null, el(`i.${c}`), t)))),
        el('div.dash', null, state, el('span.cell', { 'aria-hidden': 'true' }, cell),
          el('dl', null, line('pos', 'Position'), line('yaw', 'Heading'), line('vel', 'Speed'), line('plan', 'Last plan'), line('left', 'Route')),
          el('div.drive', null, pad, el('div', null,
            el('button.btn', { type: 'button', onclick: () => rover.goHome() }, icon('i-dock'), 'Dock'),
            el('button.btn', { type: 'button', onclick: () => rover.stop() }, icon('i-stop'), 'Stop'))))));

      function costTile() {
        const { cols, rows, cost } = rover;
        tile.width = cols; tile.height = rows;
        const im = tc.createImageData(cols, rows);
        for (let n = 0; n < cost.length; n++) im.data.set(LUT.subarray(cost[n] * 4, cost[n] * 4 + 4), n * 4);
        tc.putImageData(im, 0, 0);
        ver = rover.mapVersion;
      }

      function draw() {
        const box = cv.parentElement, bw = box.clientWidth, bh = box.clientHeight;
        if (!bw || !rover.W) return;
        const s = Math.min(bw / rover.W, bh / rover.H), w = rover.W * s, h = rover.H * s, d = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
        if (ver !== rover.mapVersion) costTile();
        c.setTransform(d * s, 0, 0, d * s, 0, 0);
        c.fillStyle = '#1b2521'; c.fillRect(0, 0, rover.W, rover.H);
        c.strokeStyle = 'rgba(255,255,255,.075)'; c.lineWidth = 1 / s; c.beginPath();
        for (let x = 100; x < rover.W; x += 100) { c.moveTo(x, 0); c.lineTo(x, rover.H); }
        for (let y = rover.H - 100; y > 0; y -= 100) { c.moveTo(0, y); c.lineTo(rover.W, y); }
        c.stroke();
        c.imageSmoothingEnabled = true;
        c.drawImage(tile, 0, 0, rover.cols * rover.cell, rover.rows * rover.cell);

        // Name the obstacles, so it is clear these are the open windows
        c.textBaseline = 'middle'; c.textAlign = 'center';
        for (const o of rover.obstacles) if (o.kind === 'window') {
          c.fillStyle = 'rgba(20,28,25,.55)'; c.fillRect(o.x, o.y, o.w, o.h);
          c.strokeStyle = 'rgba(255,190,238,.9)'; c.lineWidth = 1.4 / s; c.strokeRect(o.x, o.y, o.w, o.h);
          if (o.label) { const f = clamp(12 / s, 10, o.w / 5); c.font = `600 ${f}px "Desk Sans", "Ubuntu Sans", sans-serif`; c.fillStyle = '#fff'; c.fillText(o.label, o.x + o.w / 2, o.y + o.h / 2, o.w * 0.9); }
        }
        if (rover.path.length > 1) {
          c.beginPath();
          rover.path.slice(rover.seg).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
          c.strokeStyle = '#8dffb6'; c.lineWidth = 2.2 / s; c.lineJoin = 'round'; c.stroke();
        }
        if (rover.goal) {
          const g = rover.goal;
          c.fillStyle = '#ff7a66'; c.beginPath(); c.arc(g.x, g.y, 4.4 / s, 0, 7); c.fill();
          c.strokeStyle = 'rgba(255,122,102,.55)'; c.lineWidth = 1.6 / s; c.beginPath(); c.arc(g.x, g.y, 9 / s, 0, 7); c.stroke();
        }
        c.fillStyle = '#ffd98a';
        for (const p of rover.hits) c.fillRect(p.x - 0.9 / s, p.y - 0.9 / s, 1.8 / s, 1.8 / s);
        c.save();
        c.translate(rover.x, rover.y); c.rotate(rover.th);
        const k = rover.k * Math.max(1, 0.26 / s);
        c.scale(k, k);
        c.fillStyle = '#fbf6ea'; c.strokeStyle = '#141c19'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(34, 0); c.lineTo(16, -24); c.lineTo(-28, -24); c.lineTo(-28, 24); c.lineTo(16, 24); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#434a98'; c.beginPath(); c.arc(-9, 0, 12, 0, 7); c.fill();
        c.restore();
      }

      function text(t) {
        if (t - textAt < 120) return;
        textAt = t;
        const p = pose(), st = rover.stats;
        const put = (n, v) => { if (n.textContent !== v) n.textContent = v; };
        put(state, rover.label);
        put(cells.pos, `${p.x.toFixed(2)}, ${p.y.toFixed(2)} m`);
        put(cells.yaw, `${Math.round((((p.yaw * 180) / Math.PI) + 360) % 360)}°`);
        put(cells.vel, `${(rover.v / 100).toFixed(2)} m/s`);
        put(cells.plan, st.plans ? `${st.cells} cells, ${st.ms.toFixed(1)} ms` : 'None yet');
        const P = rover.path;
        put(cells.left, P.length ? `${((P[P.length - 1].s - P[Math.min(rover.seg, P.length - 1)].s) / 100).toFixed(1)} m left` : 'None');
        cell.style.width = `${rover.battery * 100}%`;
        cell.parentElement.classList.toggle('low', rover.battery < 0.22);
      }

      cv.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        const r = cv.getBoundingClientRect();
        rover.sendTo(((e.clientX - r.left) / r.width) * rover.W, ((e.clientY - r.top) / r.height) * rover.H);
      });

      /* Driving by hand: the pad, or the arrow keys while this window is in front */
      const setStick = (x, y) => { knob.style.transform = `translate(${x * 26}px,${y * 26}px)`; rover.stick = x || y ? { v: -y, w: x } : null; };
      pad.addEventListener('pointerdown', (e) => {
        pad.setPointerCapture(e.pointerId);
        const r = pad.getBoundingClientRect();
        const move = (ev) => {
          let x = (ev.clientX - r.left - r.width / 2) / 30, y = (ev.clientY - r.top - r.height / 2) / 30;
          const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
          setStick(x, y);
        };
        const end = () => { pad.removeEventListener('pointermove', move); pad.removeEventListener('pointerup', end); pad.removeEventListener('pointercancel', end); setStick(0, 0); };
        pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
        move(e);
      });
      const held = new Set(), keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      const fromKeys = () => { let x = 0, y = 0; for (const q of held) { x += keys[q][0]; y += keys[q][1]; } setStick(clamp(x, -1, 1) * 0.8, clamp(y, -1, 1)); };
      win.el.addEventListener('keydown', (e) => { if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { held.add(e.key); fromKeys(); e.preventDefault(); } });
      const letGo = (e) => { if (e.type === 'blur' ? held.size : held.delete(e.key)) { if (e.type === 'blur') held.clear(); fromKeys(); } };
      addEventListener('keyup', letGo); addEventListener('blur', letGo);

      const off = Desk.on('tick', () => { if (!win.min) { draw(); text(performance.now()); } });
      return { close() { off(); removeEventListener('keyup', letGo); removeEventListener('blur', letGo); rover.stick = null; } };
    },
  });
})();
