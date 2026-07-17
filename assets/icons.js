/* ============================================================
   AUREX — Premium SVG icon set (stroke / 24px grid)
   ============================================================ */
(function (global) {
  'use strict';

  global.Icons = {
    dot: '<circle cx="12" cy="12" r="3"/>',

    /* navigation */
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 16l3.5-5 3 2.5L19 7"/>',
    exchange: '<path d="M17 3l4 4-4 4"/><path d="M21 7H8"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h13"/>',
    layers: '<path d="M12 2l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    rocket: '<path d="M5 15c-2 2-2.5 6-2.5 6s4-.5 6-2.5"/><path d="M9.5 14.5c-3 .9-5.5-.6-5-5.5C5.2 4.5 9 2.5 12.5 2c3.5-.5 8.5 4 8 7.5-.5 3.5-2.5 7.3-7 8-1.6.2-3.2-.4-4-3z"/><circle cx="14.5" cy="9.5" r="2"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4 3-7 8-7 0 4.5-3.5 7-8 7z"/><path d="M12 13c0-3-2.5-5.5-6.5-5.5C5.5 11 8 13 12 13z"/>',
    vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4.5"/><path d="M12 9.5v-1M12 15.5v-1M9.5 12h-1M15.5 12h-1"/>',
    pool: '<path d="M3 10c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0"/><path d="M3 15c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0"/><path d="M3 20c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0"/><path d="M8 3l4 2.5L16 3"/>',
    gem: '<path d="M6 3h12l3 6-9 12L3 9l3-6z"/><path d="M3 9h18"/><path d="M12 21L8 9l2.5-6"/><path d="M12 21l4-12-2.5-6"/>',
    cube: '<path d="M12 2l8 4.5v9L12 21l-8-5.5v-9L12 2z"/><path d="M12 11.5L20 6.5M12 11.5L4 6.5M12 11.5V21"/>',

    /* finance */
    wallet: '<path d="M20 7H5a2 2 0 01-2-2 2 2 0 012-2h13v4"/><path d="M3 5v13a2 2 0 002 2h15a1 1 0 001-1V8a1 1 0 00-1-1"/><circle cx="16.5" cy="14" r="1.2"/>',
    deposit: '<path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1"/>',
    withdraw: '<path d="M12 13V3"/><path d="M8 7l4-4 4 4"/><path d="M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1"/>',
    swap: '<path d="M4 7h13"/><path d="M14 3l3 4-3 4"/><path d="M20 17H7"/><path d="M10 21l-3-4 3-4"/>',
    history: '<path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8"/><path d="M3 3v5h5"/><path d="M12 8v4l3 2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    bank: '<path d="M3 9.5L12 4l9 5.5"/><path d="M4 9.5h16v2H4z"/><path d="M6 11.5v6M10 11.5v6M14 11.5v6M18 11.5v6"/><path d="M3 20h18"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6.5 15h4"/>',
    people: '<path d="M16 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M21 21v-2a4 4 0 00-3-3.87"/><path d="M15.5 4.13a3.5 3.5 0 010 6.75"/>',

    /* rewards */
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/><path d="M12 8c-1.5 0-4.5-.6-4.5-3A2 2 0 019.5 3C11 3 12 5 12 8z"/><path d="M12 8c1.5 0 4.5-.6 4.5-3A2 2 0 0014.5 3C13 3 12 5 12 8z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    link: '<path d="M9.5 14.5l5-5"/><path d="M11 6.5l1-1a4 4 0 015.7 5.7l-1.1 1.1"/><path d="M13 17.5l-1 1a4 4 0 01-5.7-5.7l1.1-1.1"/>',
    crown: '<path d="M3 8l4.5 3L12 5l4.5 6L21 8l-1.5 11h-15L3 8z"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v6a5 5 0 01-10 0V4z"/><path d="M7 5H4a1 1 0 00-1 1c0 2.5 1.6 4 4 4"/><path d="M17 5h3a1 1 0 011 1c0 2.5-1.6 4-4 4"/>',
    medal: '<circle cx="12" cy="14" r="5"/><path d="M8.5 9.5L6 2h4l2 5 2-5h4l-2.5 7.5"/>',
    flame: '<path d="M12 2c1 4-3.5 5.5-3.5 9.5a3.5 3.5 0 007 0c0-1.8-1-3-1-3s4 1.6 4 6a6.5 6.5 0 11-13 0C5.5 8 11 6.5 12 2z"/>',

    /* intelligence */
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13.7 13.7 0 014 9 13.7 13.7 0 01-4 9 13.7 13.7 0 01-4-9 13.7 13.7 0 014-9z"/>',
    pie: '<path d="M21.2 15.1A9 9 0 118.9 2.8"/><path d="M22 12A10 10 0 0012 2v10h10z"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>',
    terminal: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M7 9l3 3-3 3"/><path d="M12.5 15H17"/>',
    doc: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    gauge: '<path d="M12 15l3.5-5.5"/><path d="M5 19a9 9 0 1114 0"/>',
    boxes: '<path d="M7.5 2.7l4.5 2.6v5.2l-4.5 2.6L3 10.5V5.3l4.5-2.6z"/><path d="M16.5 2.7L21 5.3v5.2l-4.5 2.6L12 10.5V5.3l4.5-2.6z"/><path d="M12 12.4l4.5 2.6v5.2L12 22.8l-4.5-2.6V15l4.5-2.6z"/>',

    /* account */
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 017-7h2a7 7 0 017 7v1"/>',
    shield: '<path d="M12 2l8 3.5v5.6c0 5-3.4 8.6-8 10.4-4.6-1.8-8-5.4-8-10.4V5.5L12 2z"/><path d="M9 12l2.2 2.2L15.5 9.5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.3"/>',
    fingerprint: '<path d="M5.5 11a6.5 6.5 0 0113 0v2"/><path d="M8.5 11.5a3.5 3.5 0 017 0V15c0 2.8.4 4.6 1.2 6"/><path d="M4 8.5A9 9 0 0112 6c3 0 5.6 1.5 7.2 3.7"/><path d="M11.5 15.5c-.3 2.7-1.2 4.7-2.6 6"/><path d="M5.2 14.8c.5 2.8.6 4.4.2 6"/>',
    monitor: '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8 21h8M12 16.5V21"/>',
    bell: '<path d="M18 9a6 6 0 10-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 004 0"/>',
    cog: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.5v2.7M12 18.8v2.7M2.5 12h2.7M18.8 12h2.7M5 5l1.9 1.9M17.1 17.1L19 19M19 5l-1.9 1.9M6.9 17.1L5 19"/>',
    idcard: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5.5 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4"/><path d="M14 9.5h5M14 13h5M14 16.5h3"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',

    /* system */
    server: '<rect x="3" y="3" width="18" height="7" rx="1.8"/><rect x="3" y="14" width="18" height="7" rx="1.8"/><path d="M7 6.5h.01M7 17.5h.01"/>',
    headset: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="2.5" y="13" width="4.5" height="6.5" rx="2"/><rect x="17" y="13" width="4.5" height="6.5" rx="2"/><path d="M19.5 19.5a3 3 0 01-3 3H13"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.8 2.8 0 015.4 1c0 1.7-2.2 2.2-2.6 3.4"/><path d="M12 16.8h.01"/>',

    /* ui */
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>',
    chevdown: '<path d="M6 9l6 6 6-6"/>',
    chevright: '<path d="M9 6l6 6-6 6"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    alert: '<path d="M12 3l10 17H2L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M4 4l16 16"/><path d="M10.6 5.9A9.8 9.8 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17.3 17.3 0 01-3.2 3.9M6.2 6.9C3.8 8.6 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.9-.4 4.2-1"/><path d="M9.9 9.4a3 3 0 004.2 4.3"/>',
    refresh: '<path d="M21 12a9 9 0 10-2.9 6.6"/><path d="M21 4v5h-5"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
    download: '<path d="M12 4v10"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 5.9L12 16.4 6.7 19.3l1.2-5.9L3.4 9.3l6-.7L12 3z"/>',
    verified: '<path d="M12 2l2.4 1.8 3-.2 1 2.8 2.7 1.4-.6 2.9 1.7 2.5-2.1 2.1.2 3-2.9.9-1.6 2.6-2.8-1-2.8 1-1.6-2.6-2.9-.9.2-3-2.1-2.1 1.7-2.5-.6-3 2.7-1.3 1-2.8 3 .2L12 2z"/><path d="M8.7 12.2l2.3 2.3 4.3-4.6"/>',
    spark: '<path d="M12 2l1.8 5.6L19.5 9l-5.7 1.6L12 16.5l-1.8-5.9L4.5 9l5.7-1.4L12 2z"/><path d="M19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15z"/>',
    bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
    arrowrt: '<path d="M4 12h16"/><path d="M13 5l7 7-7 7"/>',
    expand: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
    filter: '<path d="M4 5h16l-6.5 8v5.5l-3 2v-7.5L4 5z"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    send: '<path d="M21 3L3.5 10.5l6.5 3 3 6.5L21 3z"/><path d="M10 13.5L21 3"/>',
    qr: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><path d="M13.5 13.5h3v3h-3zM17.5 17.5h3v3h-3z"/>',
    phone: '<path d="M21 16.5v2.5a2 2 0 01-2.2 2A19.5 19.5 0 013 5.2 2 2 0 015 3h2.5a2 2 0 012 1.7c.1.9.3 1.7.6 2.5a2 2 0 01-.5 2.1L8.5 10.4a14.5 14.5 0 005.1 5.1l1.1-1.1a2 2 0 012.1-.5c.8.3 1.6.5 2.5.6a2 2 0 011.8 2z"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    key: '<circle cx="8" cy="14" r="4.5"/><path d="M11.5 10.5L20 2"/><path d="M16 6l3 3M13 9l2.5 2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10.5h18"/>',
    building: '<rect x="4" y="3" width="16" height="18"/><path d="M8 7h2M8 11h2M8 15h2M14 7h2M14 11h2M14 15h2"/><path d="M10 21v-4h4v4"/>'
  };

  /* Brand logo (gradient gem hexagon) */
  global.BrandLogo = function (size, wordmark) {
    const s = size || 34;
    const gem =
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="axg1" x1="6" y1="4" x2="42" y2="44"><stop offset="0" stop-color="#f3d98b"/><stop offset=".5" stop-color="#d9b45a"/><stop offset="1" stop-color="#8a6a24"/></linearGradient>' +
      '<linearGradient id="axg2" x1="10" y1="8" x2="40" y2="40"><stop offset="0" stop-color="#16e0a1"/><stop offset="1" stop-color="#2f6bff"/></linearGradient>' +
      '</defs>' +
      '<path d="M24 3l18 10.5v21L24 45 6 34.5v-21L24 3z" fill="rgba(16,24,40,.72)" stroke="url(#axg1)" stroke-width="1.6"/>' +
      '<path d="M24 9.5l13 7.5v15L24 39.5l-13-7.5v-15l13-7.5z" fill="none" stroke="url(#axg2)" stroke-width="1.1" opacity=".85"/>' +
      '<path d="M24 13l8.5 22h-4.9l-1.7-4.9h-7.6L16.6 35h-4.9L24 13z" fill="url(#axg1)"/>' +
      '<path d="M19.6 26h8.8L24 16.7 19.6 26z" fill="#0b1120" opacity=".85"/>' +
      '</svg>';
    if (!wordmark) return gem;
    return '<span class="brand-mark">' + gem +
      '<span class="brand-word">AUREX<small>Digital Asset Exchange</small></span></span>';
  };
})(window);
