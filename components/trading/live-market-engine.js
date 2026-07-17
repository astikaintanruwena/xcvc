/* ============================================================
   AUREX — Live Market Engine (pure frontend add-on)
   ------------------------------------------------------------
   Mesin harga mikro untuk halaman Trading (kondisi khusus
   username "astikaratukl"; untuk akun lain engine tidak start).
   • Micro-tick halus di atas MarketData yang sama → candle,
     ticker, watchlist, dan chart bawaan ikut bergerak alami.
   • Steering bias sangat kecil dari posisi terbuka (disediakan
     modul trading) — pergerakan tetap tampak seperti market
     sungguhan, bukan acak berlebihan, dengan mean-reversion
     agar harga tidak liar.
   • Seri candle hidup: candle baru terus terbentuk; digambar
     pada overlay canvas di atas chart bawaan (file lama utuh).
   Tidak mengambil data dari bursa nyata; tidak mengirim order.
   ============================================================ */
(function (global) {
  'use strict';

  const TARGET = 'astikaratukl';
  const STEP_MS = 900;
  const CANDLE_TICKS = 13; /* ~12 detik per candle hidup */

  let running = false;
  let timer = null;
  let biasFn = null;
  let listeners = [];
  let series = {};          /* sym -> candle[] */
  let tCount = 0;
  let canvas = null;        /* overlay canvas */
  let canvasSym = null;
  let lastPrice = {};
  let sessionOpen = {};     /* sym -> harga saat engine start (guard mean-reversion) */

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  const MD = () => global.MarketData;
  const F = () => global.Format;
  const q = (s, r) => (r || document).querySelector(s);

  function rng() { return Math.random(); }

  function activeSym() {
    try { return global.StorageService.get('trade.pair', 'BTC') || 'BTC'; } catch (e) { return 'BTC'; }
  }

  /* ---------------- seri candle ---------------- */
  function ensureSeries(sym) {
    if (series[sym] && series[sym].length) return series[sym];
    const base = MD().candles(sym, 96, 1);
    const c = (MD().coinBySym(sym) || { price: base[base.length - 1].c });
    base[base.length - 1].c = c.price;
    series[sym] = base;
    return base;
  }
  function pushTickToSeries(sym, price) {
    const arr = ensureSeries(sym);
    const last = arr[arr.length - 1];
    last.c = price;
    if (price > last.h) last.h = price;
    if (price < last.l) last.l = price;
    last.v += price * (2 + rng() * 9);
    if (tCount % CANDLE_TICKS === 0) {
      const o = price;
      arr.push({ o, h: o * (1 + rng() * 0.0006), l: o * (1 - rng() * 0.0006), c: o, v: price * (12 + rng() * 25) });
      if (arr.length > 110) arr.shift();
    }
  }

  /* ---------------- langkah harga ---------------- */
  function step() {
    tCount++;
    const sym = activeSym();
    const biasAll = typeof biasFn === 'function' ? (biasFn(sym) || 0) : 0;
    const coins = MD().coins.filter((c) => c.sym === sym);

    coins.forEach((coin) => {
      if (sessionOpen[coin.sym] == null) sessionOpen[coin.sym] = coin.price;
      const open0 = sessionOpen[coin.sym];
      const drift = (coin.price - open0) / open0;
      const revert = -drift * 0.045; /* redam deviasi berlebih */
      const micro = (rng() - 0.5) * 0.0011;
      const bias = Math.max(-0.0012, Math.min(0.0012, biasAll)) * (0.35 + rng() * 0.65);
      const chgPct = micro + bias + revert;
      const prev = coin.price;
      coin.price = Math.max(coin.price * 0.2, coin.price * (1 + chgPct));
      coin._trsxTarget = coin.price; /* jalur mikro resmi koin aktif */
      coin.chg += (coin.price - prev) / prev * 100 * 0.02;
    });

    if (global.Realtime && global.Realtime.Engine) {
      try { global.Realtime.Engine.tickPrices(); } catch (e) { /* noop */ }
    }
    /* tick bawaan menggerakkan banyak koin secara acak; untuk koin aktif kunci
       kembali ke jalur mikro engine agar drift tetap natural & konsisten */
    coins.forEach((coin) => {
      if (coin._trsxTarget != null) coin.price = coin._trsxTarget;
      lastPrice[coin.sym] = coin.price;
      pushTickToSeries(coin.sym, coin.price);
    });
    flashLast(sym, coins[0] ? coins[0].price : 0);
    drawChart(sym);
    listeners.forEach((fn) => { try { fn(sym); } catch (e) { /* noop */ } });
  }

  function flashLast(sym) {
    const el = q('#ws-last');
    if (!el) return;
    const prev = flashLast._p && flashLast._p[sym];
    const c = MD().coinBySym(sym);
    if (!c) return;
    el.textContent = F().price(c.price);
    if (prev != null && c.price !== prev) {
      el.classList.remove('trsx-flash-up', 'trsx-flash-down');
      void el.offsetWidth;
      el.classList.add(c.price > prev ? 'trsx-flash-up' : 'trsx-flash-down');
    }
    flashLast._p = flashLast._p || {};
    flashLast._p[sym] = c.price;
  }

  /* ---------------- overlay chart hidup ---------------- */
  function ensureCanvas() {
    const frame = q('#ws-canvas');
    if (!frame || !frame.parentElement) { killCanvas(); return null; }
    const sym = activeSym();
    if (canvas && canvasSym === sym && canvas.parentElement) {
      const disp = frame.style.display === 'none' ? 'none' : '';
      if (canvas.style.display !== disp) canvas.style.display = disp;
      return canvas;
    }
    killCanvas();
    canvas = document.createElement('canvas');
    canvas.className = 'trsx-canvas';
    canvas.style.height = frame.style.height || '300px';
    if (frame.style.display === 'none') canvas.style.display = 'none';
    frame.parentElement.appendChild(canvas);
    canvasSym = sym;
    return canvas;
  }
  function killCanvas() {
    if (canvas && canvas.parentElement) canvas.parentElement.removeChild(canvas);
    canvas = null; canvasSym = null;
  }

  function drawChart(sym) {
    if ((location.hash || '').indexOf('#/trading') !== 0) { killCanvas(); return; }
    const cv = ensureCanvas();
    if (!cv) return;
    const arr = ensureSeries(sym);
    const dpr = global.devicePixelRatio || 1;
    const W = cv.clientWidth || 700, H = cv.clientHeight || 300;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const padR = 56, padT = 10, padB = 22, volH = Math.round(H * 0.16);
    const cw = (W - padR) / arr.length;
    let hi = -Infinity, lo = Infinity, vMax = 0;
    arr.forEach((k) => { if (k.h > hi) hi = k.h; if (k.l < lo) lo = k.l; if (k.v > vMax) vMax = k.v; });
    const span = Math.max(1e-9, hi - lo);
    hi += span * 0.08; lo -= span * 0.08;
    const y = (p) => padT + (1 - (p - lo) / (hi - lo)) * (H - padT - padB - volH);
    const yv = (v) => H - padB - (v / vMax) * volH;

    /* grid halus */
    ctx.strokeStyle = 'rgba(120,138,170,0.10)';
    ctx.lineWidth = 1;
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(159,176,204,0.72)';
    for (let g = 0; g <= 4; g++) {
      const p = lo + (hi - lo) * g / 4;
      ctx.beginPath(); ctx.moveTo(0, y(p)); ctx.lineTo(W - padR, y(p)); ctx.stroke();
      ctx.fillText(F().price(p).replace('$', ''), W - padR + 6, y(p) + 3);
    }

    /* volume */
    arr.forEach((k, i) => {
      const up = k.c >= k.o;
      ctx.fillStyle = up ? 'rgba(22,224,161,0.22)' : 'rgba(255,95,109,0.20)';
      const x = i * cw + cw * 0.18;
      ctx.fillRect(x, yv(k.v), Math.max(1, cw * 0.64), H - padB - yv(k.v));
    });

    /* MA(20) */
    ctx.strokeStyle = 'rgba(227,193,92,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 19; i < arr.length; i++) {
      let s = 0; for (let j = i - 19; j <= i; j++) s += arr[j].c;
      const px = i * cw + cw / 2, py = y(s / 20);
      if (i === 19) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    /* candle + wick */
    arr.forEach((k, i) => {
      const up = k.c >= k.o;
      const col = up ? '#16e0a1' : '#ff5f6d';
      const x = i * cw + cw / 2;
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, cw * 0.09);
      ctx.beginPath(); ctx.moveTo(x, y(k.h)); ctx.lineTo(x, y(k.l)); ctx.stroke();
      ctx.fillStyle = up ? 'rgba(22,224,161,0.85)' : 'rgba(255,95,109,0.85)';
      const yo = y(k.o), yc = y(k.c);
      const top = Math.min(yo, yc), hgt = Math.max(1.4, Math.abs(yc - yo));
      ctx.fillRect(x - Math.max(1, cw * 0.62) / 2, top, Math.max(1, cw * 0.62), hgt);
    });

    /* garis & tag harga terakhir */
    const last = arr[arr.length - 1];
    const py = y(last.c);
    const upNow = last.c >= last.o;
    ctx.strokeStyle = upNow ? 'rgba(22,224,161,0.65)' : 'rgba(255,95,109,0.65)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W - padR, py); ctx.stroke();
    ctx.setLineDash([]);
    const tag = F().price(last.c);
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    const tw = ctx.measureText(tag).width + 12;
    ctx.fillStyle = upNow ? 'rgba(22,224,161,0.95)' : 'rgba(255,95,109,0.95)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W - padR + 2, py - 10, tw, 19, 6) : ctx.rect(W - padR + 2, py - 10, tw, 19);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(tag, W - padR + 8, py + 3.5);
    /* titik denyut di ujung candle */
    ctx.fillStyle = upNow ? '#16e0a1' : '#ff5f6d';
    ctx.beginPath(); ctx.arc((arr.length - 1) * cw + cw / 2, py, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------------- lifecycle ---------------- */
  function start(getBias) {
    if (running || username() !== TARGET) return;
    biasFn = getBias;
    running = true;
    ensureSeries(activeSym());
    timer = setInterval(step, STEP_MS);
    setTimeout(step, 350);
  }
  function stop() {
    running = false;
    clearInterval(timer);
    timer = null;
    killCanvas();
    listeners = [];
  }

  global.LiveMarket = {
    start, stop,
    onStep(fn) { listeners.push(fn); },
    price(sym) { const c = MD().coinBySym(sym); return c ? c.price : 0; },
    candles(sym) { return ensureSeries(sym).map((k) => Object.assign({}, k)); },
    stepOnce(n) { for (let i = 0; i < (n || 1); i++) step(); },
    chartRedraw() { drawChart(activeSym()); },
    refreshCanvas() { killCanvas(); ensureCanvas(); drawChart(activeSym()); }
  };
})(window);
