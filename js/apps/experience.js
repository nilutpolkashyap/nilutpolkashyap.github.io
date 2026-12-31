/* Experience: a time axis on the left that doubles as navigation, the full story on the right. */
(() => {
  'use strict';
  const Desk = window.Desk, C = window.CONTENT;
  const { el, out, month, span, monthsBetween, calm } = Desk;
  const groups = [['work', 'Work'], ['study', 'Education'], ['volunteer', 'Volunteering']];

  Desk.app({
    id: 'experience', title: 'Experience', icon: 'experience', about: 'Jobs, education and volunteering', words: 'resume cv work history timeline',
    w: 980, h: 676, minW: 330, minH: 340,
    mount(body, win, arg) {
      const all = C.experience;
      const from = `${Math.min(...all.map((e) => +e.from.slice(0, 4)))}-01`;
      const ends = all.map((e) => monthsBetween(from, e.to));
      const total = Math.max(...ends) + 2;
      const pct = (m) => `${(100 * m) / total}%`;
      const years = Array.from({ length: Math.ceil(total / 12) }, (_, i) => +from.slice(0, 4) + i);

      const lanes = [], roles = [];
      const left = el('nav.lanes', { 'aria-label': 'Timeline' }), right = el('div.roles', { tabindex: '0', 'aria-label': 'Experience in detail' });
      left.append(el('div.years', { 'aria-hidden': 'true' }, years.map((y, i) => el('span', { style: { left: pct(i * 12) } }, i % 2 ? '' : String(y)))));

      for (const [key, name] of groups) {
        const list = all.map((e, i) => ({ e, i })).filter((x) => x.e.track === key);
        if (!list.length) continue;
        left.append(el('h3', null, name));
        right.append(el('h3', null, name));
        for (const { e, i } of list) {
          const lane = el(`button.lane.${key}`, { type: 'button', onclick: () => show(i) },
            el('b', null, e.org), el('small', null, span(e.from, e.to)),
            el('span.track', null, el('i', { style: { left: pct(monthsBetween(from, e.from)), width: pct(Math.max(2, monthsBetween(e.from, e.to))) } })));
          const role = el(`article.role.${key}`, null,
            el('h4', null, e.role),
            el('p.org', null, el('b', null, e.org), e.place ? `, ${e.place}` : ''),
            el('p.when', null, `${month(e.from)} to ${month(e.to)}`),
            e.points.length ? el('ul', null, e.points.map((p) => el('li', null, p))) : null,
            e.skills.length ? el('ul.tags', null, e.skills.map((s) => el('li', null, s))) : null,
            e.link ? el('div.acts', null, out(e.link.url, e.link.label)) : null);
          lanes[i] = lane; roles[i] = role;
          left.append(lane); right.append(role);
        }
      }
      body.append(el('div.exp', null, left, right));

      let hold = 0;
      const mark = (i) => lanes.forEach((n, j) => n.setAttribute('aria-current', String(i === j)));
      const scroller = () => (right.scrollHeight > right.clientHeight + 4 ? right : body);
      function show(i) {
        if (!roles[i]) return;
        hold = performance.now() + 700;
        mark(i);
        // Layout offsets, not screen positions: the window may still be growing into place
        const s = scroller(), top = roles[i].offsetTop - (s === right ? right.offsetTop : 0) - 18;
        s.scrollTo({ top, behavior: calm.matches ? 'auto' : 'smooth' });
      }
      const spy = () => {
        if (performance.now() < hold) return;
        const s = scroller(), y = s.getBoundingClientRect().top + 90;
        let best = 0, bd = Infinity;
        roles.forEach((r, i) => { const b = r.getBoundingClientRect(), d = b.top <= y && b.bottom > y ? 0 : Math.min(Math.abs(b.top - y), Math.abs(b.bottom - y)); if (d < bd) { bd = d; best = i; } });
        if (s.scrollTop + s.clientHeight >= s.scrollHeight - 3 && s.scrollTop > 4) { const seen = [...right.querySelectorAll('.role')]; best = roles.indexOf(seen[seen.length - 1]); }
        mark(best);
      };
      right.addEventListener('scroll', spy, { passive: true });
      mark(0);
      if (arg != null) requestAnimationFrame(() => show(+arg));
      return { route: (i) => show(+i) };
    },
  });
})();
