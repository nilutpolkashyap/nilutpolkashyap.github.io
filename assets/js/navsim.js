/*
 * Homepage navigation demo.
 *
 * A differential-drive robot explores an unknown floor plan with a simulated
 * lidar, building an occupancy grid as it goes. It drives to the nearest
 * unmapped cell until the map is complete, then patrols. Clicking the map sets a goal.
 *
 * Units are grid cells and seconds. No dependencies.
 */
(() => {
  const canvas = document.getElementById('navsim');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('navsim-status');
  const pauseBtn = document.getElementById('navsim-pause');
  const resetBtn = document.getElementById('navsim-reset');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const W = 72;
  const H = 52;
  const UNKNOWN = 0, FREE = 1, OCCUPIED = 2;
  const LIDAR_RANGE = 15;
  const LIDAR_BEAMS = 300;
  const INFLATION = 2;
  const MAX_SPEED = 7;
  const MAX_TURN = 3.2;

  const at = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  /* ---------- World ---------- */

  const world = new Uint8Array(W * H);
  const block = (x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) world[at(i, j)] = 1;
  };
  // Outer walls
  block(1, 1, 70, 1); block(1, 50, 70, 1); block(1, 1, 1, 50); block(70, 1, 1, 50);
  // Rooms, with gaps left as doorways
  block(26, 1, 1, 11); block(26, 19, 1, 9); block(1, 27, 10, 1); block(18, 27, 9, 1);
  block(26, 27, 14, 1); block(47, 27, 24, 1);
  block(48, 27, 1, 7); block(48, 41, 1, 10);
  // Planting beds
  for (const y of [8, 16]) { block(34, y, 13, 2); block(53, y, 11, 2); }
  // Furniture and pillars
  block(6, 6, 6, 3); block(17, 14, 3, 6); block(5, 19, 4, 3);
  block(9, 36, 9, 2); block(9, 43, 9, 2); block(28, 34, 3, 3); block(37, 41, 3, 3);
  block(56, 35, 3, 9); block(64, 33, 6, 2);

  /* ---------- State ---------- */

  let known, blocked, robot, path, goal, userGoal, exploring, hits, trail, clock, nextPlan, goalSince;

  function reset() {
    known = new Uint8Array(W * H);
    blocked = new Uint8Array(W * H);
    robot = { x: 30.5, y: 22.5, th: -0.6, v: 0, w: 0 };
    path = []; hits = []; trail = [];
    goal = null; userGoal = false; exploring = false;
    clock = 0; nextPlan = 0; goalSince = 0;
    scan();
  }

  /* ---------- Lidar and mapping ---------- */

  function scan() {
    hits = [];
    for (let b = 0; b < LIDAR_BEAMS; b++) {
      const a = robot.th + (b / LIDAR_BEAMS) * Math.PI * 2;
      const dx = Math.cos(a) * 0.3, dy = Math.sin(a) * 0.3;
      let x = robot.x, y = robot.y;
      for (let r = 0; r < LIDAR_RANGE; r += 0.3) {
        x += dx; y += dy;
        const cx = x | 0, cy = y | 0;
        if (!inside(cx, cy)) break;
        if (world[at(cx, cy)]) {
          known[at(cx, cy)] = OCCUPIED;
          if (b % 3 === 0) hits.push([x, y]);
          break;
        }
        known[at(cx, cy)] = FREE;
      }
    }
  }

  function inflate() {
    blocked.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (known[at(x, y)] !== OCCUPIED) continue;
      for (let j = -INFLATION; j <= INFLATION; j++) for (let i = -INFLATION; i <= INFLATION; i++) {
        if (i * i + j * j <= INFLATION * INFLATION + 1 && inside(x + i, y + j)) blocked[at(x + i, y + j)] = 1;
      }
    }
  }

  /* ---------- Planning ---------- */

  const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  // Dijkstra from the robot to every reachable cell, assuming unknown space is free.
  function costField() {
    const cost = new Float64Array(W * H).fill(Infinity);
    const prev = new Int32Array(W * H).fill(-1);
    const heap = [];
    const push = (c, i) => {
      let n = heap.push([c, i]) - 1;
      while (n && heap[(n - 1) >> 1][0] > heap[n][0]) {
        const p = (n - 1) >> 1;
        [heap[p], heap[n]] = [heap[n], heap[p]];
        n = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let n = 0; ;) {
          let m = n;
          for (const k of [2 * n + 1, 2 * n + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k;
          if (m === n) break;
          [heap[m], heap[n]] = [heap[n], heap[m]];
          n = m;
        }
      }
      return top;
    };

    const start = at(robot.x | 0, robot.y | 0);
    cost[start] = 0;
    push(0, start);
    while (heap.length) {
      const [c, i] = pop();
      if (c > cost[i]) continue;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy, d] of STEPS) {
        const nx = x + dx, ny = y + dy;
        if (!inside(nx, ny)) continue;
        const n = at(nx, ny);
        if (known[n] === OCCUPIED) continue;
        // Inflated cells are only usable to escape from one we are already in.
        if (blocked[n] && !(blocked[i] && c < 12)) continue;
        const nc = c + d * (blocked[n] ? 4 : 1);
        if (nc < cost[n]) { cost[n] = nc; prev[n] = i; push(nc, n); }
      }
    }
    return { cost, prev };
  }

  // Closest unmapped cell that could still be reached.
  function nearestUnknown(cost) {
    let best = -1;
    for (let i = 0; i < cost.length; i++) {
      if (known[i] === UNKNOWN && !blocked[i] && cost[i] < (best < 0 ? Infinity : cost[best])) best = i;
    }
    return best;
  }

  function randomTarget(cost) {
    const options = [];
    for (let i = 0; i < cost.length; i++) if (cost[i] > 18 && cost[i] < Infinity && !blocked[i]) options.push(i);
    return options.length ? options[(Math.random() * options.length) | 0] : -1;
  }

  function plan() {
    inflate();
    const { cost, prev } = costField();

    // An exploration goal is done as soon as the lidar has seen it.
    if (goal && exploring && !userGoal && known[at(goal.x | 0, goal.y | 0)]) goal = null;

    if (!goal) {
      let target = nearestUnknown(cost);
      exploring = target >= 0;
      if (!exploring) target = randomTarget(cost);
      if (target < 0) return;
      goal = { x: target % W + 0.5, y: ((target / W) | 0) + 0.5 };
      goalSince = clock;
      say(exploring ? 'Exploring' : 'Map complete, patrolling');
    }

    // Snap to the closest cell the robot can actually reach.
    let end = -1, bestD = Infinity;
    for (let i = 0; i < cost.length; i++) {
      if (cost[i] === Infinity || blocked[i]) continue;
      const d = Math.hypot(i % W + 0.5 - goal.x, ((i / W) | 0) + 0.5 - goal.y);
      if (d < bestD) { bestD = d; end = i; }
    }
    path = [];
    for (let i = end; i >= 0; i = prev[i]) path.push([i % W + 0.5, ((i / W) | 0) + 0.5]);
    path.reverse();
  }

  /* ---------- Control ---------- */

  function step(dt) {
    clock += dt;
    if (clock >= nextPlan) { plan(); nextPlan = clock + 0.4; }

    let v = 0, w = 0;
    if (path.length) {
      const end = path[path.length - 1];
      const remaining = Math.hypot(end[0] - robot.x, end[1] - robot.y);
      if (remaining < 0.8 || clock - goalSince > 30) {
        if (userGoal) say('Goal reached');
        goal = null; userGoal = false; path = [];
        nextPlan = clock + 0.7;
      } else {
        // Steer towards a point slightly ahead on the path.
        let near = 0, nearD = Infinity;
        path.forEach(([x, y], i) => {
          const d = Math.hypot(x - robot.x, y - robot.y);
          if (d < nearD) { nearD = d; near = i; }
        });
        const [tx, ty] = path[Math.min(near + 2, path.length - 1)];
        let err = Math.atan2(ty - robot.y, tx - robot.x) - robot.th;
        err = Math.atan2(Math.sin(err), Math.cos(err));
        w = Math.max(-MAX_TURN, Math.min(MAX_TURN, err * 4.5));
        v = MAX_SPEED * Math.max(0, 1 - Math.abs(err) / 0.9) * Math.min(1, 0.35 + remaining / 5);
      }
    }
    const blend = Math.min(1, dt * 9);
    robot.v += (v - robot.v) * blend;
    robot.w += (w - robot.w) * blend;
    robot.th += robot.w * dt;
    const nx = robot.x + Math.cos(robot.th) * robot.v * dt;
    const ny = robot.y + Math.sin(robot.th) * robot.v * dt;
    if (!world[at(nx | 0, ny | 0)]) { robot.x = nx; robot.y = ny; }

    const last = trail[trail.length - 1];
    if (!last || Math.hypot(last[0] - robot.x, last[1] - robot.y) > 0.5) {
      trail.push([robot.x, robot.y]);
      if (trail.length > 90) trail.shift();
    }
    scan();
  }

  /* ---------- Drawing ---------- */

  const grid = document.createElement('canvas');
  grid.width = W; grid.height = H;
  const gridCtx = grid.getContext('2d');
  const pixels = gridCtx.createImageData(W, H);
  let scale = 10;

  function drawMap() {
    for (let i = 0; i < known.length; i++) {
      // Unknown cells stay transparent so the page background shows through.
      let c = [0, 0, 0, 0];
      if (known[i] === OCCUPIED) c = [24, 24, 32, 255];
      else if (known[i] === FREE) c = blocked[i] ? [226, 222, 246, 255] : [255, 255, 255, 255];
      pixels.data.set(c, i * 4);
    }
    gridCtx.putImageData(pixels, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(grid, 0, 0, W, H);
  }

  function line(points, colour, width) {
    if (points.length < 2) return;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = colour; ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawRobot() {
    ctx.save();
    ctx.translate(robot.x, robot.y);
    ctx.rotate(robot.th);
    ctx.fillStyle = '#2b2b33';
    ctx.fillRect(-1.1, -1.75, 1.3, 0.6);
    ctx.fillRect(-1.1, 1.15, 1.3, 0.6);
    ctx.beginPath();
    [[-1.6, -1.1], [0.9, -1.1], [1.7, -0.5], [1.7, 0.5], [0.9, 1.1], [-1.6, 1.1]]
      .forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = '#e9e6da'; ctx.fill();
    ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 0.16; ctx.stroke();
    ctx.fillStyle = '#c8322b'; ctx.fillRect(0.85, -0.4, 0.5, 0.8);
    ctx.beginPath(); ctx.arc(-0.35, 0, 0.72, 0, 7);
    ctx.fillStyle = '#3b3f86'; ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawMap();
    line(trail, 'rgba(52,20,182,.22)', 0.3);
    line(path, '#3414b6', 0.32);
    if (goal && path.length) {
      const [gx, gy] = path[path.length - 1];
      ctx.beginPath(); ctx.arc(gx, gy, userGoal ? 1.1 : 0.6, 0, 7);
      ctx.strokeStyle = '#3414b6'; ctx.lineWidth = 0.32; ctx.stroke();
    }
    ctx.fillStyle = '#e0261c';
    for (const [x, y] of hits) ctx.fillRect(x - 0.17, y - 0.17, 0.34, 0.34);
    drawRobot();
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.width * H / W);
    scale = canvas.width / W;
    draw();
  }

  function say(text) {
    if (statusEl && statusEl.textContent !== text) statusEl.textContent = text;
  }

  /* ---------- Loop and input ---------- */

  let paused = reducedMotion, visible = true, lastTime = 0, frame = 0;

  function fastForward(seconds) {
    for (let t = 0; t < seconds; t += 1 / 30) step(1 / 30);
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    step(dt);
    draw();
    schedule();
  }

  function schedule() {
    if (!paused && visible && !frame) frame = requestAnimationFrame(tick);
  }

  function setPaused(value) {
    paused = value;
    pauseBtn.textContent = paused ? 'Play' : 'Pause';
    if (paused && frame) { cancelAnimationFrame(frame); frame = 0; }
    lastTime = performance.now();
    schedule();
  }

  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    goal = { x: (e.clientX - box.left) / box.width * W, y: (e.clientY - box.top) / box.height * H };
    userGoal = true;
    goalSince = clock;
    nextPlan = 0;
    say('Driving to your goal');
    if (reducedMotion && paused) {
      for (let i = 0; i < 900 && userGoal; i++) step(1 / 30);
      draw();
    } else if (paused) setPaused(false);
  });
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  resetBtn.addEventListener('click', () => { reset(); draw(); });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastTime = performance.now();
    schedule();
  });
  const sizing = new ResizeObserver(resize);

  reset();
  fastForward(reducedMotion ? 40 : 14);
  visibility.observe(canvas);
  sizing.observe(canvas);
  setPaused(paused);
})();
