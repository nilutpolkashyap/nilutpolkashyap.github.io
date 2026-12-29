/* Phone menu: opens and closes the main navigation. */
(() => {
  const button = document.querySelector('.menu');
  const header = document.querySelector('.top');

  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    button.setAttribute('aria-expanded', open);
    button.textContent = open ? 'Close' : 'Menu';
  };

  button.addEventListener('click', () => setOpen(!isOpen()));
  document.addEventListener('click', (e) => {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); button.focus(); }
  });
  // Coming back with the browser's back button should not show an open menu.
  addEventListener('pageshow', () => setOpen(false));
})();
