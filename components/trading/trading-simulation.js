/* ============================================================
   AUREX — Trading Simulation Module (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   • Buy/Long & Sell/Short → alur ORDER STAGES persis:
     "Order Processing..." / "Checking Liquidity..." /
     "Matching Order..." / "Order Filled" (±1–3 dtk, cancelable).
   • Posisi berjalan: P/L & ROI dihitung ulang tiap tick engine
     LiveMarket; durasi hidup; margin & leverage (visual).
   • Win-rate jangka panjang dijaga di pita 50–80% secara alami
     (kartu keberuntungan tersembunyi + steering bias kecil di
     engine pasar + adaptif dari hasil historis akun ini).
   • Tutup posisi → P/L terealisasi mengalir ke SATU sumber data
     tampilan (BalanceSimExt) → seluruh statistik saldo di situs
     ikut tanpa refresh; Order History lengkap (Entry/Exit/PnL/ROI).
   • Portfolio/Assets: kuantitas aset & USDT ikut berubah (buku
     spot), nilai mengikuti harga live. Akun lain: pasif total.
   Modul dapat dilepas: hapus file + 3 tag; hook BalanceSimExt
   bersifat opsional dan aman tanpa modul ini.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;
  const MD = () => global.MarketData;

  const TARGET = 'astikaratukl';
  const RATE = 15850;
  const FEE_RATE = 0.0002; /* 0.02% per sisi */
  const STAGES = ['Order Processing...', 'Checking Liquidity...', 'Matching Order...', 'Order Filled'];

  const X_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  const SND_ON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.5 5.8a9.5 9.5 0 010 12.4"/></svg>';
  const SND_OFF = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';

  let seq = 1;
  let positions = [];
  let orders = [];
  let muted = false;
  let luckMul = 1;
  let availBase = null;
  let audioCtx = null;

  /* ---------------- identity & storage ---------------- */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  const route = () => (location.hash || '#/overview').replace(/^#\//, '').split('?')[0] || 'overview';
  function sKey() { return 'trsx.' + username(); }
  function save() {
    try {
      global.StorageService.set(sKey(), { seq, positions, orders: orders.slice(0, 80), muted, luckMul });
    } catch (e) { /* penuh */ }
  }
  function load() {
    try {
      const s = global.StorageService.get(sKey(), null);
      if (s) {
        seq = s.seq || 1;
        positions = s.positions || [];
        orders = s.orders || [];
        muted = !!s.muted;
        luckMul = s.luckMul || 1;
      }
    } catch (e) { /* abaikan */ }
  }

  /* ---------------- util ---------------- */
  const now = () => Date.now();
  function ymd(at) {
    const d = new Date(at);
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  const rid = (p, at) => p + '-' + ymd(at) + '-' + String(100000 + Math.floor(Math.random() * 899999));
  const fmtQty = (v) => v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? v.toFixed(4) : v.toFixed(6);
  const sgn = (v) => (v >= 0 ? '+' : '−');
  const esc = (s) => D().escapeHtml(String(s == null ? '' : s));
  const px = (sym) => { const c = MD().coinBySym(sym); return c ? c.price : 1; };
  function feedPush(item) { try { global.Realtime.Feed.push(item); } catch (e) { /* noop */ } }

  /* ---------------- suara ringan (opsional, ada mute) ---------------- */
  function tone(freq, at, dur, type, vol) {
    try {
      if (muted) return;
      audioCtx = audioCtx || new (global.AudioContext || global.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol || 0.045, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(at); o.stop(at + dur + 0.02);
    } catch (e) { /* audio tidak tersedia */ }
  }
  function snd(kind) {
    if (muted) return;
    try {
      const t = audioNow() ;
      if (kind === 'filled') { tone(740, t, 0.09); tone(1108, t + 0.09, 0.11); }
      else if (kind === 'profit') { tone(740, t, 0.08); tone(1108, t + 0.08, 0.09); tone(1480, t + 0.17, 0.13, 'sine', 0.05); }
      else if (kind === 'loss') { tone(300, t, 0.12, 'triangle', 0.05); tone(196, t + 0.11, 0.16, 'triangle', 0.045); }
    } catch (e) { /* noop */ }
  }
  function audioNow() { try { audioCtx = audioCtx || new (global.AudioContext || global.webkitAudioContext)(); return audioCtx.currentTime + 0.01; } catch (e) { return 0; } }

  /* ---------------- buku besar overlay ---------------- */
  /* Buku spot konsisten penuh-daur-hidup:
     LONG  open : BTC +qty / USDT −(notional+feeO) · close: BTC −qty / USDT +(exitN−feeC)
     SHORT open : BTC −qty / USDT +(notional−feeO) · close: BTC +qty / USDT −(exitN+feeC)  */
  function bookDeltas() {
    const asset = {}, quote = { usd: 0 };
    positions.forEach((p) => {
      const d = p.side === 'buy' ? 1 : -1;
      asset[p.sym] = (asset[p.sym] || 0) + d * p.qty;
      quote.usd += d > 0 ? -(p.notional + p.feeO) : (p.notional - p.feeO);
    });
    orders.forEach((o) => {
      /* order terbuka (Filled/Partial Filled) sudah terwakili oleh entri positions;
         order Cancelled tidak memindahkan dana. */
      if (o.status === 'Cancelled' || o.status === 'Partial Filled' || o.status === 'Filled') return;
      /* order final (Closed/Completed): posisi asal sudah keluar dari book — yang tersisa
         hanyalah P/L terealisasi; aset kembali ke kuantitas dasar. */
      quote.usd += o.net || 0;
    });
    return { asset, quote };
  }
  function realizedUsd() {
    return orders.reduce((s, o) => o.net && (o.status === 'Closed' || o.status === 'Completed') ? s + o.net : s, 0);
  }
  function usdtAvail() {
    if (availBase == null) {
      const el = q('#ws-avail');
      availBase = el ? parseFloat((el.textContent || '').replace(/[^0-9.]/g, '')) || 0 : 0;
      if (!availBase) availBase = 1684220;
    }
    return availBase + bookDeltas().quote.usd;
  }

  /* ---------------- sinkron saldo global (satu sumber) ---------------- */
  function registerExt() {
    global.BalanceSimExt = {
      deltas() {
        const u = realizedUsd();
        return { usd: u, idr: Math.round(u * RATE) };
      }
    };
    if (global.BalanceSim && global.BalanceSim.refresh) global.BalanceSim.refresh();
  }

  /* ---------------- win-rate steering ---------------- */
  function biasFor(sym) {
    let b = 0;
    positions.forEach((p) => {
      if (p.sym !== sym) return;
      const dir = p.side === 'buy' ? 1 : -1;
      const str = 0.00034 + p.lev * 0.00012 + (p.heavy ? 0.0005 : 0);
      b += dir * (p.lucky ? 1 : -1) * str;
    });
    return b;
  }
  function winRate() {
    const done = orders.filter((o) => o.status === 'Closed' || o.status === 'Completed');
    if (!done.length) return 0.66;
    return done.filter((o) => o.net > 0).length / done.length;
  }
  function drawLuck() {
    const wr = winRate();
    let target = 0.70;
    if (wr > 0.80) target = 0.62;
    else if (wr > 0.72) target = 0.65;
    else if (wr < 0.50) target = 0.78;
    else if (wr < 0.60) target = 0.73;
    const lucky = Math.random() < target * luckMul;
    const heavy = !lucky && Math.random() < 0.28; /* sesekali rugi lebih besar */
    luckMul = Math.max(0.9, Math.min(1.12, luckMul * (0.995 + Math.random() * 0.01)));
    return { lucky, heavy };
  }

  /* ---------------- ORDER STAGES ---------------- */
  function mkOverlay(inner) {
    const root = document.createElement('div');
    root.className = 'trsx-overlay';
    root.innerHTML = '<div class="trsx-scrim"></div><div class="trsx-oc">' + inner + '</div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    return {
      root, oc: root.querySelector('.trsx-oc'),
      close() { root.classList.remove('on'); setTimeout(() => root.remove(), 280); }
    };
  }

  function runOrderStages(meta, onFilled) {
    const ov = mkOverlay(
      '<div class="trsx-proc" role="status">' +
      '<div class="trsx-ring"></div>' +
      '<div class="trsx-proc-title">' + (meta.side === 'buy' ? 'Buy / Long' : 'Sell / Short') + ' ' + esc(meta.sym) + '/USDT</div>' +
      '<div class="trsx-stage" id="trsx-stage">' + STAGES[0] + '</div>' +
      '<div class="trsx-bar"><i id="trsx-bar-i"></i></div>' +
      '<div class="trsx-pct" id="trsx-pct">0<small>%</small></div>' +
      '<button class="btn btn-ghost btn-sm ripple" id="trsx-cancel" style="margin-top:16px">Batalkan Order</button>' +
      '</div>');
    const stageEl = q('#trsx-stage', ov.oc), barEl = q('#trsx-bar-i', ov.oc), pctEl = q('#trsx-pct', ov.oc);
    const total = 1200 + Math.random() * 1800;
    const stepMs = total / STAGES.length;
    let idx = 0, done = false, cancelled = false;
    let anim = null;

    function tickT(t) {
      if (done || cancelled) return;
      const pct = Math.min(100, t / total * 100);
      barEl.style.width = pct + '%';
      pctEl.innerHTML = Math.round(pct) + '<small>%</small>';
      const si = Math.min(STAGES.length - 1, Math.floor(t / stepMs));
      if (si !== idx) {
        idx = si;
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = STAGES[idx];
        stageEl.classList.add('pop');
      }
      if (pct < 100) anim = setTimeout(() => tickT(t + 60), 60);
      else finish();
    }
    function finish() {
      done = true;
      stageEl.classList.remove('pop');
      void stageEl.offsetWidth;
      stageEl.textContent = STAGES[STAGES.length - 1];
      stageEl.classList.add('pop', 'filled');
      barEl.style.width = '100%';
      pctEl.innerHTML = '100<small>%</small>';
      q('.trsx-ring', ov.oc).classList.add('done');
      snd('filled');
      setTimeout(() => { ov.close(); onFilled(); }, 520);
    }
    q('#trsx-cancel', ov.oc).addEventListener('click', () => {
      if (done || cancelled) return;
      cancelled = true;
      clearTimeout(anim);
      recordCancelled(meta);
      ov.close();
      global.Toast.warn('Order ' + meta.sym + ' dibatalkan sebelum tereksekusi.', 'Order Cancelled');
    });
    setTimeout(() => tickT(stepMs * 0.75), 220);
  }

  function recordCancelled(meta) {
    orders.unshift({
      id: rid('ORD', now()), sym: meta.sym, side: meta.side, qty: meta.qty,
      entry: px(meta.sym), exit: null, exitNotional: 0,
      feeO: 0, feeC: 0, fee: 0, gross: 0, net: 0, roi: 0,
      status: 'Cancelled', openedAt: now(), closedAt: now(), lev: meta.lev, margin: 0
    });
    save();
    schedule();
  }

  /* ---------------- buka & tutup posisi ---------------- */
  function currentSideSym() {
    const sideEl = q('.bsswitch [data-side].active');
    const sym = (q('#ws-amt-sym') || {}).textContent || 'BTC';
    return { side: sideEl ? sideEl.dataset.side : 'buy', sym: sym.trim() };
  }

  function currentLev() {
    const chip = q('.trsx-lev .chip.active');
    return chip ? parseInt(chip.dataset.lev, 10) : 1;
  }

  function openPosition(meta) {
    const price = px(meta.sym);
    const entry = price * (1 + (Math.random() - 0.5) * 0.0004); /* slippage mikro */
    const notional = entry * meta.qty;
    const feeO = notional * FEE_RATE;
    const margin = notional / meta.lev;
    const card = drawLuck();
    const partialP = meta.otype === 'Limit' && Math.random() < 0.3;
    const qtyNow = partialP ? meta.qty * (0.55 + Math.random() * 0.3) : meta.qty;

    const pos = {
      id: rid('PS', now()), sym: meta.sym, side: meta.side,
      qty: qtyNow, qtyTarget: meta.qty, entry, notional: entry * qtyNow,
      feeO: feeO * (qtyNow / meta.qty), margin: margin * (qtyNow / meta.qty),
      lev: meta.lev, at: now(),
      lucky: card.lucky, heavy: card.heavy, status: partialP ? 'Partial Filled' : 'Filled'
    };
    positions.unshift(pos);
    /* catat order tereksekusi (status Filled / Partial Filled) */
    orders.unshift({
      id: rid('ORD', pos.at), sym: pos.sym, side: pos.side, qty: pos.qty,
      entry: pos.entry, exit: null, exitNotional: 0,
      feeO: pos.feeO, feeC: 0, fee: pos.feeO, gross: 0, net: 0, roi: 0,
      status: pos.status, openedAt: pos.at, closedAt: null, lev: pos.lev, margin: pos.margin, posId: pos.id
    });
    seq++;
    save();
    feedPush({
      icon: 'exchange', title: sideTitle(pos.side) + ' Opened',
      message: sideTitle(pos.side) + ' ' + fmtQty(pos.qty) + ' ' + pos.sym + ' @ ' + F().price(pos.entry) +
        ' · Margin ' + F().usd(pos.margin, 2) + ' · ' + pos.lev + 'x' + (partialP ? ' · Partial' : '')
    });
    global.Toast.success(
      sideTitle(pos.side) + ' ' + fmtQty(pos.qty) + ' ' + pos.sym + ' @ ' + F().price(pos.entry) + ' terbuka.',
      'Order Filled');
    schedule();

    if (partialP) {
      setTimeout(() => {
        if (!positions.find((x) => x.id === pos.id)) return;
        const rest = pos.qtyTarget - pos.qty;
        pos.qty = pos.qtyTarget;
        pos.notional = pos.entry * pos.qty;
        pos.feeO = pos.entry * pos.qty * FEE_RATE;
        pos.margin = pos.notional / pos.lev;
        pos.status = 'Filled';
        const ord = orders.find((o) => o.posId === pos.id);
        if (ord) { ord.qty = pos.qty; ord.feeO = pos.feeO; ord.fee = pos.feeO; ord.margin = pos.margin; ord.status = 'Filled'; }
        save();
        global.Toast.info('Sisa ' + fmtQty(rest) + ' ' + pos.sym + ' tereksekusi penuh.', 'Filled');
        feedPush({ icon: 'check', title: 'Order Filled', message: 'Partial order ' + pos.sym + ' kini terisi penuh 100%.' });
        schedule();
      }, 1100 + Math.random() * 900);
    }
    registerExt();
  }
  function sideTitle(side) { return side === 'buy' ? 'Long' : 'Short'; }

  function closePosition(id) {
    const pos = positions.find((p) => p.id === id);
    if (!pos) return;
    const exitP = px(pos.sym);
    const exitNotional = exitP * pos.qty;
    const feeC = exitNotional * FEE_RATE;
    const dir = pos.side === 'buy' ? 1 : -1;
    const gross = (exitP - pos.entry) * pos.qty * dir;
    const net = gross - pos.feeO - feeC;
    const roi = pos.margin ? net / pos.margin * 100 : 0;

    positions = positions.filter((p) => p.id !== id);
    const ord = orders.find((o) => o.posId === id) || orders.find((o) => o.sym === pos.sym && o.exit == null && o.status !== 'Cancelled');
    const rec = ord || { id: rid('ORD', pos.at), sym: pos.sym, side: pos.side, openedAt: pos.at };
    Object.assign(rec, {
      qty: pos.qty, entry: pos.entry, exit: exitP, exitNotional,
      feeC, fee: pos.feeO + feeC, gross, net, roi,
      status: 'Closed', closedAt: now(), lev: pos.lev, margin: pos.margin, posId: pos.id
    });
    if (!ord) orders.unshift(rec);
    save();

    const win = net >= 0;
    global.Toast[win ? 'success' : 'error'](
      sideTitle(pos.side) + ' ' + fmtQty(pos.qty) + ' ' + pos.sym + ' ditutup @ ' + F().price(exitP) +
      ' · ' + (win ? 'Profit' : 'Loss') + ' ' + sgn(net) + F().usd(Math.abs(net), 2) + ' · ROI ' + sgn(roi) + Math.abs(roi).toFixed(2) + '%',
      win ? 'Position Closed · Profit' : 'Position Closed · Loss');
    feedPush({
      icon: win ? 'check' : 'alert', title: win ? 'Position Closed · +' + F().usd(net, 2) : 'Position Closed · −' + F().usd(Math.abs(net), 2),
      message: sideTitle(pos.side) + ' ' + fmtQty(pos.qty) + ' ' + pos.sym + ' · Exit ' + F().price(exitP) + ' · ROI ' + sgn(roi) + Math.abs(roi).toFixed(2) + '%'
    });
    snd(win ? 'profit' : 'loss');
    schedule();
    registerExt();
    return rec;
  }
  function closeAll() {
    positions.slice().forEach((p) => closePosition(p.id));
  }

  /* ---------------- handler submit (gantikan flow lama utk akun ini) ----------------
     Capture di level window: berjalan lebih dulu dari hook document milik modul
     lain, sehingga siklus order akun ini sepenuhnya dikelola modul ini (akun lain
     tetap memakai flow lama tanpa perbedaan). */
  function hookSubmit() {
    global.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('#ws-submit');
      if (!btn) return;
      if (route() !== 'trading') return;
      e.preventDefault();
      e.stopPropagation(); /* flow bawaan tetap utuh untuk akun lain */
      const amt = parseFloat((q('#ws-amount') || {}).value) || 0;
      if (!amt || amt <= 0) {
        global.Toast.error('Masukkan jumlah yang valid untuk melanjutkan order.');
        return;
      }
      const sc = currentSideSym();
      const lev = currentLev();
      const entryEst = px(sc.sym);
      const marginEst = entryEst * amt / lev + entryEst * amt * FEE_RATE;
      if (marginEst > usdtAvail() && sc.side === 'buy') {
        global.Toast.error('Margin tidak mencukupi. Kurangi jumlah atau leverage.', 'Insufficient Margin');
        return;
      }
      btn.classList.add('trsx-busy');
      const meta = { side: sc.side, sym: sc.sym, qty: amt, lev, otype: (q('.ord-type .chip.active') || { dataset: {} }).dataset.otype || 'Limit' };
      runOrderStages(meta, () => {
        btn.classList.remove('trsx-busy');
        openPosition(meta);
      });
    }, true);
  }

  /* ---------------- panel Open Positions & Order History ---------------- */
  function deskHtml() {
    return '<div class="trsx-grid" id="trsx-desk">' +
      '<section class="panel trsx-panel glow-edge">' +
      '<div class="panel-head"><div><h3 class="panel-title">' + D().icon('layers', 15) + ' Open Positions ' +
      '<span class="trsx-count" id="trsx-count">0</span></h3>' +
      '<div class="panel-sub">Live mark-to-market · P/L diperbarui setiap detik</div></div>' +
      '<div class="panel-actions">' +
      '<button class="trsx-snd chip ripple" id="trsx-mute" title="Suara">' + (muted ? SND_OFF : SND_ON) + '</button>' +
      '<button class="btn btn-ghost btn-xs ripple" id="trsx-closeall">Close All</button></div></div>' +
      '<div class="trsx-scroll" id="trsx-pos"></div>' +
      '</section>' +
      '<section class="panel trsx-panel">' +
      '<div class="panel-head"><div><h3 class="panel-title">' + D().icon('history', 15) + ' Order History</h3>' +
      '<div class="panel-sub">Seluruh eksekusi · tersimpan otomatis</div></div>' +
      '<div class="panel-actions"><span class="badge neutral" id="trsx-hcount">0 order</span></div></div>' +
      '<div class="trsx-scroll" id="trsx-hist"></div>' +
      '</section>' +
      '</div>';
  }

  function durTxt(from) {
    const s = Math.max(0, Math.floor((now() - from) / 1000));
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + String(s % 60).padStart(2, '0') + 's';
    if (s < 86400) return Math.floor(s / 3600) + 'h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + 'm';
    return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h';
  }

  let posSig = '';
  function renderPositions() {
    const box = q('#trsx-pos');
    if (!box) return;
    const sig = positions.map((p) => p.id + ':' + p.status).join('|');
    if (sig === posSig) return;
    posSig = sig;
    const cnt = q('#trsx-count');
    if (cnt) cnt.textContent = String(positions.length);
    if (!positions.length) {
      box.innerHTML = '<div class="empty-state">' + D().icon('layers', 30) + '<div>Belum ada posisi terbuka</div>' +
        '<div style="font-size:11.5px;margin-top:5px">Tekan Buy / Long atau Sell / Short untuk membuka posisi.</div></div>';
      return;
    }
    box.innerHTML = '<table class="tbl trsx-tbl"><thead><tr>' +
      ['Pair', 'Side', 'Entry', 'Current', 'P/L', 'ROI', 'Duration', 'Margin', 'Lev', ''].map((h, i) =>
        '<th' + (i >= 2 ? ' class="num"' : '') + '>' + h + '</th>').join('') +
      '</tr></thead><tbody>' +
      positions.map((p) => {
        return '<tr class="trsx-row" data-ps="' + p.id + '">' +
          '<td><b>' + esc(p.sym) + '<span style="color:var(--text-3);font-weight:600">/USDT</span></b></td>' +
          '<td class="center">' + (p.side === 'buy' ? '<span class="badge up">Long</span>' : '<span class="badge down">Short</span>') +
            (p.status === 'Partial Filled' ? ' <span class="badge neutral">Partial</span>' : '') + '</td>' +
          '<td class="num mono">' + F().price(p.entry) + '</td>' +
          '<td class="num mono trsx-cur" data-cur>' + F().price(px(p.sym)) + '</td>' +
          '<td class="num mono trsx-pnl" data-pnl>—</td>' +
          '<td class="num" data-roi>—</td>' +
          '<td class="num" data-dur style="color:var(--text-3);font-size:11.5px">' + durTxt(p.at) + '</td>' +
          '<td class="num mono">' + F().usd(p.margin, 2) + '</td>' +
          '<td class="num"><span class="badge gold">' + p.lev + 'x</span></td>' +
          '<td class="num"><button class="btn btn-ghost btn-xs ripple" data-close="' + p.id + '">Close</button></td>' +
          '</tr>';
      }).join('') + '</tbody></table>';
  }

  let histSig = '';
  function renderHistory() {
    const box = q('#trsx-hist');
    if (!box) return;
    const sig = orders.length + ':' + orders.slice(0, 40).map((o) => o.id + ':' + o.status + ':' + (o.exit || 0)).join('|');
    if (sig === histSig) return;
    histSig = sig;
    const cnt = q('#trsx-hcount');
    if (cnt) cnt.textContent = orders.length + ' order';
    if (!orders.length) {
      box.innerHTML = '<div class="empty-state">' + D().icon('history', 30) + '<div>Belum ada order tercatat</div></div>';
      return;
    }
    box.innerHTML = '<table class="tbl trsx-tbl"><thead><tr>' +
      ['Time', 'Pair', 'Side', 'Entry', 'Exit', 'Qty', 'Fee', 'P/L', 'ROI', 'Status'].map((h, i) =>
        '<th' + (i >= 3 && i <= 8 ? ' class="num"' : i === 9 ? ' class="center"' : '') + '>' + h + '</th>').join('') +
      '</tr></thead><tbody>' +
      orders.slice(0, 40).map((o) => {
        const pnl = o.exit == null ? '<span style="color:var(--text-3)">—</span>'
          : '<b class="mono ' + (o.net >= 0 ? 'up' : 'down') + '">' + sgn(o.net) + F().usd(Math.abs(o.net), 2) + '</b>';
        const roi = o.exit == null ? '<span style="color:var(--text-3)">—</span>'
          : '<span class="' + (o.roi >= 0 ? 'up' : 'down') + '" style="font-weight:700">' + sgn(o.roi) + Math.abs(o.roi).toFixed(2) + '%</span>';
        return '<tr class="' + (o._new ? 'trsx-row-new' : '') + '">' +
          '<td><span style="color:var(--text-3)">' + F().dateTime(o.openedAt) + '</span></td>' +
          '<td><b>' + esc(o.sym) + '<span style="color:var(--text-3);font-weight:600">/USDT</span></b></td>' +
          '<td class="center">' + (o.side === 'buy' ? '<span class="badge up">Long</span>' : '<span class="badge down">Short</span>') + '</td>' +
          '<td class="num mono">' + (o.entry ? F().price(o.entry) : '—') + '</td>' +
          '<td class="num mono">' + (o.exit ? F().price(o.exit) : '—') + '</td>' +
          '<td class="num mono">' + fmtQty(o.qty) + '</td>' +
          '<td class="num mono" style="color:var(--text-3)">' + F().usd(o.fee || 0, 2) + '</td>' +
          '<td class="num">' + pnl + '</td>' +
          '<td class="num">' + roi + '</td>' +
          '<td class="center">' + global.Widgets.txStatus(o.status) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table>';
    orders.forEach((o) => { delete o._new; });
  }

  /* repaint sel live tanpa re-render penuh */
  function liveRepaint() {
    if (route() !== 'trading') return;
    positions.forEach((p) => {
      const tr = q('tr[data-ps="' + p.id + '"]');
      if (!tr) return;
      const cur = px(p.sym);
      const dir = p.side === 'buy' ? 1 : -1;
      const gross = (cur - p.entry) * p.qty * dir;
      const est = gross - p.feeO - (cur * p.qty * FEE_RATE);
      const roi = p.margin ? est / p.margin * 100 : 0;
      const curEl = tr.querySelector('[data-cur]');
      const pnlEl = tr.querySelector('[data-pnl]');
      const roiEl = tr.querySelector('[data-roi]');
      if (curEl) {
        const prevN = parseFloat(curEl.dataset.n || '0');
        curEl.textContent = F().price(cur);
        if (prevN && prevN !== cur) {
          curEl.classList.remove('trsx-flash-up', 'trsx-flash-down');
          void curEl.offsetWidth;
          curEl.classList.add(cur > prevN ? 'trsx-flash-up' : 'trsx-flash-down');
        }
        curEl.dataset.n = cur;
      }
      if (pnlEl) {
        pnlEl.textContent = sgn(est) + F().usd(Math.abs(est), 2);
        pnlEl.classList.toggle('up', est >= 0);
        pnlEl.classList.toggle('down', est < 0);
      }
      if (roiEl) {
        roiEl.innerHTML = '<span class="' + (roi >= 0 ? 'up' : 'down') + '" style="font-weight:700">' + sgn(roi) + Math.abs(roi).toFixed(2) + '%</span>';
      }
    });
    patchAvail();
  }

  function tickDurations() {
    if (route() !== 'trading') return;
    positions.forEach((p) => {
      const tr = q('tr[data-ps="' + p.id + '"]');
      const el = tr && tr.querySelector('[data-dur]');
      if (el) el.textContent = durTxt(p.at);
    });
  }

  function patchAvail() {
    const el = q('#ws-avail');
    if (!el) return;
    el.textContent = F().usd(usdtAvail(), 2) + ' USDT';
  }

  function ensureDesk() {
    if (route() !== 'trading') return;
    const grid = q('#content .trade-grid');
    if (!grid) return;
    if (!q('#trsx-desk')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = deskHtml();
      const node = wrap.firstElementChild;
      grid.insertAdjacentElement('afterend', node);
      q('#trsx-mute', node).addEventListener('click', () => {
        muted = !muted;
        save();
        q('#trsx-mute', node).innerHTML = muted ? SND_OFF : SND_ON;
        global.Toast.info(muted ? 'Efek suara dimatikan.' : 'Efek suara diaktifkan.', 'Sound');
      });
      q('#trsx-closeall', node).addEventListener('click', () => {
        if (!positions.length) { global.Toast.info('Tidak ada posisi terbuka.', 'Close All'); return; }
        closeAll();
      });
      node.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('[data-close]');
        if (b) {
          b.disabled = true;
          b.innerHTML = '<span class="spinner"></span>';
          const id = b.dataset.close;
          setTimeout(() => closePosition(id), 650 + Math.random() * 650);
        }
      });
      renderPositions();
      renderHistory();
      patchAvail();
    }
  }

  /* ---------------- leverage selector (visual) ---------------- */
  function ensureLevUI() {
    const side = q('#content .t-side');
    if (!side || q('.trsx-lev', side)) return;
    const ordType = q('.ord-type', side);
    const lev = document.createElement('div');
    lev.className = 'trsx-lev';
    lev.innerHTML = '<span class="trsx-lev-label">Leverage</span>' +
      [1, 2, 3].map((n, i) => '<span class="chip' + (i === 0 ? ' active' : '') + '" data-lev="' + n + '">' + n + 'x</span>').join('') +
      '<span class="trsx-lev-note" id="trsx-margin-est"></span>';
    if (ordType && ordType.parentElement) ordType.insertAdjacentElement('afterend', lev);
    lev.addEventListener('click', (e) => {
      const c = e.target.closest('.chip');
      if (!c) return;
      qa('.chip', lev).forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      updateMarginEst();
    });
  }
  function updateMarginEst() {
    const el = q('#trsx-margin-est');
    if (!el) return;
    const amt = parseFloat((q('#ws-amount') || {}).value) || 0;
    const sc = currentSideSym();
    if (!amt) { el.textContent = ''; return; }
    const m = px(sc.sym) * amt / currentLev();
    el.textContent = 'Margin ≈ ' + F().usd(m, 2);
  }

  /* ---------------- overlay aset di halaman wallet/assets/portfolio ---------------- */
  function setHtml(el, html) { if (el && el.innerHTML !== html) el.innerHTML = html; }
  function setTxt(el, txt) { if (el && el.textContent !== txt) el.textContent = txt; }
  function patchAssetRows() {
    const r = route();
    if (['wallet', 'assets', 'portfolio'].indexOf(r) === -1) return;
    const deltas = bookDeltas();
    const touched = Object.keys(deltas.asset).filter((s) => Math.abs(deltas.asset[s]) > 1e-10);
    if (!touched.length && Math.abs(deltas.quote.usd) < 1e-9) return;
    const totalCrypto = (global.DashData.totals(TARGET).cryptoUsd) + deltas.quote.usd;
    qa('#content tr').forEach((tr) => {
      const nameEl = tr.querySelector('.coin-name');
      if (!nameEl) return;
      const sym = (nameEl.textContent || '').split('/')[0].trim();
      const tds = tr.children;
      if (!tds || tds.length < 3) return;
      const isWallet = r === 'wallet';
      const isAssets = r === 'assets';
      const isPortfolio = r === 'portfolio';
      if (sym === 'USDT') {
        const baseQ = (global.DashData.holdings(TARGET).find((h) => h.sym === 'USDT') || { qty: 0 }).qty;
        const nq = baseQ + deltas.quote.usd;
        if (isAssets) {
          /* Assets: Total | Available | In Orders | Price | Valuation */
          setHtml(tds[1], '<b class="mono">' + fmtQtyLong(nq) + '</b>');
          setHtml(tds[2], '<span class="mono">' + fmtQtyLong(nq * 0.92) + '</span>');
          setHtml(tds[5], '<b class="mono">' + F().usd(nq, 2) + '</b>');
        } else {
          setHtml(tds[1], '<span class="mono">' + fmtQtyLong(nq) + '</span>');
          setHtml(isPortfolio ? tds[6] : tds[2], '<b class="mono">' + F().usd(nq, 2) + '</b>');
        }
        return;
      }
      if (touched.indexOf(sym) === -1) return;
      const base = global.DashData.holdings(TARGET).find((h) => h.sym === sym);
      if (!base) return;
      const nq = base.qty + deltas.asset[sym];
      const val = nq * px(sym);
      const qtyCell = isPortfolio ? tds[2] : tds[1];
      const valCell = isPortfolio ? tds[6] : isAssets ? tds[5] : tds[2];
      const qtyTxt = isPortfolio ? fmtQtyPf(nq) : fmtQtyLong(nq);
      setHtml(qtyCell, (isAssets ? '<b class="mono">' : '<span class="mono">') + qtyTxt + (isAssets ? '</b>' : '</span>'));
      if (isAssets) setHtml(tds[2], '<span class="mono">' + fmtQtyLong(nq * 0.92) + '</span>');
      setHtml(valCell, '<b class="mono">' + F().usd(val, 2) + '</b>');
      if (isPortfolio && tds[7]) {
        const w = Math.max(0, Math.min(100, val / totalCrypto * 100));
        const bar = tds[7].querySelector('.progress i');
        const lbl = tds[7].querySelector('span');
        if (bar) { const s = Math.min(100, w * 3) + '%'; if (bar.style.width !== s) bar.style.width = s; }
        setTxt(lbl, w.toFixed(1) + '%');
      }
    });
  }
  function fmtQtyLong(v) {
    /* identik dengan formatter wallet/assets bawaan */
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return v % 1 ? v.toFixed(v < 1 ? 6 : 4) : String(v);
  }
  function fmtQtyPf(v) {
    /* identik dengan formatter Qty di Position Breakdown portfolio */
    return v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 1 }) : v.toFixed(4);
  }

  /* ---------------- baris modul di tab Trades halaman History ---------------- */
  function injectHistoryTab() {
    if (route() !== 'history') return;
    const chip = q('#hist-tabs .chip.active');
    if (!chip || chip.dataset.hist !== 'tr') return;
    const tbody = q('#hist-body .tbl tbody');
    if (!tbody) return;
    const done = orders.filter((o) => o.status === 'Closed' || o.status === 'Cancelled');
    const sig = 'trsx:' + done.length + ':' + (done[0] ? done[0].id : '-');
    if (tbody.dataset.trsxSig === sig) return;
    tbody.dataset.trsxSig = sig;
    qa('tr[data-trsx]', tbody).forEach((r) => r.remove());
    done.slice(0, 14).forEach((o) => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-trsx', '1');
      tr.innerHTML =
        '<td><span style="color:var(--text-3)">' + F().dateTime(o.openedAt) + '</span></td>' +
        '<td><b>' + esc(o.sym) + '/USDT</b></td>' +
        '<td class="center">' + global.Widgets.buySell(o.side === 'buy' ? 'Buy' : 'Sell') + '</td>' +
        '<td class="num"><span class="mono">' + (o.entry ? F().price(o.entry) : '—') + '</span></td>' +
        '<td class="num"><span class="mono">' + fmtQty(o.qty) + '</span></td>' +
        '<td class="num"><span class="mono">' + F().usd(o.exit ? o.exitNotional : o.entry * o.qty, 2) + '</span></td>' +
        '<td class="num"><span class="mono" style="color:var(--text-3)">' + F().usd(o.fee || 0, 2) + '</span></td>' +
        '<td class="center">' + global.Widgets.txStatus(o.status) + '</td>';
      tbody.appendChild(tr);
    });
  }

  /* ---------------- lifecycle ---------------- */
  let t = null;
  function schedule() {
    if (t) return;
    t = setTimeout(() => {
      t = null;
      ensureDesk();
      ensureLevUI();
      renderPositions();
      renderHistory();
      liveRepaint();
      patchAvail();
      patchAssetRows();
      injectHistoryTab();
      if (global.LiveMarket && route() === 'trading') global.LiveMarket.chartRedraw();
    }, 80);
  }

  function init() {
    if (global.__trsxBooted) return;
    global.__trsxBooted = 1;
    if (!global.SessionService || !global.StorageService || !global.LiveMarket) return;
    if (username() !== TARGET) return; /* akun lain: pasif total */
    load();
    registerExt();
    hookSubmit();
    global.LiveMarket.start(biasFor);
    global.LiveMarket.onStep(liveRepaint);
    setInterval(tickDurations, 1000);
    setInterval(() => { patchAssetRows(); }, 2400);
    hookAmountInputs();
    schedule();
    const content = q('#content');
    if (content) {
      const mo = new MutationObserver(schedule);
      mo.observe(content, { childList: true, subtree: true });
    }
  }

  function hookAmountInputs() {
    document.addEventListener('input', (e) => {
      if (e.target && (e.target.id === 'ws-amount' || e.target.id === 'ws-price')) updateMarginEst();
    });
  }

  global.TradeSim = {
    state() {
      return {
        positions: positions.map((p) => Object.assign({}, p)),
        orders: orders.map((o) => Object.assign({}, o)),
        muted
      };
    },
    usdtAvail,
    realizedUsd,
    closeAll,
    close: closePosition,
    debug: {
      /* utilitas uji: buka posisi programatis tanpa overlay UI */
      open(sym, side, qty, lev) {
        openPosition({ side, sym, qty, lev: lev || 1, otype: 'Market' });
        return positions[0] ? positions[0].id : null;
      },
      step(n) { global.LiveMarket.stepOnce(n); },
      winStats(n, steps) {
        /* urutan sekuensial seperti pemakaian nyata: buka → harga berjalan → tutup,
           sehingga steering per-posisi bekerja seperti pada akun aslinya */
        const res = [];
        for (let i = 0; i < n; i++) {
          const sym = ['BTC', 'ETH', 'SOL'][i % 3];
          global.TradeSim.debug.open(sym, i % 2 ? 'sell' : 'buy', 0.05 + (i % 5) * 0.02, 1 + (i % 3));
          global.LiveMarket.stepOnce(steps || 26);
          const r = closePosition(positions[0].id);
          if (r) res.push(r.net);
        }
        const wins = res.filter((x) => x > 0).length;
        return { n: res.length, wins, ratio: res.length ? wins / res.length : 0, nets: res };
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
