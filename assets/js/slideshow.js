/*
 * Homepage photo slideshow.
 * The track is a native scroll-snap strip, so swiping and arrow keys work on
 * their own. This adds the buttons, the counter and the automatic advance.
 */
(() => {
  const show = document.getElementById('slideshow');
  if (!show) return;

  const INTERVAL = 6000;
  const track = show.querySelector('.slides');
  const count = track.children.length;
  const counter = show.querySelector('.slide-count');
  const playBtn = show.querySelector('.slide-play');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let playing = !reducedMotion, visible = false, hovering = false, timer = 0;

  const current = () => Math.round(track.scrollLeft / track.clientWidth);

  function go(index) {
    const next = (index + count) % count;
    // Jump rather than rewind through every photo when wrapping around.
    const smooth = !reducedMotion && Math.abs(next - current()) === 1;
    track.scrollTo({ left: next * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  }

  function schedule() {
    clearInterval(timer);
    if (playing && visible && !hovering) timer = setInterval(() => go(current() + 1), INTERVAL);
  }

  function setPlaying(value) {
    playing = value;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    schedule();
  }

  show.querySelector('.slide-prev').addEventListener('click', () => { setPlaying(false); go(current() - 1); });
  show.querySelector('.slide-next').addEventListener('click', () => { setPlaying(false); go(current() + 1); });
  playBtn.addEventListener('click', () => setPlaying(!playing));

  // Anyone moving through the photos themselves takes over from the timer.
  for (const type of ['touchstart', 'wheel', 'keydown']) {
    track.addEventListener(type, (e) => {
      if (type !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) setPlaying(false);
    }, { passive: true });
  }
  // Mouse only: a tap would otherwise count as a hover that never ends.
  show.addEventListener('pointerenter', (e) => { hovering = e.pointerType === 'mouse'; schedule(); });
  show.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  track.addEventListener('scroll', () => { counter.textContent = `${current() + 1} of ${count}`; }, { passive: true });

  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
  visibility.observe(show);

  show.querySelector('.slide-controls').hidden = false;
  setPlaying(playing);
})();
