/* Settings: look of the desktop and behaviour of the robot. */
(() => {
  'use strict';
  const Desk = window.Desk;
  const { el, icon } = Desk;

  Desk.app({
    id: 'settings', title: 'Settings', icon: 'settings', about: 'Theme, colour and robot behaviour', words: 'preferences dark mode theme accent color wallpaper',
    w: 560, h: 720, minW: 330, minH: 320,
    mount(body) {
      const P = Desk.prefs;
      const radios = (key, name, opts, cls) => el(`fieldset.${cls}`, null, el('legend', null, name), el('div', null, opts.map(([v, label, extra]) => el('label', null,
        el('input', { type: 'radio', name: key, value: v, checked: P[key] === v, onchange: () => Desk.set(key, v) }), extra, el('span', null, label)))));
      const toggle = (key, label, hint) => el('label.switch', null, el('span', null, el('b', null, label), el('small', null, hint)), el('input', { type: 'checkbox', role: 'switch', checked: P[key], data: { key }, onchange: (e) => Desk.set(key, e.target.checked) }));
      const sky = (c) => el(`i.sky.${c}`);

      body.append(el('form.settings', { onsubmit: (e) => e.preventDefault() },
        radios('theme', 'Time of day', [['day', 'Day', sky('d')], ['night', 'Night', sky('n')], ['auto', 'Match my system', sky('a')]], 'looks'),
        radios('accent', 'Accent colour', [['field', 'Field'], ['flax', 'Flax'], ['loam', 'Loam'], ['camera', 'Camera red']].map(([v, l]) => [v, l, el(`i.dot.${v}`)]), 'dots'),
        el('h3', null, 'Robot'),
        toggle('patrol', 'Patrol on its own', 'Picks its own places to go when you haven’t sent it anywhere'),
        toggle('avoid', 'Treat windows as obstacles', 'Turn this off and it drives straight underneath them'),
        toggle('path', 'Show the planned path', 'White dots on patrol, red when it’s heading for your flag'),
        toggle('scan', 'Show the lidar scan', 'Draws everything its laser can reach'),
        el('h3', null, 'Desktop'),
        toggle('clouds', 'Drifting clouds', 'Slow cloud shadows over the field in daylight'),
        el('p.credit', null, icon('app-start'), 'Built with plain HTML, CSS and JavaScript. The field is drawn by a shader, and the robot plans with A* over a costmap of this desktop.')));

      const off = Desk.on('prefs', () => {
        for (const n of body.querySelectorAll('input[type=radio]')) n.checked = Desk.prefs[n.name] === n.value;
        for (const n of body.querySelectorAll('input[type=checkbox]')) n.checked = Desk.prefs[n.dataset.key];
      });
      return { close: off };
    },
  });
})();
