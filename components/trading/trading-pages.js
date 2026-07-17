/* ============================================================
   AUREX — Professional trading workspace
   Trading / Spot / Futures / Margin / OTC / P2P
   Live candles, depth, order book, market trades, buy/sell.
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const D = () => global.Dom;
  const MD = () => global.MarketData;

  /* ---------------- order book + trades generators ---------------- */
  function buildBook(mid) {
    const asks = [], bids = [];
    const rnd = Math.random;
    let aCum = 0, bCum = 0;
    for (let i = 12; i >= 1; i--) {
      const ap = mid * (1 + i * (0.0003 + rnd() * 0.00045));
      const aq = (rnd() * 2.4 + 0.05) * (mid > 1000 ? 0.24 : mid > 10 ? 4 : 900);
      aCum += aq;
      asks.push({ p: ap, q: aq, cum: aCum });
    }
    for (let i = 1; i <= 12; i++) {
      const bp = mid * (1 - i * (0.0003 + rnd() * 0.00045));
      const bq = (rnd() * 2.4 + 0.05) * (mid > 1000 ? 0.24 : mid > 10 ? 4 : 900);
      bCum += bq;
      bids.push({ p: bp, q: bq, cum: bCum });
    }
    return { asks, bids };
  }

  function bookHtml(mid, side) {
    const { asks, bids } = buildBook(mid);
    const maxCum = Math.max(asks[0].cum, bids[bids.length - 1].cum);
    function row(r, s) {
      const w = Math.min(100, (r.cum / maxCum) * 100);
      return '<div class="ob-row ' + s + '"><i class="depth-bar" style="width:' + w + '%"></i>' +
        '<span class="op">' + fmtQty(r.p, 2) + '</span>' +
        '<span style="text-align:right;color:var(--text-2)">' + fmtQty(r.q, 4) + '</span>' +
        '<span style="text-align:right;color:var(--text-3)">' + fmtQty(r.cum, 4) + '</span></div>';
    }
    const spread = asks[asks.length - 1].p - bids[0].p;
    return asks.slice().reverse().map((r) => row(r, 'ask')).join('') +
      '<div class="ob-mid"><span style="color:var(--text)">' + F().price(mid) + '</span>' +
      '<span style="font-size:10.5px;color:var(--text-3)">Spread ' + fmtQty(spread, 3) + ' (' + ((spread / mid) * 100).toFixed(3) + '%)</span></div>' +
      bids.map((r) => row(r, 'bid')).join('');
  }

  function fmtQty(v, d) {
    if (v >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: d });
    return v.toFixed(d);
  }

  function tradeflowHtml(mid) {
    let html = '';
    const now = Date.now();
    for (let i = 0; i < 14; i++) {
      const buy = Math.random() > 0.47;
      const p = mid * (1 + (Math.random() - 0.5) * 0.0032);
      const q = (Math.random() * 1.4 + 0.002) * (mid > 1000 ? 0.4 : mid > 10 ? 6 : 1400);
      html += '<div class="ob-row"><span class="' + (buy ? 'up' : 'down') + '">' + fmtQty(p, 2) + '</span>' +
        '<span style="text-align:right;color:var(--text-2)">' + fmtQty(q, 4) + '</span>' +
        '<span style="text-align:right;color:var(--text-3)">' + F().time(now - i * 9000) + '</span></div>';
    }
    return html;
  }

  /* ---------------- symbol switcher ---------------- */
  let activePair = null;

  function workspace(root, ctx, mode) {
    const modeCfg = {
      trading: { title: 'Pro Trading', quote: 'USDT', leverage: false, sub: 'Full institutional workspace · aggregated liquidity' },
      spot: { title: 'Spot Trading', quote: 'USDT', leverage: false, sub: 'Direct asset exchange · instant settlement' },
      futures: { title: 'USDTⓂ Futures', quote: 'USDT', leverage: true, sub: 'Perpetual contracts · up to 125x leverage' },
      margin: { title: 'Margin Trading', quote: 'USDT', leverage: true, sub: 'Cross & isolated margin · up to 10x' }
    }[mode] || {};

    const saved = global.StorageService.get('trade.pair', 'BTC');
    const coin = MD().coinBySym(saved) || MD().coinBySym('BTC');
    activePair = coin.sym;

    const watchCoins = MD().coins.filter((c) => !['USDT', 'USDC'].includes(c.sym)).slice(0, 16);

    root.innerHTML =
      W().pageHead({
        icon: 'exchange', title: modeCfg.title, crumb: 'Trading',
        sub: modeCfg.sub,
        actions:
          (modeCfg.leverage ? '<span class="badge gold" style="padding:7px 13px;font-size:12px">Leverage ' + (mode === 'futures' ? '25x' : '5x') + '</span>' : '') +
          '<button class="btn btn-ghost btn-sm ripple" id="ws-full">' + D().icon('expand', 14) + ' Fullscreen</button>'
      }) +
      '<div class="trade-grid" data-reveal>' +
        /* watchlist */
        W().panel({
          cls: 't-watch', title: 'Watchlist', icon: 'star',
          actions: '<span class="badge blue">Live</span>',
          body: '<div style="margin:-6px -10px 0" id="ws-watch">' +
            watchCoins.map((c) =>
              '<div class="watch-row ' + (c.sym === coin.sym ? 'active' : '') + '" data-pair="' + c.sym + '">' +
                '<div class="w-sym">' + W().coinLogo(c.sym, 24) + '<div><b>' + c.sym + '</b><small>/USDT</small></div></div>' +
                '<div class="w-p"><div data-live-price="' + c.sym + '">' + F().price(c.price) + '</div>' +
                '<div class="c ' + (c.chg >= 0 ? 'up' : 'down') + '" data-live-chg="' + c.sym + '">' + F().pct(c.chg) + '</div></div>' +
              '</div>'
            ).join('') + '</div>'
        }) +

        /* chart */
        '<section class="panel t-chart">' +
          '<div class="pair-head" id="ws-pair-head"></div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin:14px 0 10px;flex-wrap:wrap">' +
            '<div class="chart-tools">' +
              ['15m', '1H', '4H', '1D', '1W'].map((tf, i) => '<span class="tf-chip ' + (i === 2 ? 'active' : '') + '" data-tf="' + tf + '">' + tf + '</span>').join('') +
              '<span class="tf-chip" data-chart="candles" style="margin-left:8px">Candles</span>' +
              '<span class="tf-chip" data-chart="depth">Depth</span>' +
            '</div>' +
            '<div class="chart-tools"><span class="badge neutral">MA(20)</span><span class="badge neutral">VOL</span><span class="badge neutral">BOLL</span></div>' +
          '</div>' +
          '<div class="chart-frame"><div class="chart-watermark">AUREX</div><canvas id="ws-canvas" style="height:300px"></canvas></div>' +
          '<div class="chart-frame" style="margin-top:10px;display:none" id="ws-depth-wrap"><canvas id="ws-depth" style="height:200px"></canvas></div>' +
        '</section>' +

        /* order book + trade flow */
        W().panel({
          cls: 't-book', title: 'Order Book', icon: 'list',
          actions: '<span class="chip active" data-ob="book">Book</span><span class="chip" data-ob="trades">Trades</span>',
          body:
            '<div id="ws-ob" style="margin:-4px -12px 0">' +
            '<div class="ob-row" style="font-weight:700;color:var(--text-3);text-transform:uppercase;font-size:10px;letter-spacing:.06em">' +
            '<span>Price</span><span style="text-align:right">Amount</span><span style="text-align:right">Total</span></div>' +
            '<div id="ws-ob-body"></div>' +
            '</div>' +
            '<div id="ws-trades" style="margin:-4px -12px 0;display:none">' +
            '<div class="ob-row" style="font-weight:700;color:var(--text-3);text-transform:uppercase;font-size:10px;letter-spacing:.06em">' +
            '<span>Price</span><span style="text-align:right">Amount</span><span style="text-align:right">Time</span></div>' +
            '<div id="ws-trades-body"></div>' +
            '</div>'
        }) +

        /* buy/sell */
        '<section class="panel t-side">' +
          '<div class="bsswitch"><button class="buy active" data-side="buy">Buy / Long</button><button class="sell" data-side="sell">Sell / Short</button></div>' +
          '<div class="ord-type">' + ['Limit', 'Market', 'Stop'].map((o, i) => '<span class="chip' + (i === 0 ? ' active' : '') + '" data-otype="' + o + '">' + o + '</span>').join('') + '</div>' +
          (modeCfg.leverage
            ? '<div class="ord-summary"><span>Leverage</span><b>' + (mode === 'futures'
                ? '<span class="badge gold">25x</span>' : '<span class="badge gold">5x</span>') + '</b></div>'
            : '') +
          '<div class="field" style="margin-top:10px"><label>Price (USDT)</label><div class="control"><input id="ws-price" inputmode="decimal"></div></div>' +
          '<div class="field"><label>Amount (<span id="ws-amt-sym">' + coin.sym + '</span>)</label><div class="control"><input id="ws-amount" placeholder="0.00" inputmode="decimal"></div></div>' +
          '<div class="slider-row">' + ['25%', '50%', '75%', '100%'].map((p) => '<button data-pct="' + p + '">' + p + '</button>').join('') + '</div>' +
          '<div class="ord-summary"><span>Available</span><b id="ws-avail">' + F().usd(ctx.user.role === 'admin' ? 1684220 : 68420, 2) + ' USDT</b></div>' +
          '<div class="ord-summary"><span>Est. Total</span><b id="ws-total">—</b></div>' +
          '<div class="ord-summary" style="margin-bottom:12px"><span>Fee (VIP ' + ctx.user.tierLevel + ')</span><b>0.02%</b></div>' +
          '<button class="btn btn-block ripple" id="ws-submit" style="background:linear-gradient(120deg,#16e0a1,#0aa678);color:#03150d;border:none;font-weight:800">Buy ' + coin.sym + '</button>' +
        '</section>' +

        /* positions + orders table */
        '<section class="panel t-positions">' +
          '<div class="panel-head"><div><h3 class="panel-title">' + D().icon('layers', 15) + ' Positions & Orders</h3>' +
          '<div class="panel-sub">' + (modeCfg.leverage ? 'Open positions, working orders and execution history' : 'Working orders and execution history') + '</div></div>' +
          '<div class="panel-actions">' +
          '<span class="chip active" data-pos="positions">' + (modeCfg.leverage ? 'Positions' : 'Open Orders') + '</span>' +
          '<span class="chip" data-pos="orders">Order History</span>' +
          '<span class="chip" data-pos="tradesH">Trade History</span></div></div>' +
          '<div id="ws-pos-body"></div>' +
        '</section>' +
      '</div>';

    /* ---------- runtime ---------- */
    let cur = null;
    let chart = null;
    let unsub = null;
    let obTimer = null;
    let curSide = 'buy';

    function renderPairHead(c) {
      const el = root.querySelector('#ws-pair-head');
      const fav = global.StorageService.get('fav.' + c.sym, false);
      el.innerHTML =
        '<div class="pair-title">' + W().coinLogo(c.sym, 42) +
          '<div><h2>' + c.sym + '<span style="color:var(--text-3);font-size:14px;font-weight:600">/USDT</span> ' +
          (modeCfg.leverage ? '<span class="badge gold" style="vertical-align:middle">Perp</span>' : '<span class="badge blue" style="vertical-align:middle">Spot</span>') + '</h2>' +
          '<div style="font-size:11.5px;color:var(--text-3)">' + c.name + ' · Rank #' + c.rank + '</div></div>' +
          '<button class="icon-btn" id="ws-fav" style="width:32px;height:32px;margin-left:4px" data-tip="Add to favorites">' + D().icon('star', 15) + '</button></div>' +
        '<div class="pair-metrics">' +
          '<div class="pm"><small>Last Price</small><b class="mono" id="ws-last" style="font-size:16px;color:' + (c.chg >= 0 ? 'var(--up)' : 'var(--down)') + '">' + F().price(c.price) + '</b></div>' +
          '<div class="pm"><small>24h Change</small><b data-live-chg="' + c.sym + '" class="' + (c.chg >= 0 ? 'up' : 'down') + '">' + F().pct(c.chg) + '</b></div>' +
          '<div class="pm"><small>24h High</small><b class="mono">' + F().price(c.high) + '</b></div>' +
          '<div class="pm"><small>24h Low</small><b class="mono">' + F().price(c.low) + '</b></div>' +
          '<div class="pm"><small>24h Volume</small><b class="mono">' + F().compact(c.vol, true) + '</b></div>' +
        '</div>';
      const favBtn = el.querySelector('#ws-fav');
      if (fav) favBtn.style.color = 'var(--gold)';
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const now = !global.StorageService.get('fav.' + c.sym, false);
        global.StorageService.set('fav.' + c.sym, now);
        favBtn.style.color = now ? 'var(--gold)' : '';
        global.Toast.info(c.sym + (now ? ' added to favorites' : ' removed from favorites'), 'Watchlist');
      });
    }

    function selectPair(sym, silent) {
      const c = MD().coinBySym(sym);
      if (!c) return;
      activePair = sym;
      global.StorageService.set('trade.pair', sym);
      cur = c;
      renderPairHead(c);
      root.querySelectorAll('#ws-watch .watch-row').forEach((r) => r.classList.toggle('active', r.dataset.pair === sym));
      root.querySelector('#ws-price').value = c.price >= 1 ? c.price.toFixed(2) : c.price.toPrecision(6);
      root.querySelector('#ws-amt-sym').textContent = sym;
      const submit = root.querySelector('#ws-submit');
      paintSubmit(submit, curSide, sym);
      loadChart(sym);
      root.querySelector('#ws-ob-body').innerHTML = bookHtml(c.price);
      root.querySelector('#ws-trades-body').innerHTML = tradeflowHtml(c.price);
      if (!silent) global.Toast.info('Pair switched to ' + sym + '/USDT', 'Workspace');
    }

    function paintSubmit(btn, side, sym) {
      if (side === 'buy') {
        btn.textContent = 'Buy ' + sym;
        btn.style.background = 'linear-gradient(120deg,#16e0a1,#0aa678)';
        btn.style.color = '#03150d';
      } else {
        btn.textContent = 'Sell ' + sym;
        btn.style.background = 'linear-gradient(120deg,#ff5f6d,#e04353)';
        btn.style.color = '#fff';
      }
    }

    function loadChart(sym) {
      if (chart) chart.destroy();
      const canvas = root.querySelector('#ws-canvas');
      if (!canvas) return;
      root.querySelector('#ws-canvas').style.display = '';
      root.querySelector('#ws-depth-wrap').style.display = 'none';
      root.querySelectorAll('[data-chart]').forEach((c) => c.classList.toggle('active-mode', c.dataset.chart === 'candles'));
      const c = MD().coinBySym(sym);
      chart = global.Charts.CandleChart(canvas, { liveGlow: true });
      chart.setData(MD().candles(sym, 110, 1));
    }

    /* ---- events ---- */
    root.querySelector('#ws-watch').addEventListener('click', (e) => {
      const row = e.target.closest('[data-pair]');
      if (row) selectPair(row.dataset.pair);
    });
    root.querySelectorAll('[data-tf]').forEach((tf) => tf.addEventListener('click', () => {
      root.querySelectorAll('[data-tf]').forEach((x) => x.classList.remove('active'));
      tf.classList.add('active');
      global.Toast.info('Timeframe ' + tf.dataset.tf + ' applied', 'Chart');
    }));

    root.querySelectorAll('[data-chart]').forEach((ch) => ch.addEventListener('click', () => {
      if (ch.dataset.chart === 'depth') {
        root.querySelector('#ws-canvas').style.display = 'none';
        const wrap = root.querySelector('#ws-depth-wrap');
        wrap.style.display = '';
        const c = MD().coinBySym(activePair);
        global.Charts.DepthChart(root.querySelector('#ws-depth'), c.price, 1.2);
      } else {
        loadChart(activePair);
      }
    }));

    root.querySelectorAll('[data-ob]').forEach((tab) => tab.addEventListener('click', () => {
      root.querySelectorAll('[data-ob]').forEach((x) => x.classList.remove('active'));
      tab.classList.add('active');
      const book = tab.dataset.ob === 'book';
      root.querySelector('#ws-ob').style.display = book ? '' : 'none';
      root.querySelector('#ws-trades').style.display = book ? 'none' : '';
    }));

    root.querySelectorAll('.bsswitch button').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('.bsswitch button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      curSide = b.dataset.side;
      paintSubmit(root.querySelector('#ws-submit'), curSide, activePair);
    }));

    root.querySelectorAll('[data-otype]').forEach((o) => o.addEventListener('click', () => {
      root.querySelectorAll('[data-otype]').forEach((x) => x.classList.remove('active'));
      o.classList.add('active');
    }));

    root.querySelectorAll('[data-pct]').forEach((p) => p.addEventListener('click', () => {
      const c = MD().coinBySym(activePair);
      const avail = ctx.user.role === 'admin' ? 1684220 : 68420;
      const pct = parseInt(p.dataset.pct, 10) / 100;
      const est = (avail / c.price) * pct;
      root.querySelector('#ws-amount').value = est < 1 ? est.toFixed(5) : est.toFixed(3);
      updateTotal();
    }));

    function updateTotal() {
      const price = parseFloat(root.querySelector('#ws-price').value) || 0;
      const amt = parseFloat(root.querySelector('#ws-amount').value) || 0;
      root.querySelector('#ws-total').textContent = amt && price ? F().usd(amt * price, 2) : '—';
    }
    root.querySelector('#ws-amount').addEventListener('input', updateTotal);
    root.querySelector('#ws-price').addEventListener('input', updateTotal);

    root.querySelector('#ws-submit').addEventListener('click', function () {
      const btn = this;
      const amt = parseFloat(root.querySelector('#ws-amount').value) || 0;
      if (!amt) {
        global.Toast.error('Masukkan jumlah ' + activePair + ' yang valid untuk melanjutkan order.');
        return;
      }
      btn.disabled = true;
      const label = btn.textContent;
      btn.innerHTML = '<span class="spinner"></span> Routing order…';
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = label;
        global.Toast.live('trade', 'Order ' + (curSide === 'buy' ? 'Filled' : 'Filled'),
          (curSide === 'buy' ? 'Buy' : 'Sell') + ' ' + amt + ' ' + activePair + ' · Limit ' +
          (root.querySelector('#ws-price').value || '—') + ' USDT · Avg fill 100%');
        refreshPositions();
      }, 1100);
    });

    root.querySelector('#ws-full').addEventListener('click', () => {
      const el = root.querySelector('.t-chart');
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    });

    /* positions / orders tabs */
    function refreshPositions() {
      const body = root.querySelector('#ws-pos-body');
      const act = root.querySelector('[data-pos].active') ? root.querySelector('[data-pos].active').dataset.pos : 'positions';
      if (act === 'positions') {
        const opens = global.DashData.openOrders(ctx.user.username);
        if (!opens.length) { body.innerHTML = W().empty('No open orders at the moment', 'layers'); return; }
        body.innerHTML = W().table(
          [
            { label: 'Pair' }, { label: 'Side', cls: 'center' }, { label: 'Type', cls: 'center' },
            { label: 'Price', cls: 'num' }, { label: 'Amount', cls: 'num' }, { label: 'Filled', cls: 'num' },
            { label: 'Placed', cls: 'num' }, { label: '', cls: 'num' }
          ],
          opens.slice(0, 6).map((o) => ({
            cells: [
              '<b>' + o.pair + '</b>', W().buySell(o.side),
              '<span class="badge neutral">' + o.type + '</span>',
              '<span class="mono">' + o.price + '</span>',
              '<span class="mono">' + o.qty + '</span>',
              '<div style="display:flex;align-items:center;gap:8px"><div class="progress" style="width:74px"><i style="width:' + o.filled + '%"></i></div><span style="font-size:11px;color:var(--text-3)">' + o.filled + '%</span></div>',
              '<span style="color:var(--text-3)">' + F().timeAgo(o.at) + '</span>',
              '<button class="btn btn-ghost btn-xs">Cancel</button>'
            ]
          }))
        );
      } else if (act === 'orders') {
        const orders = global.DashData.trades(ctx.user.username, 8);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Pair' }, { label: 'Side', cls: 'center' }, { label: 'Price', cls: 'num' }, { label: 'Amount', cls: 'num' }, { label: 'Fee', cls: 'num' }, { label: 'Status', cls: 'center' }],
          orders.map((o) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(o.at) + '</span>',
              '<b>' + o.pair + '</b>', W().buySell(o.side),
              '<span class="mono">' + o.price + '</span>',
              '<span class="mono">' + F().usd(o.usd, 2) + '</span>',
              '<span class="mono">' + F().usd(o.fee, 2) + '</span>',
              W().txStatus(o.status)
            ]
          }))
        );
      } else {
        const trades = global.DashData.trades(ctx.user.username, 10);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Pair' }, { label: 'Direction', cls: 'center' }, { label: 'Avg Price', cls: 'num' }, { label: 'Executed', cls: 'num' }, { label: 'Volume', cls: 'num' }],
          trades.map((o) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(o.at) + '</span>',
              '<b>' + o.pair + '</b>', W().buySell(o.side),
              '<span class="mono">' + o.price + '</span>',
              '<span class="mono">' + o.qty + ' ' + o.pair.split('/')[0] + '</span>',
              '<span class="mono">' + F().usd(o.usd, 2) + '</span>'
            ]
          }))
        );
      }
    }
    root.querySelectorAll('[data-pos]').forEach((tab) => tab.addEventListener('click', () => {
      root.querySelectorAll('[data-pos]').forEach((x) => x.classList.remove('active'));
      tab.classList.add('active');
      refreshPositions();
    }));

    /* ---- live bindings ---- */
    selectPair(activePair, true);
    refreshPositions();

    unsub = global.Realtime.Engine.subscribe(() => {
      const c = MD().coinBySym(activePair);
      if (!c) return;
      if (chart) chart.tick(c.price, c.price * 0.0002);
      const last = root.querySelector('#ws-last');
      if (last) {
        last.textContent = F().price(c.price);
        last.style.color = c.chg >= 0 ? 'var(--up)' : 'var(--down)';
      }
      /* repaint favorites star color-independent */
    });

    obTimer = setInterval(() => {
      const c = MD().coinBySym(activePair);
      if (!c) return;
      const ob = root.querySelector('#ws-ob-body');
      if (ob && root.querySelector('#ws-ob').style.display !== 'none') ob.innerHTML = bookHtml(c.price);
      const tr = root.querySelector('#ws-trades-body');
      if (tr) tr.innerHTML = tradeflowHtml(c.price);
    }, 2600);

    ctx.onCleanup(() => {
      if (unsub) unsub();
      clearInterval(obTimer);
      if (chart) chart.destroy();
    });
  }

  /* ------------------------------ OTC ------------------------------ */
  function otc(root, ctx) {
    const desk = [
      { pair: 'BTC / USD', spread: '0.02%', depth: '$480M', settle: 'T+0' },
      { pair: 'ETH / USD', spread: '0.03%', depth: '$260M', settle: 'T+0' },
      { pair: 'USDT / IDR', spread: '0.08%', depth: 'Rp 920B', settle: 'T+0' },
      { pair: 'BTC / IDR', spread: '0.10%', depth: 'Rp 610B', settle: 'T+0' },
      { pair: 'ETH / IDR', spread: '0.12%', depth: 'Rp 480B', settle: 'T+1' },
      { pair: 'SOL / USD', spread: '0.06%', depth: '$92M', settle: 'T+0' }
    ];
    root.innerHTML =
      W().pageHead({
        icon: 'building', title: 'OTC Desk', crumb: 'Institutional',
        sub: 'Private block liquidity for orders $100K+ · dedicated settlement desk 24/7',
        actions: '<button class="btn btn-gold btn-sm ripple" id="otc-req">' + D().icon('crown', 14) + ' Request Private Quote</button>'
      }) +
      '<div class="grid-23" data-reveal>' +
        W().panel({
          title: 'Instant Quote', icon: 'terminal', sub: 'Indicative · refreshed every 8s',
          body:
            '<div class="grid-2">' +
            '<div class="field"><label>You Pay</label><div class="control"><span class="badge gold" style="flex:none">USD</span><input id="otc-pay" value="2,500,000" inputmode="decimal"></div></div>' +
            '<div class="field"><label>You Receive</label><div class="control"><span class="badge up" style="flex:none">BTC</span><input id="otc-get" readonly></div></div>' +
            '</div>' +
            '<div class="ord-summary"><span>Indicative rate</span><b id="otc-rate" class="mono"></b></div>' +
            '<div class="ord-summary"><span>Spread</span><b class="up">0.02% — institutional tier</b></div>' +
            '<div class="ord-summary"><span>Settlement</span><b>T+0 · bank wire / on-chain</b></div>' +
            '<div class="ord-summary" style="margin-bottom:14px"><span>Desk assigned</span><b>' + D().icon('verified', 13) + ' Institutional Desk Asia</b></div>' +
            '<button class="btn btn-primary btn-block btn-lg ripple" id="otc-exec">' + D().icon('bolt', 16) + ' Execute Block Trade</button>' +
            '<div style="text-align:center;margin-top:12px;color:var(--text-3);font-size:11.5px">Min. ticket $100,000 · Best execution across 14 venues · Zero slippage guarantee</div>'
        }) +
        W().panel({
          title: 'Desk Liquidity', icon: 'pool', glow: true,
          body: W().table(
            [{ label: 'Pair' }, { label: 'Spread', cls: 'num' }, { label: 'Depth', cls: 'num' }, { label: 'Settle', cls: 'center' }],
            desk.map((d) => ({ cells: ['<b>' + d.pair + '</b>', '<span class="up mono">' + d.spread + '</span>', '<b class="mono">' + d.depth + '</b>', '<span class="badge blue">' + d.settle + '</span>'] }))
          )
        }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
        W().panel({
          title: 'Recent Block Prints', icon: 'history', sub: 'Anonymized tape · institutional flow',
          body: blockPrints()
        }) +
      '</div>';

    function updQuote() {
      const c = MD().coinBySym('BTC');
      const pay = parseFloat((root.querySelector('#otc-pay').value || '').replace(/[^0-9.]/g, '')) || 0;
      root.querySelector('#otc-get').value = pay ? (pay / (c.price * 1.0002)).toFixed(4) + ' BTC' : '';
      root.querySelector('#otc-rate').textContent = '1 BTC = ' + F().usd(c.price * 1.0002, 2);
    }
    root.querySelector('#otc-pay').addEventListener('input', updQuote);
    updQuote();
    const timer = setInterval(updQuote, 8000);
    ctx.onCleanup(() => clearInterval(timer));

    root.querySelector('#otc-req').addEventListener('click', () => {
      global.Toast.live('vip', 'Private Quote Requested', 'Your institutional desk will contact you within 15 minutes with a firm quote.');
    });
    root.querySelector('#otc-exec').addEventListener('click', function () {
      const btn = this;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Locking liquidity…';
      setTimeout(() => {
        btn.innerHTML = '<span class="spinner"></span> Settling trade…';
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = D().icon('bolt', 16) + ' Execute Block Trade';
          global.Toast.live('whale', 'Block Trade Settled', '2.5M USD → BTC · Avg ' + F().price(MD().coinBySym('BTC').price * 1.0002) + ' · T+0 · Ref OTC-' + Math.floor(1e6 + Math.random() * 9e6));
        }, 1000);
      }, 1300);
    });
  }

  function blockPrints() {
    const out = [];
    const rnd = MD().rng(777);
    for (let i = 0; i < 8; i++) {
      const sym = ['BTC', 'ETH', 'SOL', 'USDT/IDR'][Math.floor(rnd() * 4)];
      const usd = 0.4e6 + rnd() * 18e6;
      out.push({
        cells: [
          '<span style="color:var(--text-3)">' + F().time(Date.now() - i * (4 + rnd() * 38) * 60000) + '</span>',
          '<b>' + sym + ' / USD</b>',
          W().buySell(rnd() > 0.5 ? 'Buy' : 'Sell'),
          '<b class="mono">' + F().compact(usd, true) + '</b>',
          '<span class="badge neutral">OTC ' + (rnd() > 0.5 ? 'Desk Asia' : 'Desk EU') + '</span>',
          W().txStatus('Completed')
        ]
      });
    }
    return W().table(
      [{ label: 'Time' }, { label: 'Pair' }, { label: 'Side', cls: 'center' }, { label: 'Notional', cls: 'num' }, { label: 'Venue' }, { label: 'Status', cls: 'center' }],
      out
    );
  }

  /* ------------------------------ P2P ------------------------------ */
  function p2p(root, ctx) {
    const rnd = MD().rng(5150);
    const sellers = [];
    const merchants = ['Garuda Exchange','Nusantara Pay','Borneo Digital','Merdeka Crypto','Sriwijaya Assets','Java Blockchain','Komodo Trading','Toba Fintech','Bali Satoshi','Celebes Capital'];
    for (let i = 0; i < 10; i++) {
      const pay = MD().banks[Math.floor(rnd() * 9)];
      const price = 15810 + Math.floor(rnd() * 160);
      sellers.push({
        m: merchants[i], ok: rnd() > 0.25,
        orders: Math.floor(200 + rnd() * 4800), rate: (98.2 + rnd() * 1.7).toFixed(1),
        price, qty: Math.floor(500 + rnd() * 42000),
        limitLo: 1e6 + rnd() * 4e6, pay: [pay.name].concat(rnd() > 0.5 ? ['DANA'] : []).concat(rnd() > 0.6 ? ['GoPay'] : [])
      });
    }
    root.innerHTML =
      W().pageHead({
        icon: 'people', title: 'P2P Trading', crumb: 'P2P',
        sub: 'Trade directly with verified merchants · ' + (MD().banks.length + MD().ewallets.length) + ' local payment methods supported',
        actions: '<span class="chip active">Buy</span><span class="chip">Sell</span><button class="btn btn-gold btn-sm ripple" id="p2p-merchant">' + D().icon('crown', 14) + ' Become Merchant</button>'
      }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Escrow Protected', icon: 'shield', raw: 100, value: '100%', format: 'num', delta: '0 escrow disputes in 30 days' }) +
        W().statCard({ label: 'Avg Release Time', icon: 'bolt', iconTone: 'blue', raw: 3.2, value: '3.2 min', format: 'dec1', delta: '<span class="badge up">Fast</span> 97.4% under 5 minutes' }) +
        W().statCard({ label: 'Active Merchants', icon: 'people', iconTone: 'violet', raw: 1284, value: '1,284', format: 'num', delta: '<span class="badge blue">+36</span> this week' }) +
        W().statCard({ label: 'Best Rate', icon: 'bank', iconTone: 'gold', raw: 15812, value: 'Rp 15,812', format: 'num', delta: 'USDT/IDR · LIVIEN price index' }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'USDT Sellers', icon: 'list', sub: 'Indicative pricing · escrowed instantly on order',
        actions: '<span class="chip active">USDT</span><span class="chip">BTC</span><span class="chip">ETH</span><span class="chip">IDR</span>',
        body: W().table(
          [{ label: 'Merchant' }, { label: 'Orders · Rate' }, { label: 'Price', cls: 'num' }, { label: 'Available', cls: 'num' }, { label: 'Limits', cls: 'num' }, { label: 'Payment' }, { label: '', cls: 'num' }],
          sellers.sort((a, b) => a.price - b.price).map((s) => ({
            cells: [
              '<div style="display:flex;align-items:center;gap:10px">' + D().initialsAvatar(s.m, 30) + '<div><b>' + s.m + '</b><div style="font-size:10.5px;color:var(--text-3)">' + (s.ok ? '<span class="badge up" style="font-size:9.5px">Verified Merchant</span>' : '<span class="badge neutral" style="font-size:9.5px">Standard</span>') + '</div></div></div>',
              '<span style="color:var(--text-2)">' + s.orders.toLocaleString() + ' · ' + s.rate + '%</span>',
              '<b class="mono up">Rp ' + s.price.toLocaleString('id-ID') + '</b>',
              '<span class="mono">' + s.qty.toLocaleString() + ' USDT</span>',
              '<span class="mono" style="color:var(--text-2);font-size:11.5px">Rp ' + F().compact(s.limitLo) + ' – ' + F().compact(s.qty * s.price) + '</span>',
              s.pay.map((p) => '<span class="badge neutral" style="margin-right:4px">' + p + '</span>').join(''),
              '<button class="btn btn-primary btn-xs ripple" data-buy="' + s.m + '">Buy</button>'
            ]
          }))
        )
      }) +
      '</div>';

    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-buy]');
      if (b) global.Toast.live('trade', 'P2P Order Created', 'Escrow locked dengan ' + b.dataset.buy + ' · Selesaikan pembayaran dalam 15 menit.');
      if (e.target.closest('#p2p-merchant')) global.Toast.info('Aplikasi merchant memerlukan deposit jaminan 5,000 USDT dan volume 30 hari > $50K.', 'Merchant Program');
    }, { once: false });
    global.AurexPages.bindCommon(root);
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, {
    trading: (root, ctx) => workspace(root, ctx, 'trading'),
    spot: (root, ctx) => workspace(root, ctx, 'spot'),
    futures: (root, ctx) => workspace(root, ctx, 'futures'),
    margin: (root, ctx) => workspace(root, ctx, 'margin'),
    otc, p2p
  });
})(window);
