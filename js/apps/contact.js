/* Contact: where to find me. */
(() => {
  'use strict';
  const { el, icon, out, app } = window.Desk, C = window.CONTENT;

  app({
    id: 'contact', title: 'Contact', icon: 'contact', about: 'LinkedIn, GitHub, YouTube and Discord', words: 'hire email message social linkedin github',
    w: 460, h: 644, minW: 320, minH: 320,
    mount(body) {
      const main = C.links.filter((l) => l.main), more = C.links.filter((l) => !l.main);
      body.append(el('div.contact', null,
        el('h3', null, 'Say hello'),
        el('p', null, 'LinkedIn is the best place to reach me about work. Code lives on GitHub, and robot videos on YouTube.'),
        el('ul.people', null, main.map((l) => el('li', null, el('a', { href: l.url, target: '_blank', rel: 'noopener' }, icon(`b-${l.icon}`), el('span', null, el('b', null, l.name), el('small', null, l.handle)), icon('i-out'), el('span.vh', null, ' (opens in a new tab)'))))),
        el('h4', null, 'Also on'),
        el('div.acts', null, more.map((l) => out(l.url, l.name)))));
    },
  });
})();
