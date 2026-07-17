/* ============================================================
   AUREX — Header component
   Top bar renderer + live ticker tape for the workspace shell.
   ============================================================ */
(function (global) {
  'use strict';

  const D = () => global.Dom;

  /** topbar inner HTML */
  function render(ctx) {
    return (
      '<button class="icon-btn ripple" id="btn-toggle" aria-label="Toggle sidebar">' + D().icon('menu', 18) + '</button>' +
      '<div class="searchbox" id="search-open" role="button" tabindex="0">' +
        D().icon('search', 16) + '<input placeholder="Search markets, pages, actions…" readonly>' +
        '<kbd>Ctrl K</kbd>' +
      '</div>' +
      '<div class="topbar-right">' +
        '<div class="net-pill"><span class="status-dot"></span> All Systems Operational</div>' +
        '<button class="icon-btn ripple" id="btn-bell" aria-label="Notifications">' + D().icon('bell', 17) +
          '<span class="ping" id="bell-ping" style="display:none"></span></button>' +
        '<div class="user-chip ripple" id="user-chip" role="button" tabindex="0">' +
          D().initialsAvatar(ctx.user.name, 32) +
          '<div class="u-meta"><div class="u-name">' + ctx.user.name.split(' ')[0] + ' ' +
            D().icon(ctx.user.role === 'admin' ? 'crown' : 'verified', 13) + '</div>' +
          '<div class="u-tier">' + ctx.user.tier + '</div></div>' +
          D().icon('chevdown', 15) +
        '</div>' +
      '</div>'
    );
  }

  function footer() {
    return '<div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;color:var(--text-3);font-size:11.5px;padding:16px 4px 0;border-top:1px solid var(--line)">' +
      '<span>© 2017–2026 AUREX Global Ltd. · Licensed digital asset exchange · ISO 27001 · SOC 2 Type II</span>' +
      '<span>Latency 4ms · ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</span>' +
      '</div>';
  }

  /* ------------------- ticker tape ------------------- */
  function buildTape() {
    const track = document.getElementById('tape-track');
    if (!track) return;
    const F = global.Format;
    const coins = global.MarketData.coins.slice(0, 24);
    const items = coins.map((c) =>
      '<span class="tape-item" data-tape="' + c.sym + '"><b>' + c.sym + '</b>' +
      '<span class="p">' + F.price(c.price) + '</span>' +
      '<span class="c ' + (c.chg >= 0 ? 'up' : 'down') + '">' + F.pct(c.chg) + '</span></span>'
    ).join('');
    track.innerHTML = items + items; /* duplicated for a seamless CSS loop */
  }

  function refreshTape() {
    const F = global.Format;
    const coins = global.MarketData.coins;
    document.querySelectorAll('[data-tape]').forEach((n) => {
      const c = coins.find((x) => x.sym === n.dataset.tape);
      if (!c) return;
      const p = n.querySelector('.p');
      if (p) p.textContent = F.price(c.price);
      const cc = n.querySelector('.c');
      if (cc) {
        cc.textContent = F.pct(c.chg);
        cc.className = 'c ' + (c.chg >= 0 ? 'up' : 'down');
      }
    });
  }

  global.AurexHeader = { render, footer, buildTape, refreshTape };
})(window);
