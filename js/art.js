/*
 * art.js: every drawing on the desktop except the field: app icons, line icons,
 * the robot, and the covers for projects that have no photo.
 *
 * The robot is drawn after the CAD model in Nilutpol's logo: ivory chassis with clipped
 * corners, two drive wheels at the back, a red camera box up front, and a navy lidar on a deck.
 */
(() => {
  'use strict';
  const Desk = window.Desk;

  /* ---------- The robot, seen from above and facing right. 1 unit = 1 px on the desktop. ---------- */
  const roverDefs = `
    <linearGradient id="rv-b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fbf6ea"/><stop offset="1" stop-color="#d3cab6"/></linearGradient>
    <linearGradient id="rv-d" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#ded6c4"/></linearGradient>
    <radialGradient id="rv-l" cx=".36" cy=".32" r=".85"><stop stop-color="#7178c4"/><stop offset=".5" stop-color="#434a98"/><stop offset="1" stop-color="#272b62"/></radialGradient>`;
  const wheel = (y) => `<rect x="-26" y="${y}" width="22" height="9.5" rx="3.2" fill="#25282b"/><rect x="-25" y="${y + 1}" width="20" height="2.2" rx="1.1" fill="#fff" opacity=".17"/>`;
  const roverBody = `
    ${wheel(-29)}${wheel(19.5)}
    <path d="M-31 -14.5 L-26 -20 H17.5 L30 -9.5 V9.5 L17.5 20 H-26 L-31 14.5Z" fill="url(#rv-b)" stroke="#6b6555" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M-28.6 -13.6 L-25 -17.6 H16.6 L27.6 -8.4 V8.4 L16.6 17.6 H-25 L-28.6 13.6Z" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".8"/>
    <rect x="4" y="5.5" width="11" height="9.5" rx=".8" fill="#b5281f"/><rect x="5" y="6.6" width="9" height="5.4" fill="#22262a"/><path d="M6.6 6.6v5.4M8.6 6.6v5.4M10.6 6.6v5.4M12.6 6.6v5.4" stroke="#5a6268" stroke-width=".7"/>
    <rect x="3.4" y="-15.6" width="16" height="12.4" rx="1" fill="#1c7fb0"/><path d="M5 -14.4h12.6M5 -4.5h12.6" stroke="#0f1b22" stroke-width="1.5" stroke-dasharray="1.1 .5"/><rect x="8.4" y="-11" width="5" height="3.4" rx=".5" fill="#10202a"/><rect x="16.4" y="-12" width="4.2" height="4" rx=".5" fill="#cfd4d6"/>
    <rect x="-1.5" y="-9.5" width="4.4" height="19" fill="#58b06a"/>
    <path d="M18.6 -5.4 a2.4 2.4 0 0 1 2.4 -2.4 h5.2 v15.6 h-5.2 a2.4 2.4 0 0 1 -2.4 -2.4z" fill="#cd4331"/><path d="M19.6 -5.2 a1.6 1.6 0 0 1 1.6 -1.6 h5" stroke="#fff" stroke-opacity=".4" stroke-width=".8" fill="none"/>
    <rect x="26" y="-5.6" width="1.8" height="11.2" rx=".5" fill="#3d9a57"/><rect x="27.4" y="-2.2" width="3.4" height="4.4" rx="1.1" fill="#15191b"/>
    <rect x="-24.2" y="-13" width="27" height="29" rx="3" fill="#20180c" opacity=".26"/>
    <rect x="-26" y="-14.8" width="27" height="29.6" rx="3" fill="url(#rv-d)" stroke="#756e5d" stroke-width=".8"/>
    <g fill="#a49c8a"><circle cx="-23.2" cy="-12" r="1.1"/><circle cx="-1.8" cy="-12" r="1.1"/><circle cx="-23.2" cy="12" r="1.1"/><circle cx="-1.8" cy="12" r="1.1"/></g>
    <circle cx="-10.9" cy="1.6" r="11.4" fill="#20180c" opacity=".28"/><circle cx="-12.5" cy="0" r="11.4" fill="#ece5d5"/><circle cx="-12.5" cy="0" r="10.2" fill="url(#rv-l)"/>`;
  Desk.roverSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -34 72 68" width="288" height="272"><defs>${roverDefs}</defs>${roverBody}</svg>`;

  /* ---------- App icons, 48 x 48, lit from the top left ---------- */
  const gear = (cx, cy, r1, r2, n) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, s = Math.PI / n;
      const pt = (r, t) => `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`;
      d += `${i ? 'L' : 'M'}${pt(r1, a - s * 0.98)}L${pt(r1, a - s * 0.52)}L${pt(r2, a - s * 0.34)}L${pt(r2, a + s * 0.34)}L${pt(r1, a + s * 0.52)}`;
    }
    return `${d}Z`;
  };
  const defs = `
    ${roverDefs}
    <linearGradient id="g-ivory" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fffdf6"/><stop offset="1" stop-color="#ddd5c3"/></linearGradient>
    <linearGradient id="g-wheat" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#ffdf8f"/><stop offset="1" stop-color="#e2a93f"/></linearGradient>
    <linearGradient id="g-wheat2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d3942c"/><stop offset="1" stop-color="#b87a1e"/></linearGradient>
    <linearGradient id="g-navy" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#5159a8"/><stop offset="1" stop-color="#272b62"/></linearGradient>
    <linearGradient id="g-sky" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#b9d1fb"/><stop offset="1" stop-color="#6f93dc"/></linearGradient>
    <linearGradient id="g-leaf" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#4bb184"/><stop offset="1" stop-color="#17694c"/></linearGradient>
    <linearGradient id="g-ink" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="#3b4a43"/><stop offset="1" stop-color="#141b18"/></linearGradient>
    <linearGradient id="g-steel" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#e9eef0"/><stop offset="1" stop-color="#8f9ba1"/></linearGradient>
    <clipPath id="c-orb"><circle cx="24" cy="24" r="20"/></clipPath>
    <radialGradient id="g-orb" cx=".34" cy=".26" r=".95"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#06170f" stop-opacity=".42"/></radialGradient>
    <clipPath id="c-map"><rect x="5" y="5" width="38" height="38" rx="9"/></clipPath>`;

  const apps = {
    'app-orb': `<g clip-path="url(#c-orb)"><rect width="48" height="48" fill="#2c8259"/><path d="M-2 20C12 20 22 10 34-2H-2z" fill="#f0c665"/><path d="M-2 26C16 25 27 13 40 0" stroke="#9dbaf2" stroke-width="5" fill="none"/><path d="M10 50C20 38 32 32 50 30v20z" fill="#95cb66"/><path d="M6 47C18 33 32 26.6 50 25" stroke="#7b4b4c" stroke-width="4" fill="none"/></g><circle cx="24" cy="24" r="20" fill="url(#g-orb)"/>`,
    'app-start': `<path d="M13 20v7M28 20v7" stroke="#b7ae99" stroke-width="2.6"/><rect x="5" y="25" width="38" height="11" rx="3" fill="url(#g-ivory)"/><rect x="9.5" y="17.6" width="22" height="3.4" rx="1.4" fill="#f3ecdd"/><rect x="13" y="7" width="15" height="10.8" rx="3" fill="url(#g-navy)"/><rect x="13" y="14" width="15" height="3.8" fill="#ece5d5"/><path d="M34 25v-5.2a2 2 0 0 1 2-2h4.6V25z" fill="#cd4331"/><circle cx="41" cy="21.4" r="1.7" fill="#15191b"/><circle cx="15.5" cy="37" r="7.6" fill="#25282b"/><circle cx="15.5" cy="37" r="3" fill="#aeb6ba"/><circle cx="37" cy="40.2" r="3.9" fill="#3a3f43"/>`,
    'app-about': `<path d="M18 2h12l-2.8 11h-6.4z" fill="#17694c"/><path d="M18 2h6v11h-3.2z" fill="#38a177"/><rect x="7" y="10" width="34" height="35" rx="5.5" fill="url(#g-ivory)"/><rect x="19" y="13" width="10" height="2.8" rx="1.4" fill="#a39a85"/><rect x="12.5" y="19" width="23" height="15.5" rx="3" fill="url(#g-sky)"/><circle cx="24" cy="25" r="3.7" fill="#272b62"/><path d="M16.8 34.5c0-4.3 3.3-6 7.2-6s7.2 1.7 7.2 6z" fill="#272b62"/><rect x="14" y="38" width="20" height="2.6" rx="1.3" fill="#a39a85"/>`,
    'app-files': `<path d="M4 13a4 4 0 0 1 4-4h10a4 4 0 0 1 2.9 1.2L23.6 13H40a4 4 0 0 1 4 4v18H4z" fill="url(#g-wheat2)"/><rect x="9.5" y="14.5" width="29" height="16" rx="2" fill="#fffdf6"/><path d="M13 18.4h14" stroke="#c9c1b0" stroke-width="1.6" stroke-linecap="round"/><path d="M4 22.5a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4V37a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="url(#g-wheat)"/><path d="M8 19.4h32a3.1 3.1 0 0 1 3.1 3.1" stroke="#fff" stroke-opacity=".65" stroke-width="1.2" fill="none"/><rect x="9" y="34" width="13" height="2.8" rx="1.4" fill="#a86f17" opacity=".55"/>`,
    'app-publications': `<rect x="7" y="5" width="28" height="36" rx="3" fill="url(#g-navy)" transform="rotate(-9 21 23)"/><rect x="11" y="4" width="29" height="38" rx="3" fill="url(#g-ivory)"/><path d="M16 11h18M16 15h12" stroke="#85948b" stroke-width="2" stroke-linecap="round"/><path d="M16 23h5l2-4 3 9 2-5h7" fill="none" stroke="#318866" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 33h14M16 37h9" stroke="#b6b1a2" stroke-width="2" stroke-linecap="round"/><circle cx="35" cy="34" r="9" fill="url(#g-wheat)" stroke="#fff8e4" stroke-width="1.5"/><path d="m35 28.5 1.5 3.4 3.7.3-2.8 2.4.9 3.6-3.3-1.9-3.3 1.9.9-3.6-2.8-2.4 3.7-.3z" fill="#fff9e9"/>`,
    'app-experience': `<rect x="4" y="6" width="40" height="36" rx="8.5" fill="url(#g-navy)"/><rect x="9.5" y="13" width="17" height="5.2" rx="2.6" fill="#f3c55b"/><rect x="18" y="21.4" width="20.5" height="5.2" rx="2.6" fill="#93cf6d"/><rect x="12" y="29.8" width="11.5" height="5.2" rx="2.6" fill="#a7c1f6"/><path d="M31 9.5v29" stroke="#ff705b" stroke-width="2.2" stroke-linecap="round"/><circle cx="31" cy="10.4" r="3" fill="#ff705b"/>`,
    'app-awards': `<path d="M14.6 27 9 44l7.6-2.6L21 47l5-15z" fill="#a93123"/><path d="M33.4 27 39 44l-7.6-2.6L27 47l-5-15z" fill="#dd4f3b"/><path d="${gear(24, 19, 14.6, 17.2, 14)}" fill="url(#g-wheat)" stroke="url(#g-wheat)" stroke-width="1.6" stroke-linejoin="round"/><circle cx="24" cy="19" r="11" fill="#fff8e4"/><path d="m24 11.2 2.4 5 5.5.7-4 3.8 1 5.4-4.9-2.6-4.9 2.6 1-5.4-4-3.8 5.5-.7z" fill="#d9992a"/>`,
    'app-terminal': `<rect x="3.5" y="7" width="41" height="34" rx="7" fill="url(#g-ink)"/><path d="M3.5 15.5V14a7 7 0 0 1 7-7h27a7 7 0 0 1 7 7v1.5z" fill="#5f7169"/><path d="m11 22.5 5.6 4.6L11 31.7" stroke="#b5df8c" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 32.6h11" stroke="#f1f5ee" stroke-width="3.2" stroke-linecap="round"/>`,
    'app-navigator': `<g clip-path="url(#c-map)"><rect x="5" y="5" width="38" height="38" fill="#2c7a56"/><path d="M0 17C12 16 19 8 31 3V-2H0z" fill="#ecc265"/><path d="M0 22.5C14 21 22 11 35 4" stroke="#9dbaf2" stroke-width="4.4" fill="none"/><path d="M14 48C22 39 32 34 48 32v16z" fill="#8fc561"/></g><path d="M16 33c6-1 7-8 12-9 4-.8 5-3 5.6-6" stroke="#fff" stroke-width="2.4" stroke-dasharray=".1 4.6" stroke-linecap="round" fill="none"/><path d="M33.6 20V8.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="m34.4 8.2 8 2.9-8 3.3z" fill="#e2503c"/><g transform="translate(14.4 33.4) rotate(-18) scale(.3)">${roverBody}</g>`,
    'app-contact': `<path d="M19 17h19a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6v6l-7.6-6H19a6 6 0 0 1-6-6V23a6 6 0 0 1 6-6z" fill="url(#g-leaf)"/><path d="M10 5h20a6 6 0 0 1 6 6v11a6 6 0 0 1-6 6H18l-8.4 7v-7.1A6 6 0 0 1 4 22V11a6 6 0 0 1 6-6z" fill="url(#g-sky)"/><path d="M10.6 12.6h18.8M10.6 19h12" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`,
    'app-settings': `<path d="${gear(24, 24, 15.4, 20.4, 9)}" fill="url(#g-steel)" stroke="url(#g-steel)" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="24" r="9" fill="#5d6a70"/><circle cx="24" cy="24" r="6.6" fill="#cd4331"/><path d="M20.4 21.6a4.4 4.4 0 0 1 3.8-2.2" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round" fill="none"/>`,
  };

  /* ---------- Line icons, 24 x 24 ---------- */
  const line = {
    'i-search': '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    'i-back': '<path d="m14.5 5-7 7 7 7"/>',
    'i-next': '<path d="m9.5 5 7 7-7 7"/>',
    'i-grid': '<rect x="4" y="4" width="6.6" height="6.6" rx="1.4"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.4"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.4"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.4"/>',
    'i-list': '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
    'i-sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
    'i-moon': '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
    'i-min': '<path d="M6 12.5h12"/>',
    'i-max': '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/>',
    'i-restore': '<path d="M9.5 6.5h6a2 2 0 0 1 2 2v6"/><rect x="6" y="9.2" width="8.8" height="8.8" rx="1.6"/>',
    'i-close': '<path d="m6.8 6.8 10.4 10.4M17.2 6.8 6.8 17.2"/>',
    'i-out': '<path d="M9 6.5h8.5V15M17 7 7 17"/>',
    'i-play': '<path d="M8 5.6v12.8L18.4 12z" fill="currentColor"/>',
    'i-sound': '<path d="M4.5 9.7v4.6h3.2l4.3 3.6V6.1L7.7 9.7z" fill="currentColor"/><path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/>',
    'i-dock': '<path d="M13 3.5 6.5 13H12l-1 7.5L17.5 11H12z"/>',
    'i-flag': '<path d="M6 21V4.2M6 5l11.5 3.6L6 12.4"/>',
    'i-stop': '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6" fill="currentColor"/>',
    'i-loop': '<path d="M5 12a7 7 0 0 1 12-4.9L19 9M19 4.6V9h-4.4M19 12a7 7 0 0 1-12 4.9L5 15M5 19.4V15h4.4"/>',
    'i-scan': '<circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 18.6a9.4 9.4 0 0 1 0-13.2M18.6 5.4a9.4 9.4 0 0 1 0 13.2"/>',
    'i-merge': '<circle cx="7" cy="5.6" r="2.2"/><circle cx="7" cy="18.4" r="2.2"/><circle cx="17" cy="13" r="2.2"/><path d="M7 7.8v8.4M7 8.4c0 3 3.2 4.6 7.8 4.6"/>',
    'i-code': '<path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5"/>',
    'i-pen': '<path d="m5 19 1-4.2L16 4.9a1.9 1.9 0 0 1 2.8 0l.4.4a1.9 1.9 0 0 1 0 2.8L9.2 18z"/>',
    'i-mic': '<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7V21"/>',
    'i-check': '<path d="m5.5 12.6 4.3 4.3 8.7-9.6"/>',
    'i-half-l': '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M5.5 6.5h5.8v11H5.5z" fill="currentColor" stroke="none"/>',
    'i-half-r': '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12.7 6.5h5.8v11h-5.8z" fill="currentColor" stroke="none"/>',
    'i-gear': `<path d="${gear(12, 12, 6.5, 8.9, 8)}"/><circle cx="12" cy="12" r="2.7"/>`,
    'i-person': '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.5-4 3.5-6 7.2-6s6.7 2 7.2 6"/>',
  };
  /* Brand marks from Simple Icons (CC0) */
  const brand = {
    'b-github': 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
    'b-linkedin': 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
    'b-youtube': 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    'b-discord': 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z',
  };

  const sym = (id, box, body, attrs = '') => `<symbol id="${id}" viewBox="0 0 ${box} ${box}" ${attrs}>${body}</symbol>`;
  const sprite = document.createElement('div');
  sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  sprite.setAttribute('aria-hidden', 'true');
  sprite.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>${defs}</defs>${
    Object.entries(apps).map(([k, v]) => sym(k, 48, v)).join('')}${
    Object.entries(line).map(([k, v]) => sym(k, 24, v, 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"')).join('')}${
    Object.entries(brand).map(([k, d]) => sym(k, 24, `<path d="${d}" fill="currentColor"/>`)).join('')}</svg>`;
  document.body.prepend(sprite);

  /* ---------- Covers for work without a photo, 480 x 360 ---------- */
  const cover = (body) => `<svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">${body}</svg>`;

  /* M5Stack Core2: a square touchscreen in a pale case, here running a joystick */
  const core2 = (x, y, s, rot, kx, ky) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <rect x="-84" y="-80" width="180" height="180" rx="24" fill="#0b1410" opacity=".26"/>
    <rect x="-92" y="-92" width="184" height="184" rx="24" fill="#e9edec"/><path d="M-68 -91h136a23 23 0 0 1 23 23" fill="none" stroke="#fff" stroke-width="2.4"/>
    <rect x="-78" y="-78" width="156" height="152" rx="11" fill="#12191c"/>
    <circle r="55" cy="-6" fill="#1d2a30"/><circle r="55" cy="-6" fill="none" stroke="#9dbaf2" stroke-width="2.6"/><circle r="31" cy="-6" fill="none" stroke="#9dbaf2" stroke-opacity=".45" stroke-width="1.8" stroke-dasharray="3 6"/>
    <path d="M0 -70v14M0 44v14M-64 -6h14M50 -6h14" stroke="#9dbaf2" stroke-opacity=".7" stroke-width="2.4"/>
    <path d="M0 -6 ${kx} ${ky - 6}" stroke="#ff705b" stroke-width="7" stroke-linecap="round" opacity=".6"/>
    <circle cx="${kx}" cy="${ky - 6}" r="19" fill="#ff705b"/><circle cx="${kx - 5}" cy="${ky - 12}" r="6" fill="#fff" opacity=".45"/>
    <g fill="#9aa6a3"><circle cx="-40" cy="83" r="3.4"/><circle cx="0" cy="83" r="3.4"/><circle cx="40" cy="83" r="3.4"/></g></g>`;

  const hand = (x, y, s, rot, flip) => {
    const f = [[[0, 0], [22, -16], [38, -32], [50, -46]], [[0, 0], [12, -44], [18, -70], [22, -92]], [[0, 0], [0, -48], [0, -78], [0, -102]], [[0, 0], [-12, -44], [-17, -70], [-20, -92]], [[0, 0], [-22, -36], [-31, -56], [-37, -73]]];
    const palm = 'M12 -44 0 -48 -12 -44 -22 -36';
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})" stroke-linecap="round" stroke-linejoin="round">
      <g fill="none" stroke="#a7d98a" stroke-width="7">${f.map((p) => `<path d="M${p.map((q) => q.join(' ')).join('L')}"/>`).join('')}<path d="${palm}"/></g>
      <g fill="#fff">${f.flatMap((p) => p.slice(1)).map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5.6"/>`).join('')}<circle r="7.6"/></g></g>`;
  };

  Desk.drawings = {
    joystick: cover(`<rect width="480" height="360" fill="#7f9fe0"/><path d="M-10 270C110 250 190 140 330 110S480 60 500 20V-10H-10z" fill="#96b3ec"/><path d="M-10 380V322c150-20 220-120 350-150s140-60 160-80v288z" fill="#6c8dd2"/>${core2(240, 182, 1.34, -9, 26, -24)}`),
    robotJoystick: cover(`<rect width="480" height="360" fill="#2f7a57"/><path d="M-10 96C90 90 160 30 270-10H-10z" fill="#ecc265"/><path d="M-10 122C100 114 180 44 300-10" stroke="#9dbaf2" stroke-width="20" fill="none"/><path d="M150 380C230 300 330 262 500 250v130z" fill="#8fc561"/><path d="M118 380C204 288 320 246 500 234" stroke="#d9c69c" stroke-width="15" fill="none"/>
      <path d="M226 214c40-6 56-34 82-52" stroke="#fff" stroke-width="7" stroke-dasharray=".1 17" stroke-linecap="round" fill="none"/>
      <g transform="translate(150 226) rotate(-14)"><g transform="translate(9 12)" opacity=".3"><path d="M-62 -29-52-40H35L60-19V19L35 40H-52L-62 29z M-52 -58h44v19h-44z M-52 39h44v19h-44z" fill="#08110c" transform="scale(1.02)"/></g><g transform="scale(2)">${roverBody}</g></g>
      ${core2(366, 116, .74, 10, -28, 14)}`),
    airGuitar: cover(`<rect width="480" height="360" fill="#4d2f3a"/><path d="M-10 230C120 220 240 90 500 70V-10H-10z" fill="#5c3946"/>
      <g transform="translate(210 214) rotate(-24)" fill="none" stroke="#f3c55b" stroke-width="5" stroke-dasharray="13 10" stroke-linecap="round" stroke-linejoin="round"><path d="M96 -26C70 -66 26 -52 6 -52-22 -52-34 -84-84 -84-150 -84-168 -34-168 0s18 84 84 84C-34 84-22 52 6 52 26 52 70 66 96 26z"/><circle cx="-6" r="29"/><path d="M96 -13H300M96 13H300M300 -20h54v40h-54z"/></g>
      <g transform="translate(210 214) rotate(-24)" stroke="#fff" stroke-opacity=".8" stroke-width="1.6"><path d="M-104 -8H340M-104 -3H340M-104 3H340M-104 8H340"/><path d="M-104 -17v34" stroke="#f3c55b" stroke-width="7" stroke-linecap="round" stroke-opacity="1"/></g>
      ${hand(214, 304, 1.02, 8, false)}${hand(424, 214, .92, -34, true)}`),
    turtlebot: cover(`<rect width="480" height="360" fill="#d9ddd8"/><g stroke="#bfc6c0" stroke-width="1.6">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 40} 0V360M0 ${i * 40}H480"/>`).join('')}</g>
      <g transform="translate(240 180)"><path d="M-152 0-76 -132H76L152 0 76 132H-76z" fill="#eef1ec" stroke="#3f8a63" stroke-width="15" stroke-linejoin="round"/>
      <path d="M-46 66 L-150 8 -82 -118 -60 -66 -48 -128 14 -124 -12 -26 60 -120 78 -106 34 -14 140 -12 146 8 92 62 30 44 70 122 -40 124z" fill="#6f93dc" opacity=".26"/>
      ${[-62, 0, 62].flatMap((y) => [-62, 0, 62].map((x) => `<circle cx="${x + 5}" cy="${y + 6}" r="13" fill="#0b1410" opacity=".22"/><circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="#8d9791" stroke-width="2"/>`)).join('')}
      <g transform="translate(-32 33)"><circle cx="3" cy="4" r="19" fill="#0b1410" opacity=".25"/><circle r="18" fill="#2b3034"/><path d="M-19 -9v18M19 -9v18" stroke="#111" stroke-width="7"/><circle r="8.5" fill="#6f7880"/><circle r="4" fill="#cd4331"/></g></g>`),
  };
})();
