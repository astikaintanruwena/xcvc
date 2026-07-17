/* ============================================================
   AUREX — Overview & Markets pages
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const MD = () => global.MarketData;

  function marketRows(list, actions) {
    return list.map((c) => ({
      click: 'trade:' + c.sym,
      cells: [
        '<span style="color:var(--text-3);font-weight:600">' + c.rank + '</span>',
        W().coinCell(c.sym),
        '<span class="mono" data-live-price="' + c.sym + '">' + F().price(c.price) + '</span>',
        '<span data-live-chg="' + c.sym + '" class="' + (c.chg >= 0 ? 'up' : 'down') + '" style="font-weight:700">' + F().pct(c.chg) + '</span>',
        '<span class="mono" style="color:var(--text-2)">' + F().compact(c.mcap, true) + '</span>',
        '<span class="mono" style="color:var(--text-2)">' + F().compact(c.vol, true) + '</span>',
        W().sparkCanvas(c.sym, 96, 30, c.chg),
        actions !== false ? '<button class="btn btn-ghost btn-xs" data-trade-go="' + c.sym + '">Trade</button>' : ''
      ]
    }));
  }

  function fearGreedGauge(value) {
    const label = value >= 75 ? 'Extreme Greed' : value >= 55 ? 'Greed' : value >= 45 ? 'Neutral' : value >= 25 ? 'Fear' : 'Extreme Fear';
    const color = value >= 55 ? 'var(--up)' : value >= 45 ? 'var(--gold)' : 'var(--down)';
    const angle = (value / 100) * 180;
    return {
      label, color,
      html:
        '<div style="position:relative;width:190px;height:104px;margin:6px auto 4px">' +
        '<svg viewBox="0 0 200 110" width="190" height="104">' +
        '<defs><linearGradient id="fgG" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#ff5f6d"/><stop offset=".5" stop-color="#e3c15c"/><stop offset="1" stop-color="#16e0a1"/>' +
        '</linearGradient></defs>' +
        '<path d="M14 104 A86 86 0 0 1 186 104" fill="none" stroke="rgba(148,163,184,.12)" stroke-width="13" stroke-linecap="round"/>' +
        '<path d="M14 104 A86 86 0 0 1 186 104" fill="none" stroke="url(#fgG)" stroke-width="13" stroke-linecap="round" stroke-dasharray="270.4" stroke-dashoffset="' + (270.4 * (1 - value / 100)).toFixed(1) + '"/>' +
        '<g transform="rotate(' + (angle - 90).toFixed(1) + ' 100 104)"><line x1="100" y1="104" x2="100" y2="38" stroke="#e9edf6" stroke-width="3.4" stroke-linecap="round"/><circle cx="100" cy="104" r="6" fill="#e9edf6"/></g>' +
        '</svg>' +
        '<div style="position:absolute;left:0;right:0;bottom:-2px;text-align:center">' +
        '<b style="font-family:var(--font-display);font-size:23px;color:' + color + '" data-count="' + value + '" data-format="num">' + value + '</b>' +
        '<div style="font-size:11px;color:' + color + ';font-weight:700">' + label + '</div></div></div>'
    };
  }

  function overview(root, ctx) {
    const t = global.DashData.totals(ctx.user.username);
    const pnl = global.DashData.dailyPnl(ctx.user.username, 30);
    const pnlToday = pnl[pnl.length - 1];
    const coins = MD().coins;
    const gainers = coins.slice().filter((c) => c.sym !== 'USDT').sort((a, b) => b.chg - a.chg).slice(0, 5);
    const losers = coins.slice().sort((a, b) => a.chg - b.chg).slice(0, 5);
    const vol = coins.slice().sort((a, b) => b.vol - a.vol).slice(0, 5);
    const fg = fearGreedGauge(71);

    const lineId = 'ov-line';
    const donutId = 'ov-donut';

    root.innerHTML =
      W().pageHead({
        icon: 'grid', title: 'Good to see you, ' + ctx.user.name.split(' ')[0] + ' ' + global.Dom.icon('verified', 18),
        sub: 'Institutional overview · ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · All systems nominal',
        actions:
          '<button class="btn btn-ghost btn-sm ripple" data-go="deposit">' + global.Dom.icon('deposit', 14) + ' Deposit</button>' +
          '<button class="btn btn-primary btn-sm ripple" data-go="trading">' + global.Dom.icon('exchange', 14) + ' Trade Now</button>'
      }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({
          label: 'Total Balance', icon: 'wallet', iconTone: 'gold', raw: t.grand,
          value: F().usd(t.grand, 2), format: 'usd2', count: true,
          delta: '<span class="badge up">+2.84%</span> portfolio value · 24h'
        }) +
        W().statCard({
          label: '24h Profit / Loss', icon: 'pulse', iconTone: '',
          raw: pnlToday, value: F().usd(pnlToday, 2), format: 'usd2', tone: pnlToday >= 0 ? 'up' : 'down',
          delta: '<span class="badge ' + (pnlToday >= 0 ? 'up' : 'down') + '">' + F().pct(pnlToday >= 0 ? 1.62 : -1.62) + '</span> vs yesterday'
        }) +
        W().statCard({
          label: 'Fiat Balance', icon: 'bank', iconTone: 'blue', raw: t.fiat.IDR,
          value: F().idr(t.fiat.IDR), format: 'idr',
          delta: 'USD ' + F().usd(t.fiat.USD, 2) + ' · multi-currency'
        }) +
        W().statCard({
          label: 'Open Positions', icon: 'layers', iconTone: 'violet', raw: ctx.user.role === 'admin' ? 14 : 6,
          value: String(ctx.user.role === 'admin' ? 14 : 6), format: 'num',
          delta: '<span class="badge blue">Futures</span><span class="badge gold">Margin</span> ' + (ctx.user.role === 'admin' ? '9' : '4') + ' limit orders active'
        }) +
      '</div>' +

      '<div class="grid-23 mt" data-reveal>' +
        W().panel({
          title: 'Portfolio Performance', icon: 'chart', sub: 'Estimated value · last 30 days', 
          actions: '<span class="chip active">1M</span><span class="chip">3M</span><span class="chip">1Y</span>',
          body: '<div class="chart-frame"><canvas id="' + lineId + '" style="height:252px"></canvas></div>'
        }) +
        W().panel({
          title: 'Allocation', icon: 'pie', sub: 'By asset class',
          body:
            '<div style="display:flex;justify-content:center;padding:2px 0 6px"><canvas id="' + donutId + '" style="width:168px;height:168px"></canvas></div>' +
            W().legend([
              { label: 'Bitcoin', color: '#f7931a', value: 36 },
              { label: 'Ethereum', color: '#627eea', value: 24 },
              { label: 'Stablecoins', color: '#26a17b', value: 21 },
              { label: 'Altcoins', color: '#38bdf8', value: 11 },
              { label: 'Fiat (USD/IDR)', color: '#e3c15c', value: 8 }
            ])
        }) +
      '</div>' +

      '<div class="grid-3 mt" data-reveal>' +
        W().panel({
          title: 'Top Gainers', icon: 'flame', sub: '24h performance',
          body: topList(gainers, 'up')
        }) +
        W().panel({
          title: 'Top Losers', icon: 'minus', sub: '24h performance',
          body: topList(losers, 'down')
        }) +
        W().panel({
          title: 'Trending · Fear & Greed', icon: 'star', sub: 'Most traded by volume',
          body: fg.html + '<div class="divider"></div>' + topList(vol, 'vol')
        }) +
      '</div>' +

      '<div class="mt" data-reveal>' +
        W().panel({
          title: 'Market Watchlist', icon: 'chart', sub: 'Live prices · updated in realtime',
          actions: '<button class="btn btn-ghost btn-xs ripple" data-go="markets">All Markets ' + global.Dom.icon('arrowrt', 12) + '</button>',
          body: W().table(
            [
              { label: '#' }, { label: 'Asset' }, { label: 'Price', cls: 'num' },
              { label: '24h', cls: 'num' }, { label: 'Market Cap', cls: 'num' },
              { label: 'Volume', cls: 'num' }, { label: '7D Trend', cls: 'num' }, { label: '', cls: 'num' }
            ],
            marketRows(coins.slice(0, 9))
          )
        }) +
      '</div>' +

      '<div class="grid-2 mt" data-reveal>' +
        W().panel({
          title: 'Earnings Today', icon: 'gift', iconTone: 'gold',
          body:
            '<div style="display:flex;gap:14px;flex-wrap:wrap">' +
              miniMetric('Staking APY payout', F().usd(global.DashData.adminScale(ctx.user.username) * 18420 + 62.4, 2), 'up') +
              miniMetric('Referral commission', F().usd(global.DashData.adminScale(ctx.user.username) * 2960 + 14.2, 2), 'up') +
              miniMetric('Fee cashback', F().usd(global.DashData.adminScale(ctx.user.username) * 810 + 4.8, 2), 'up') +
              miniMetric('Launchpad bonus', F().usd(global.DashData.adminScale(ctx.user.username) * 5200 + 0, 2), 'up') +
            '</div>'
        }) +
        W().panel({
          title: 'Quick Actions', icon: 'bolt',
          body:
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">' +
              quick('deposit', 'Deposit', 'Fund your account', '#16e0a1') +
              quick('withdraw', 'Withdraw', 'Bank & crypto', '#38bdf8') +
              quick('p2p', 'P2P Desk', '41 payment rails', '#e3c15c') +
              quick('earn', 'Earn', 'Up to 22% APY', '#8b7bff') +
            '</div>'
        }) +
      '</div>';

    bindCommon(root);
    const lineData = [];
    let acc = 60;
    const rnd = MD().rng(99);
    for (let i = 0; i < 30; i++) { acc += (rnd() - 0.42) * 3.2; lineData.push(t.grand / 1e6 * (0.72 + acc / 160)); }
    const line = document.getElementById(lineId);
    if (line) global.Charts.LineChart(line, lineData, { color: '#16e0a1', axis: true });
    const donut = document.getElementById(donutId);
    if (donut) global.Charts.DonutChart(donut, [
      { label: 'BTC', value: 36, color: '#f7931a' },
      { label: 'ETH', value: 24, color: '#627eea' },
      { label: 'Stable', value: 21, color: '#26a17b' },
      { label: 'Alt', value: 11, color: '#38bdf8' },
      { label: 'Fiat', value: 8, color: '#e3c15c' }
    ], 'Total', F().compact(t.grand, true));

    ctx.onCleanup(() => {});
  }

  function miniMetric(label, value, tone) {
    return '<div style="flex:1;min-width:150px;padding:13px 15px;border:1px solid var(--line);border-radius:13px;background:rgba(13,19,34,.45)">' +
      '<div style="color:var(--text-3);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em">' + label + '</div>' +
      '<div style="font-family:var(--font-display);font-weight:800;font-size:17px;margin-top:5px" class="' + tone + '">+' + value + '</div></div>';
  }

  function quick(page, title, sub, color) {
    return '<div class="method-card" data-go="' + page + '">' +
      '<div class="m-logo" style="background:linear-gradient(160deg,' + color + ',' + global.Widgets.shade(color, -40) + ')">▶</div>' +
      '<div class="m-name">' + title + '</div><div class="m-sub">' + sub + '</div></div>';
  }

  function topList(list, kind) {
    return list.map((c) =>
      '<div class="watch-row" data-trade-go="' + c.sym + '">' +
        '<div class="w-sym">' + W().coinLogo(c.sym, 26) + '<div><b>' + c.sym + '</b> <small>' + c.name + '</small></div></div>' +
        '<div class="w-p"><div data-live-price="' + c.sym + '">' + F().price(c.price) + '</div>' +
        '<div class="c ' + (c.chg >= 0 ? 'up' : 'down') + '" data-live-chg="' + c.sym + '">' + F().pct(c.chg) + '</div></div>' +
      '</div>'
    ).join('');
  }

  /* ------------------------------ Markets ------------------------------ */
  function markets(root, ctx) {
    const coins = MD().coins;
    const coinsNoSt = coins.filter((c) => c.sym !== 'USDT');
    const heatCoins = coins.slice().sort((a, b) => b.mcap - a.mcap).slice(0, 24);

    root.innerHTML =
      W().pageHead({
        icon: 'chart', title: 'Global Markets', crumb: 'Markets',
        sub: coins.length + ' listed assets · Aggregated depth across 14 liquidity venues',
        actions: '<span class="chip active" data-tab="top">Overview</span><span class="chip" data-tab="gainers">Gainers</span><span class="chip" data-tab="losers">Losers</span><span class="chip" data-tab="volume">Volume</span><span class="chip" data-tab="new">New Listings</span>'
      }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Global Market Cap', icon: 'globe', raw: 4.92e12, value: F().compact(4.92e12, true), format: 'compact$', delta: '<span class="badge up">+1.94%</span> 24h change · 180+ regions' }) +
        W().statCard({ label: '24h Volume', icon: 'pulse', iconTone: 'blue', raw: 312.6e9, value: F().compact(312.6e9, true), format: 'compact$', delta: '<span class="badge up">+8.12%</span> across all AUREX venues' }) +
        W().statCard({ label: 'BTC Dominance', icon: 'crown', iconTone: 'gold', raw: 61.4, value: '61.4%', format: 'dec1', delta: 'ETH 14.2% · SOL 3.9% · Others 20.5%' }) +
        W().statCard({ label: 'Fear & Greed', icon: 'flame', raw: 71, value: '71 · Greed', format: 'num', delta: '<span class="badge up">+4 pts</span> vs yesterday · 7d avg 66' }) +
      '</div>' +

      '<div class="mt" data-reveal>' +
        W().panel({
          title: 'Market Heatmap', icon: 'flame', sub: '24h performance · size by market cap',
          body: '<div class="heatmap">' + heatCoins.map((c) => {
            const intensity = Math.min(1, Math.abs(c.chg) / 6);
            const bg = c.chg >= 0
              ? 'rgba(22,224,161,' + (0.08 + intensity * 0.5) + ')'
              : 'rgba(255,95,109,' + (0.08 + intensity * 0.5) + ')';
            return '<div class="hm-cell" style="background:' + bg + '" data-trade-go="' + c.sym + '"><b>' + c.sym + '</b><span class="' + (c.chg >= 0 ? 'up' : 'down') + '">' + F().pct(c.chg) + '</span></div>';
          }).join('') + '</div>'
        }) +
      '</div>' +

      '<div class="mt" data-reveal>' +
        W().panel({
          title: 'All Listed Assets', icon: 'list', sub: 'Live mid prices · AUREX aggregate',
          body: W().table(
            [
              { label: '#' }, { label: 'Asset' }, { label: 'Price', cls: 'num' },
              { label: '24h', cls: 'num' }, { label: '24h High', cls: 'num' }, { label: '24h Low', cls: 'num' },
              { label: 'Market Cap', cls: 'num' }, { label: '7D Trend', cls: 'num' }, { label: '', cls: 'num' }
            ],
            coins.map((c) => ({
              click: 'trade:' + c.sym,
              cells: [
                '<span style="color:var(--text-3);font-weight:600">' + c.rank + '</span>',
                W().coinCell(c.sym),
                '<span class="mono" data-live-price="' + c.sym + '">' + F().price(c.price) + '</span>',
                '<span data-live-chg="' + c.sym + '" class="' + (c.chg >= 0 ? 'up' : 'down') + '" style="font-weight:700">' + F().pct(c.chg) + '</span>',
                '<span class="mono" style="color:var(--text-2)">' + F().price(c.high) + '</span>',
                '<span class="mono" style="color:var(--text-2)">' + F().price(c.low) + '</span>',
                '<span class="mono" style="color:var(--text-2)">' + F().compact(c.mcap, true) + '</span>',
                W().sparkCanvas(c.sym, 96, 30, c.chg),
                '<button class="btn btn-ghost btn-xs" data-trade-go="' + c.sym + '">Trade</button>'
              ]
            }))
          )
        }) +
      '</div>';

    bindCommon(root);

    /* tab filters — purely presentational reorder for feel */
    root.querySelectorAll('[data-tab]').forEach((chip) => {
      chip.addEventListener('click', () => {
        root.querySelectorAll('[data-tab]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        global.Toast.info('Market view updated', 'Screener');
      });
    });
  }

  /* rows with [data-trade-go] navigate to trading with pair */
  function bindCommon(root) {
    root.addEventListener('click', (e) => {
      const g = e.target.closest('[data-trade-go]');
      if (g) {
        e.stopPropagation();
        global.StorageService.set('trade.pair', g.dataset.tradeGo);
        location.hash = '#/trading';
        return;
      }
      const go = e.target.closest('[data-go]');
      if (go) location.hash = '#/' + go.dataset.go;
    });
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, { overview, markets, bindCommon });
})(window);
