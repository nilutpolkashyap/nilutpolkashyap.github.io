/* Projects: a file browser over projects, open source, writing and talks. */
(() => {
  'use strict';
  const Desk = window.Desk, C = window.CONTENT;
  const { el, icon, out, picture, store } = Desk;

  const allFolders = [
    { id: 'projects', name: 'Projects', icon: 'i-code', view: 'grid', items: C.projects.map((p) => ({ ...p, key: p.slug, line: p.tags.join(', '), note: p.summary })) },
    { id: 'open-source', name: 'Open source', icon: 'i-merge', view: 'list', items: C.openSource.map((p, i) => ({ ...p, key: String(i), line: `${p.repo.split('/').pop().slice(0, 44)}, ${p.ref}`, note: `${p.ref} on ${p.repo}`, links: [{ label: p.ref === 'Fork' ? 'View fork' : 'View pull request', url: p.url }] })) },
    { id: 'writing', name: 'Writing', icon: 'i-pen', view: 'grid', items: C.writing.map((p, i) => ({ ...p, key: String(i), line: p.where, note: p.summary, links: [{ label: `Read on ${p.where}`, url: p.url }] })) },
    { id: 'publications', name: 'Publications', icon: 'i-pen', view: 'list', items: C.publications.map((p, i) => ({ ...p, key: String(i), line: p.venue, note: `${p.authors}. ${p.venue}.`, links: [{ label: 'Publisher page', url: p.url }, ...(p.pdf ? [{ label: 'Read PDF', url: p.pdf }] : [])] })) },
    { id: 'talks', name: 'Talks', icon: 'i-mic', view: 'grid', items: C.talks.map((p, i) => ({ ...p, key: String(i), line: p.date ? `${p.kind}, ${Desk.month(p.date, 1)}` : p.kind, note: p.date ? `${p.event}, ${Desk.month(p.date)}` : p.event, links: p.url ? [{ label: p.kind === 'Press' ? 'Read the article' : 'Event page', url: p.url }] : [] })) },
  ];

  const browser = {
    id: 'projects', title: 'Projects', icon: 'files', about: 'Projects, open source, writing and talks', words: 'files folder work portfolio github code',
    w: 1000, h: 620, minW: 330, minH: 340,
    mount(body, win, arg) {
      const folders = win.app.id === 'publications' ? allFolders.filter((f) => f.id === 'publications') : allFolders.filter((f) => f.id !== 'publications');
      let at = folders[0], sel = null;
      const views = store.get('views', {});
      const tabs = folders.map((f) => el('button', { type: 'button', onclick: () => go(f) }, icon(f.icon), el('span', null, f.name), el('small', null, String(f.items.length))));
      const head = el('h3'), count = el('span.count');
      const vGrid = el('button', { type: 'button', 'aria-label': 'Grid view', title: 'Grid view', onclick: () => setView('grid') }, icon('i-grid'));
      const vList = el('button', { type: 'button', 'aria-label': 'List view', title: 'List view', onclick: () => setView('list') }, icon('i-list'));
      const grid = el('div.tiles'), pane = el('aside.pane', { 'aria-live': 'polite' });
      const wrap = el('div.files', null,
        el('nav.side-nav', { 'aria-label': 'Folders' }, tabs),
        el('div.main', null, el('div.tool', null, head, count, el('span.seg', null, vGrid, vList)), grid),
        pane);
      body.append(wrap);

      const view = () => views[at.id] || at.view;
      function setView(v) { views[at.id] = v; store.set('views', views); draw(); }

      function go(f, key) {
        at = f;
        wrap.classList.remove('showing');
        sel = f.items.find((i) => i.key === key) || f.items[0];
        draw();
        grid.scrollTop = 0;
        if (key && f.items.some((i) => i.key === key)) { wrap.classList.add('showing'); const n = grid.querySelector('[aria-pressed=true]'); if (n) n.scrollIntoView({ block: 'nearest' }); }
      }

      function draw() {
        const v = view();
        tabs.forEach((t, i) => t.setAttribute('aria-current', String(folders[i] === at)));
        head.textContent = at.name;
        count.textContent = `${at.items.length} items`;
        vGrid.setAttribute('aria-pressed', String(v === 'grid')); vList.setAttribute('aria-pressed', String(v === 'list'));
        grid.className = `tiles ${v}`;
        win.title = at.name;
        grid.replaceChildren(...at.items.map((it) => el('button.tile', { type: 'button', data: { key: it.key }, 'aria-pressed': String(it === sel), onclick: () => choose(it, true) },
          it.image || it.art ? el('span.thumb', null, picture(it)) : el('span.thumb.blank', null, icon(at.icon)),
          el('span.cap', null, el('b', null, it.title), el('small', null, it.line)))));
        drawPane();
      }

      function choose(it, show) {
        sel = it;
        for (const n of grid.children) n.setAttribute('aria-pressed', String(n.dataset.key === it.key));
        drawPane();
        wrap.classList.toggle('showing', !!show);
        pane.scrollTop = 0;
      }

      function drawPane() {
        if (!sel) return;
        pane.replaceChildren(...[
          el('button.back', { type: 'button', onclick: () => wrap.classList.remove('showing') }, icon('i-back'), at.name),
          sel.image || sel.art ? el('div.shot', null, picture(sel, sel.title)) : null,
          el('h4', null, sel.title),
          el('p', null, sel.note),
          sel.tags ? el('ul.tags', null, sel.tags.map((t) => el('li', null, t))) : null,
          sel.links.length ? el('div.acts', null, sel.links.map((l, i) => out(l.url, l.label, i ? 'a.btn' : 'a.btn.solid'))) : null,
        ].filter(Boolean));
      }

      grid.addEventListener('keydown', (e) => {
        const all = [...grid.children], i = all.indexOf(document.activeElement);
        if (i < 0) return;
        const cols = view() === 'list' ? 1 : all.filter((n) => n.offsetTop === all[0].offsetTop).length;
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
        if (to == null || !all[to]) return;
        e.preventDefault(); all[to].focus(); choose(at.items[to], false);
      });

      const route = (path) => {
        const [f, key] = String(path).split('/');
        const folder = folders.find((x) => x.id === f);
        if (folder) go(folder, key);
        else { const p = folders[0].items.find((x) => x.key === f); go(folders[0], p && p.key); }
      };
      if (arg) route(arg); else go(at);
      const back = () => { const was = wrap.classList.contains('showing'); wrap.classList.remove('showing'); return was; };
      return { route, back };
    },
  };
  Desk.app(browser);
  Desk.app({ ...browser, id: 'publications', title: 'Publications', icon: 'publications', about: 'Research papers and publications', words: 'publications papers research' });
})();
