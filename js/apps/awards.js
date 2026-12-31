/* Awards: a photo library of hackathon and contest prizes. */
(() => {
  'use strict';
  const Desk = window.Desk, C = window.CONTENT;
  const { el, icon, out, month } = Desk;
  const src = (n) => `assets/img/awards/${n}.webp`;
  const WORDS = ['no', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times', 'ten times'];
  const times = (n) => WORDS[n] || `${n} times`;

  Desk.app({
    id: 'awards', title: 'Awards', icon: 'awards', about: 'Photos and prizes from hackathons', words: 'photos gallery prizes hackathon achievements',
    w: 960, h: 640, minW: 330, minH: 340,
    mount(body, win, arg) {
      const all = C.awards;
      const hw = all.filter((a) => a.prize === 'Best Hardware Hack').length;
      const firsts = all.filter((a) => /^First (Overall|Prize)/.test(a.prize)).length;
      const years = [...new Set(all.map((a) => a.date.slice(0, 4)))];
      let year = null, open = -1, shot = 0;

      const chips = el('div.chips', { role: 'group', 'aria-label': 'Filter by year' });
      const grid = el('div.photos');
      const view = el('div.viewer', { hidden: true });
      const lib = el('div.library', null,
        el('div.lib-head', null,
          el('h3', null, `${all.length} prizes from hackathons and contests`),
          el('p', null, `Best Hardware Hack ${times(hw)}, first place ${times(firsts)}, between ${years[years.length - 1]} and ${years[0]}.`), chips),
        grid);
      body.append(lib, view);

      const list = () => all.map((a, i) => ({ a, i })).filter((x) => !year || x.a.date.startsWith(year));
      function draw() {
        chips.replaceChildren(...[null, ...years].map((y) => el('button', { type: 'button', 'aria-pressed': String(y === year), onclick: () => { year = y; draw(); } }, y || 'All', el('small', null, String(y ? all.filter((a) => a.date.startsWith(y)).length : all.length)))));
        grid.replaceChildren(...list().map(({ a, i }) => el('button.photo', { type: 'button', data: { i }, onclick: () => show(i) },
          el('img', { src: src(a.img[0]), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }),
          el('b', null, a.prize), el('small', null, a.event))));
      }

      function show(i, s = 0) {
        open = i; shot = s;
        const a = all[i], seq = list().map((x) => x.i), n = seq.indexOf(i);
        const step = (d) => show(seq[(n + d + seq.length) % seq.length]);
        const big = el('img', { src: src(a.img[shot]), alt: `${a.project || a.event}, photo ${shot + 1} of ${a.img.length}` });
        const first = view.hidden;
        view.replaceChildren(
          el('div.stage', null, big,
            el('button.nav.prev', { type: 'button', 'aria-label': 'Previous prize', onclick: () => step(-1) }, icon('i-back')),
            el('button.nav.next', { type: 'button', 'aria-label': 'Next prize', onclick: () => step(1) }, icon('i-next'))),
          el('div.about-shot', null,
            el('button.back', { type: 'button', onclick: hide }, icon('i-back'), 'All prizes'),
            el('h3', null, a.prize), el('p.event', null, `${a.event}, ${month(a.date)}`),
            a.project ? el('p', null, a.project) : null,
            a.team ? el('p.note', null, 'Team: Nilutpol and ', el('a', { href: 'https://thepriyankakashyap.github.io', target: '_blank', rel: 'noopener' }, 'Priyanka')) : a.lead ? el('p.note', null, 'Team lead') : null,
            a.img.length > 1 ? el('div.thumbs', null, a.img.map((m, j) => el('button', { type: 'button', 'aria-label': `Photo ${j + 1}`, 'aria-pressed': String(j === shot), onclick: () => show(i, j) }, el('img', { src: src(m), alt: '' })))) : null,
            a.url ? el('div.acts', null, out(a.url, 'About the project', 'a.btn.solid')) : null));
        view.hidden = false; lib.inert = true;
        if (first) view.querySelector('.back').focus({ preventScroll: true });
        else if (!view.contains(document.activeElement)) view.querySelector('.next').focus({ preventScroll: true });
      }
      function hide() {
        view.hidden = true; lib.inert = false;
        const b = grid.querySelector(`[data-i="${open}"]`); if (b) b.focus({ preventScroll: true });
        open = -1;
      }
      win.el.addEventListener('keydown', (e) => {
        if (view.hidden) return;
        const seq = list().map((x) => x.i), n = seq.indexOf(open);
        if (e.key === 'ArrowRight') { show(seq[(n + 1) % seq.length]); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { show(seq[(n - 1 + seq.length) % seq.length]); e.preventDefault(); }
        if (e.key === 'Escape') { hide(); e.stopPropagation(); }
      });
      draw();
      const route = (i) => { if (all[+i]) { year = null; draw(); show(+i); } };
      if (arg != null) route(arg);
      return { route, back: () => { const was = !view.hidden; if (was) hide(); return was; } };
    },
  });
})();
