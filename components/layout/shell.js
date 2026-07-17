/* ============================================================
   AUREX — Dashboard shell
   Composes the Sidebar & Header components, popovers,
   search palette and cross-shell interactions.
   ============================================================ */
(function (global) {
  'use strict';

  const D = () => global.Dom;

  function allItems() { return global.AurexSidebar.allItems(); }

  /* ------------------------- shell render ------------------------- */
  function build(ctx) {
    const app = D().el('div', { class: 'app', id: 'app' });

    /* sidebar (component) */
    const sb = D().el('aside', { class: 'sidebar', id: 'sidebar' });
    sb.innerHTML = global.AurexSidebar.render(ctx);

    /* main column */
    const main = D().el('div', { class: 'main-col' });
    main.innerHTML =
      '<header class="topbar">' + global.AurexHeader.render(ctx) + '</header>' +
      '<div class="tape"><div class="tape-track" id="tape-track"></div></div>' +
      '<main class="content" id="content"></main>' +
      '<footer class="content" style="padding-top:0;margin-top:-8px">' + global.AurexHeader.footer() + '</footer>';

    app.appendChild(sb);
    app.appendChild(main);
    document.body.appendChild(app);

    wire(ctx, app);
    return { app, content: main.querySelector('#content') };
  }

  /* ------------------------- interactions ------------------------- */
  function wire(ctx, app) {
    const sidebar = app.querySelector('#sidebar');
    const isMobile = () => window.innerWidth <= 960;

    /* toggle */
    app.querySelector('#btn-toggle').addEventListener('click', () => {
      if (isMobile()) {
        sidebar.classList.toggle('open');
        let scrim = document.querySelector('.side-scrim');
        if (sidebar.classList.contains('open')) {
          if (!scrim) {
            scrim = D().el('div', { class: 'side-scrim' });
            scrim.addEventListener('click', () => { sidebar.classList.remove('open'); scrim.remove(); });
            document.body.appendChild(scrim);
          }
        } else if (scrim) scrim.remove();
      } else {
        app.classList.toggle('collapsed');
        global.StorageService.set('ui.collapsed', app.classList.contains('collapsed'));
      }
    });
    if (global.StorageService.get('ui.collapsed', false) && !isMobile()) app.classList.add('collapsed');

    sidebar.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]');
      if (go) location.hash = '#/' + go.dataset.go;
      if (e.target.closest('.nav-item') && isMobile()) {
        sidebar.classList.remove('open');
        const scrim = document.querySelector('.side-scrim');
        if (scrim) scrim.remove();
      }
    });

    /* bell + user menus */
    const bell = app.querySelector('#btn-bell');
    const chip = app.querySelector('#user-chip');
    bell.addEventListener('click', (e) => { e.stopPropagation(); toggleNotifPop(bell, ctx); });
    chip.addEventListener('click', (e) => { e.stopPropagation(); toggleUserPop(chip, ctx); });

    /* feed badge */
    function paintBadge() {
      const n = global.Realtime.Feed.unread;
      const ping = app.querySelector('#bell-ping');
      if (ping) ping.style.display = n > 0 ? 'block' : 'none';
    }
    document.addEventListener('aurex:feed', paintBadge);
    document.addEventListener('aurex:feedread', paintBadge);

    /* search palette */
    const openBox = app.querySelector('#search-open');
    openBox.addEventListener('click', openPalette);
    openBox.addEventListener('keydown', (e) => { if (e.key === 'Enter') openPalette(); });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
      if (e.key === 'Escape') closePops();
    });
    document.addEventListener('click', closePops);
  }

  function closePops() {
    document.querySelectorAll('.pop, .search-palette').forEach((p) => p.remove());
  }

  function positionPop(pop, anchor) {
    const r = anchor.getBoundingClientRect();
    pop.style.top = r.bottom + 10 + 'px';
    pop.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
  }

  /* ------- notifications popover ------- */
  function toggleNotifPop(anchor, ctx) {
    const existing = document.querySelector('.pop.notif');
    closePops();
    if (existing) return;
    const pop = D().el('div', { class: 'pop notif' });
    const feed = global.Realtime.Feed;
    pop.innerHTML =
      '<div class="pop-head"><b>Notifications</b><button class="btn btn-ghost btn-xs" id="mk-read">Mark all read</button></div>' +
      '<div class="pop-body" id="notif-body">' +
        (feed.items.length
          ? feed.items.slice(0, 16).map(notifHtml).join('')
          : '<div class="empty-state">' + D().icon('bell', 30) + '<div>No notifications yet</div></div>') +
      '</div>' +
      '<div class="pop-foot"><button data-go-page="notifications">View all activity</button></div>';
    document.body.appendChild(pop);
    positionPop(pop, anchor);
    pop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('#mk-read')) {
        global.Realtime.Feed.markAllRead();
        pop.querySelectorAll('.pop-item').forEach((n) => n.classList.remove('unread'));
      }
      const g = e.target.closest('[data-go-page]');
      if (g) { location.hash = '#/' + g.dataset.goPage; closePops(); }
    });
  }

  function notifHtml(i) {
    return '<div class="pop-item ' + (i.unread ? 'unread' : '') + '">' +
      '<div class="p-ic">' + D().icon(i.icon || 'info', 15) + '</div>' +
      '<div><div class="p-txt"><b>' + D().escapeHtml(i.title) + '</b>' + D().escapeHtml(i.message) + '</div>' +
      '<div class="p-time">' + global.Format.timeAgo(i.at) + '</div></div></div>';
  }

  /* ------- user popover ------- */
  function toggleUserPop(anchor, ctx) {
    const existing = document.querySelector('.pop.umenu');
    closePops();
    if (existing) return;
    const pop = D().el('div', { class: 'pop umenu' });
    pop.innerHTML =
      '<div class="u-head">' + D().initialsAvatar(ctx.user.name, 44) +
        '<div><div class="n">' + ctx.user.name + ' ' + D().icon('verified', 15) + '</div>' +
        '<div class="m">' + ctx.user.id + ' · ' + ctx.user.member + '</div></div></div>' +
      '<a href="#/profile">' + D().icon('user', 16) + ' Account Profile</a>' +
      '<a href="#/wallet">' + D().icon('wallet', 16) + ' Wallet & Balances</a>' +
      '<a href="#/security">' + D().icon('shield', 16) + ' Security Center</a>' +
      '<a href="#/api">' + D().icon('terminal', 16) + ' API Management</a>' +
      '<a href="#/settings">' + D().icon('cog', 16) + ' Settings</a>' +
      '<hr>' +
      '<button class="mi danger" id="btn-logout">' + D().icon('logout', 16) + ' Sign Out</button>';
    document.body.appendChild(pop);
    positionPop(pop, anchor);
    pop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('#btn-logout')) {
        closePops();
        global.SessionService.destroy();
        location.href = new URL('../login/index.html?out=1', location.href).href;
        return;
      }
      const a = e.target.closest('a');
      if (a) closePops();
    });
  }

  /* ------- search palette ------- */
  function openPalette() {
    if (document.querySelector('.search-palette')) return;
    const pal = D().el('div', { class: 'search-palette' });
    pal.innerHTML =
      '<div class="sp-box">' +
        '<div class="sp-input">' + D().icon('search', 17) +
          '<input id="sp-in" placeholder="Search pages, markets, features…" autocomplete="off">' +
          '<kbd style="font-family:var(--font-mono);font-size:10px;padding:3px 7px;border-radius:6px;background:rgba(148,163,184,.12);border:1px solid var(--line-strong);color:var(--text-3)">ESC</kbd>' +
        '</div>' +
        '<div class="sp-list" id="sp-list"></div>' +
      '</div>';
    document.body.appendChild(pal);
    const input = pal.querySelector('#sp-in');
    const list = pal.querySelector('#sp-list');
    input.focus();

    function results(q) {
      q = (q || '').trim().toLowerCase();
      const pages = allItems().filter((i) => !q || i.label.toLowerCase().includes(q) || i.id.includes(q)).slice(0, q ? 8 : 6);
      const coins = global.MarketData.coins.filter((c) => q && (c.sym.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))).slice(0, 6);
      let html = '';
      if (!q) html += '<div style="padding:8px 12px;color:var(--text-3);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">Quick Navigation</div>';
      html += pages.map((p) =>
        '<div class="sp-item" data-gopage="' + p.id + '">' + D().icon(p.icon, 16) +
        '<span><b>' + p.label + '</b></span><span class="sp-kind">' + p.group + '</span></div>'
      ).join('');
      if (coins.length) {
        html += '<div style="padding:8px 12px;color:var(--text-3);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-top:4px">Markets</div>';
        html += coins.map((c) =>
          '<div class="sp-item" data-gotrade="' + c.sym + '">' + global.Widgets.coinLogo(c.sym, 26) +
          '<span><b>' + c.sym + '/USDT</b> · ' + c.name + '</span><span class="sp-kind">' + global.Format.price(c.price) + '</span></div>'
        ).join('');
      }
      if (!html) html = '<div class="empty-state">' + D().icon('search', 28) + '<div>No results for “' + D().escapeHtml(q) + '”</div></div>';
      list.innerHTML = html;
    }
    results('');
    input.addEventListener('input', () => results(input.value));
    pal.addEventListener('click', (e) => {
      if (e.target === pal) { pal.remove(); return; }
      e.stopPropagation();
      const p = e.target.closest('[data-gopage]');
      const t = e.target.closest('[data-gotrade]');
      if (p) { location.hash = '#/' + p.dataset.gopage; pal.remove(); }
      if (t) {
        global.StorageService.set('trade.pair', t.dataset.gotrade);
        location.hash = '#/trading';
        pal.remove();
      }
    });
  }

  /* ------- tape delegation ------- */
  function buildTape() { global.AurexHeader.buildTape(); }
  function refreshTape() { global.AurexHeader.refreshTape(); }

  global.Shell = {
    build,
    get NAV() { return global.AurexSidebar.NAV; },
    allItems, buildTape, refreshTape, closePops
  };
})(window);
