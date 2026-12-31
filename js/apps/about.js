/* About me: the first window a visitor sees. */
(() => {
  'use strict';
  const { el, icon, out } = window.Desk, C = window.CONTENT;

  const ribbons = '<svg viewBox="0 0 700 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path class="r1" d="M250 270C390 250 450 120 720 92V270z"/><path class="r2" d="M300 270C430 248 490 158 720 128" fill="none" stroke-width="22"/><path class="r3" d="M352 270C470 250 520 196 720 166V270z"/><path class="r4" d="M430 270C520 256 570 226 720 206V270z"/></svg>';

  window.Desk.app({
    id: 'about', title: 'About me', icon: 'about', about: 'Who I am and what I work with', words: 'bio skills education portrait',
    w: 700, h: 640, minW: 330, minH: 320,
    place(a) {
      if (a.w < a.h * 0.95) { const w = Math.min(660, a.w - 150); return { w, h: a.h * 0.66 - 76, x: a.w - w - 22, y: 22 }; }      // upright tablet: above the name
      const w = Math.min(720, a.w * 0.465), h = Math.min(690, a.h - 48);
      return { w, h, x: a.w - w - Math.max(20, a.w * 0.026), y: Math.max(16, (a.h - h) * 0.45) };
    },
    mount(body, win, arg) {
      const P = C.person, studies = C.experience.filter((e) => e.track === 'study');
      let clip;
      const say = P.pronunciation && el('button.say', { type: 'button', onclick: () => { clip = clip || new Audio(P.pronunciation); clip.currentTime = 0; clip.play().catch(() => {}); } }, icon('i-sound'), 'Hear my name');
      const art = el('div.hello-art'); art.innerHTML = ribbons;
      const linked = C.links[0];

      body.append(
        el('div.hello', null, art,
          el('div.hello-text', null,
            el('h3', null, P.headline), say,
            el('p', null, P.intro),
            el('div.acts', null,
              el('button.btn.solid', { type: 'button', onclick: () => window.Desk.open('projects') }, 'See my projects'),
              out(linked.url, linked.name))),
          el('img.face', { src: P.portrait, alt: `${P.name}, wearing earphones and a striped hooded jacket`, draggable: 'false' })),
        el('div.about-cols', null,
          el('div.prose', null, P.story.map((t) => el('p', null, t)),
            studies.length && el('div.schooling', null, el('h4', null, 'Education'), studies.map((study) =>
              el('div.education-entry', null,
                el('b', null, study.org),
                el('p', null, `${study.role} · ${study.from.slice(0, 4)}–${study.to ? study.to.slice(0, 4) : 'now'}`),
                study.points[0] && el('p', null, study.points[0])))),
            P.hobbies && P.hobbies.length && el('div.hobbies', null, el('h4', null, 'Hobbies and interests'), el('p', null, P.hobbies.join(' · ')))),
          el('div.specs', null, el('h4', { id: 'skills' }, 'What I work with'),
            el('dl', null, C.skills.map((s) => el('div', null, el('dt', null, s.label), el('dd', null, s.items.join(', '))))))));

      const route = (to) => { if (to === 'skills') body.querySelector('#skills').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
      if (arg) requestAnimationFrame(() => route(arg));
      return { route };
    },
  });
})();
