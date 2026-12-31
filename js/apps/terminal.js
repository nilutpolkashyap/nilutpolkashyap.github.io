/* Terminal: the site as a file system, plus ros2 commands that read the robot's live state. */
(() => {
  'use strict';
  const Desk = window.Desk, C = window.CONTENT;
  const { el, rover, month } = Desk;

  const link = (url) => el('a', { href: url, target: '_blank', rel: 'noopener' }, url.replace(/^https?:\/\/(www\.)?/, ''));
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* Files are functions that return lines. A line is a string, or an array mixing strings and nodes. */
  const files = {
    'about.txt': () => [C.person.name, C.person.intro, '', ...C.person.story.flatMap((p) => [p, ''])].slice(0, -1),
    'skills.txt': () => C.skills.map((s) => [el('b', null, s.label.padEnd(15)), s.items.join(', ')]),
    'contact.txt': () => C.links.map((l) => [el('b', null, l.name.padEnd(15)), link(l.url)]),
    'open-source.txt': () => C.openSource.flatMap((p) => [[el('b', null, p.title)], [link(p.url)]]),
    'talks.txt': () => C.talks.flatMap((t) => [[el('b', null, t.title)], `${t.kind}, ${t.event}${t.date ? `, ${month(t.date)}` : ''}`]),
    'writing.txt': () => C.writing.flatMap((w) => [[el('b', null, w.title)], [link(w.url)]]),
    experience: Object.fromEntries(C.experience.map((e) => [`${slug(e.org)}.txt`, () => [[el('b', null, `${e.role}, ${e.org}`)], `${month(e.from)} to ${month(e.to)}${e.place ? `, ${e.place}` : ''}`, ...e.points.map((p) => `  • ${p}`), e.skills.length ? `Skills: ${e.skills.join(', ')}` : ''].filter(Boolean)])),
    projects: Object.fromEntries(C.projects.map((p) => [`${p.slug}.md`, () => [[el('b', null, p.title)], p.summary, `Built with: ${p.tags.join(', ')}`, ...p.links.map((l) => [`${l.label}: `, link(l.url)])]])),
    awards: Object.fromEntries([...new Set(C.awards.map((a) => a.date.slice(0, 4)))].map((y) => [`${y}.txt`, () => C.awards.filter((a) => a.date.startsWith(y)).map((a) => [el('b', null, a.prize), `, ${a.event}`, a.project ? `: ${a.project}` : ''])])),
  };

  const f = (n, d = 3) => (Object.is(n, -0) ? 0 : n).toFixed(d);
  const topics = {
    '/battery_state': ['sensor_msgs/msg/BatteryState', () => [`percentage: ${f(rover.battery, 2)}`, `power_supply_status: ${rover.state === 'docked' ? 'CHARGING' : 'DISCHARGING'}`]],
    '/cmd_vel': ['geometry_msgs/msg/Twist', () => [`linear: {x: ${f(rover.v / 100)}}`, `angular: {z: ${f(-rover.w)}}`]],
    '/global_costmap/costmap': ['nav_msgs/msg/OccupancyGrid', () => [`info: {resolution: ${f(rover.cell / 100, 2)}, width: ${rover.cols}, height: ${rover.rows}}`, `obstacles: ${rover.obstacles.filter((o) => o.kind === 'window').length} windows, ${rover.obstacles.filter((o) => o.kind === 'icon').length} icons, ${rover.fixed.length} trees`]],
    '/goal_pose': ['geometry_msgs/msg/PoseStamped', () => (rover.goal ? [`position: {x: ${f(rover.goal.x / 100, 2)}, y: ${f((rover.H - rover.goal.y) / 100, 2)}}`] : ['# no goal set'])],
    '/odom': ['nav_msgs/msg/Odometry', () => { const p = Desk.pose(); return [`position: {x: ${f(p.x)}, y: ${f(p.y)}}`, `yaw: ${f(p.yaw)}`, `twist: {linear: ${f(rover.v / 100)}, angular: ${f(-rover.w)}}`]; }],
    '/plan': ['nav_msgs/msg/Path', () => [`poses: ${rover.path.length}`, `length: ${f(rover.stats.length / 100, 2)}`, `planning_time_ms: ${f(rover.stats.ms, 1)}`]],
    '/scan': ['sensor_msgs/msg/LaserScan', () => [`beams: ${Desk.LIDAR_BEAMS}`, `hits: ${rover.hits.length}`, `closest: ${f(Math.min(...rover.scan) / 100, 2)}`, `range_max: ${f(rover.range / 100, 2)}`]],
  };
  const nodes = ['/battery_monitor', '/bt_navigator', '/controller_server', '/docking_server', '/global_costmap/global_costmap', '/lidar_driver', '/planner_server'];

  Desk.app({
    id: 'terminal', title: 'Terminal', icon: 'terminal', about: 'Type help, or try ros2 topic list', words: 'console shell bash command line ros2 cli',
    w: 720, h: 440, minW: 320, minH: 240,
    mount(body, win) {
      let cwd = [], past = [], at = 0, job = null;
      const log = el('div.log', { role: 'log' }), ps = el('span.ps'), input = el('input', { id: 'term-in', type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Command' });
      const stopBtn = el('button.btn', { type: 'button', hidden: true, onclick: () => stop() }, 'Stop (Ctrl+C)');
      const form = el('form', { onsubmit: (e) => { e.preventDefault(); enter(); } }, ps, input);
      const box = el('div.term', null, log, form, stopBtn);
      body.append(box);
      box.addEventListener('click', () => { if (!String(getSelection())) input.focus({ preventScroll: true }); });

      const prompt = () => `${C.person.handle}@field:${cwd.length ? `~/${cwd.join('/')}` : '~'}$`;
      const say = (line = '', cls = '') => { log.append(el(`p${cls ? `.${cls}` : ''}`, null, line === '' ? '\u00a0' : line)); while (log.childElementCount > 500) log.firstChild.remove(); };
      const sayAll = (lines) => lines.forEach((l) => say(l));
      const down = () => { box.scrollTop = box.scrollHeight; };

      function stop() { if (!job) return; clearInterval(job); job = null; stopBtn.hidden = true; form.hidden = false; say('^C', 'dim'); down(); input.focus(); }
      function every(ms, fn) { fn(); job = setInterval(() => { fn(); down(); }, ms); stopBtn.hidden = false; form.hidden = true; stopBtn.focus(); }

      const look = (path) => {
        const parts = path.startsWith('~') || path.startsWith('/') ? [] : [...cwd];
        for (const s of path.replace(/^~?\/?/, '').split('/')) { if (!s || s === '.') continue; if (s === '..') parts.pop(); else parts.push(s); }
        let n = files;
        for (const p of parts) { if (typeof n !== 'object' || !Object.hasOwn(n, p)) return { parts, node: undefined }; n = n[p]; }
        return { parts, node: n };
      };
      const go = (x, y) => {
        if (![x, y].every(Number.isFinite)) return say('Give me a position in metres, for example: goto 4.0 3.5', 'err');
        const ok = rover.sendTo(x * 100, rover.H - y * 100);
        if (!ok) return say('Goal rejected: no way through right now.', 'err');
        const gx = rover.goal.x / 100, gy = (rover.H - rover.goal.y) / 100, moved = Math.hypot(gx - x, gy - y) > 0.05;
        say(`${moved ? 'Something is in the way there. Driving as close as it can get:' : 'Goal accepted. Driving to'} x ${gx.toFixed(2)}, y ${gy.toFixed(2)}.`, 'ok');
      };

      const cmds = {
        help: ['what you can type', () => sayAll([...Object.entries(cmds).filter(([, v]) => v[0]).map(([k, v]) => [el('b', null, k.padEnd(12)), v[0]]), '', 'Tab completes, the up arrow repeats.'])],
        ls: ['list files', (a) => { const { node } = look(a[0] || '.'); if (node === undefined) return say(`ls: ${a[0]}: no such file or folder`, 'err'); if (typeof node === 'function') return say(a[0]); say(Object.keys(node).flatMap((k) => [typeof node[k] === 'function' ? k : el('b.dir', null, `${k}/`), '   '])); }],
        cd: ['change folder', (a) => { const { parts, node } = look(a[0] || '~'); if (node === undefined || typeof node === 'function') return say(`cd: ${a[0]}: no such folder`, 'err'); cwd = parts; }],
        cat: ['read a file, for example: cat about.txt', (a) => { if (!a[0]) return say('cat: which file? Try ls first.', 'err'); const { node } = look(a[0]); if (node === undefined) say(`cat: ${a[0]}: no such file`, 'err'); else if (typeof node === 'object') say(`cat: ${a[0]} is a folder`, 'err'); else sayAll(node()); }],
        open: ['open an app, for example: open awards', (a) => { const q = (a[0] || '').toLowerCase(), app = Object.values(Desk.apps).find((x) => x.id === q || x.title.toLowerCase() === a.join(' ').toLowerCase()), p = C.projects.find((x) => x.slug === q); if (app) setTimeout(() => Desk.open(app.id), 60); else if (p) setTimeout(() => Desk.open('projects', p.slug), 60); else say(`open: try ${Object.keys(Desk.apps).join(', ')}`, 'err'); }],
        ros2: ['talk to the robot: ros2 topic list, ros2 topic echo /odom', ros2],
        goto: ['send the robot to x y in metres', (a) => go(parseFloat(a[0]), parseFloat(a[1]))],
        dock: ['send the robot home to charge', () => { rover.goHome(); say(rover.state === 'docked' ? 'Already on the dock.' : 'Heading to the dock.', 'ok'); }],
        patrol: ['patrol on, or patrol off', (a) => { if (!/^(on|off)$/.test(a[0] || '')) return say('Say patrol on, or patrol off.', 'err'); Desk.set('patrol', a[0] === 'on'); say(`Patrol is ${a[0]}.`, 'ok'); }],
        theme: ['theme day, night or auto', (a) => { if (!/^(day|night|auto)$/.test(a[0] || '')) return say('Say theme day, theme night or theme auto.', 'err'); Desk.set('theme', a[0]); }],
        fastfetch: ['system summary', fetchInfo],
        clear: ['clear the screen', () => log.replaceChildren()],
        exit: ['close this window', () => win.close()],
        pwd: ['', () => say(`/home/${C.person.handle}${cwd.map((p) => `/${p}`).join('')}`)],
        whoami: ['', () => say(`${C.person.name}, ${C.person.role.toLowerCase()}`)],
        date: ['', () => say(new Date().toString())],
        echo: ['', (a) => say(a.join(' '))],
        history: ['', () => past.forEach((h, i) => say(`${String(i + 1).padStart(4)}  ${h}`))],
        neofetch: ['', fetchInfo],
        sudo: ['', () => say(`${C.person.handle} is not in the sudoers file. This incident will be reported to the robot.`, 'err')],
        rm: ['', () => say('rm: this portfolio took a while to write. Declined.', 'err')],
      };

      function ros2(a) {
        const [what, verb, name] = a;
        if (what === 'node' && verb === 'list') return sayAll(nodes);
        if (what === 'topic') {
          if (verb === 'list') return sayAll(Object.entries(topics).map(([t, [type]]) => (a.includes('-t') ? `${t} [${type}]` : t)));
          if (['echo', 'info', 'hz'].includes(verb)) {
            const t = topics[name];
            if (!t) return say(name ? `Topic ${name} does not exist. Try ros2 topic list.` : `Which topic? For example: ros2 topic ${verb} /odom`, 'err');
            if (verb === 'info') return sayAll([`Type: ${t[0]}`, 'Publisher count: 1', `Subscription count: ${Desk.find('navigator') ? 1 : 0}`]);
            if (verb === 'echo') { const show = () => { sayAll(t[1]()); say('---', 'dim'); }; return a.includes('--once') ? show() : every(500, show); }
            let n = 0, t0 = performance.now(); const off = Desk.on('tick', () => n++);
            say('Measuring for one second.', 'dim');
            return void setTimeout(() => { off(); say(`average rate: ${((1000 * n) / (performance.now() - t0)).toFixed(1)}`); down(); }, 1000);
          }
        }
        if (what === 'action') {
          if (verb === 'list') return say('/navigate_to_pose');
          if (verb === 'send_goal') { const s = a.join(' '), x = /\bx:\s*(-?[\d.]+)/.exec(s), y = /\by:\s*(-?[\d.]+)/.exec(s); return x && y ? go(+x[1], +y[1]) : say('For example: ros2 action send_goal /navigate_to_pose "{x: 4.0, y: 3.5}"', 'err'); }
        }
        sayAll(['ros2 node list', 'ros2 topic list [-t]', 'ros2 topic echo /odom [--once]', 'ros2 topic hz /scan', 'ros2 topic info /plan', 'ros2 action send_goal /navigate_to_pose "{x: 4.0, y: 3.5}"']);
      }

      function fetchInfo() {
        const up = Math.round(performance.now() / 1000), st = rover.stats;
        const art = ['     .-------.     ', '     |_______|     ', '  ___|_______|___  ', ' |  o         o  |]', ' |_______________| ', '   (@)       (@)   '];
        const info = [['', `${C.person.handle}@field`], ['Role', C.person.role], ['Display', `${innerWidth} x ${innerHeight}`], ['Uptime', up > 90 ? `${Math.round(up / 60)} min` : `${up} s`], ['Robot', `${rover.label}, ${Math.round(rover.battery * 100)}% battery`], ['Planner', st.plans ? `A*, ${st.cells} cells in ${st.ms.toFixed(1)} ms` : 'A*, idle']];
        art.forEach((l, i) => say([el('span.art-line', null, l), '  ', info[i][0] ? el('b', null, `${info[i][0]}: `) : '', info[i][1]]));
      }

      function enter() {
        const raw = input.value;
        input.value = '';
        say([el('span.ps', null, prompt()), ' ', raw]);
        const t = raw.trim();
        if (t) {
          past.push(t); at = past.length;
          const [c, ...a] = (t.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((s) => s.replace(/^["']|["']$/g, ''));
          if (Object.hasOwn(cmds, c)) cmds[c][1](a); else say(`${c}: command not found. Type help to see what works.`, 'err');
        }
        ps.textContent = prompt();
        down();
      }

      function complete() {
        const v = input.value, parts = v.split(' '), word = parts.pop(), head = parts.join(' ');
        let pool;
        if (!parts.length) pool = Object.keys(cmds).filter((k) => cmds[k][0]);
        else if (parts[0] === 'ros2') pool = parts.length === 1 ? ['topic', 'node', 'action'] : parts.length === 2 ? { topic: ['list', 'echo', 'hz', 'info'], node: ['list'], action: ['list', 'send_goal'] }[parts[1]] || [] : parts[1] === 'action' ? ['/navigate_to_pose'] : Object.keys(topics);
        else if (parts[0] === 'open') pool = [...Object.keys(Desk.apps), ...C.projects.map((p) => p.slug)];
        else if (parts[0] === 'theme') pool = ['day', 'night', 'auto'];
        else if (parts[0] === 'patrol') pool = ['on', 'off'];
        else {
          const cut = word.lastIndexOf('/') + 1, dir = look(word.slice(0, cut) || '.').node;
          pool = dir && typeof dir === 'object' ? Object.keys(dir).map((k) => word.slice(0, cut) + k + (typeof dir[k] === 'object' ? '/' : '')) : [];
        }
        const m = pool.filter((k) => k.startsWith(word));
        if (!m.length) return;
        let pre = m[0];
        for (const k of m) while (!k.startsWith(pre)) pre = pre.slice(0, -1);
        if (m.length > 1 && pre === word) { say([el('span.ps', null, prompt()), ' ', v]); say(m.join('   '), 'dim'); down(); return; }
        input.value = (head ? `${head} ` : '') + pre + (m.length === 1 && !pre.endsWith('/') ? ' ' : '');
      }

      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { if (at > 0) input.value = past[--at]; e.preventDefault(); }
        else if (e.key === 'ArrowDown') { at = Math.min(past.length, at + 1); input.value = past[at] || ''; e.preventDefault(); }
        else if (e.key === 'Tab' && input.value.trim() && !e.shiftKey) { complete(); e.preventDefault(); }
        else if (e.key === 'l' && e.ctrlKey) { log.replaceChildren(); e.preventDefault(); }
        else if (e.key === 'c' && e.ctrlKey && !String(getSelection())) { say([el('span.ps', null, prompt()), ' ', input.value, '^C']); input.value = ''; down(); }
      });
      box.addEventListener('keydown', (e) => { if (job && ((e.key === 'c' && e.ctrlKey) || e.key === 'q')) { e.preventDefault(); stop(); } });

      ps.textContent = prompt();
      say(['Type ', el('b', null, 'help'), ' to see what works, or try ', el('b', null, 'ros2 topic echo /odom'), ' to watch the robot’s live position.']);
      const focus = () => { if (!Desk.small.matches) (job ? stopBtn : input).focus({ preventScroll: true }); };
      return { focus, close: () => clearInterval(job) };
    },
  });
})();
