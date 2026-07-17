/* ============================================================
   AUREX — Balance Simulation Ledger (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   Buku besar overlay murni-tampilan. Saldo dasar SELALU dibaca
   dari tampilan yang sudah ada (DashData/DOM); modul hanya
   menambahkan delta transaksi overlay di atasnya:
     • Buy    → saldo IDR turun, order & riwayat bertambah
     • Sell   → saldo IDR naik, order & riwayat bertambah
     • Deposit→ saldo IDR naik, total balance naik
     • Withdraw (via WdSim) → saldo IDR turun, Pending→Completed
     • Transfer internal → tercatat, total tidak berubah
   Terpantul live di: stat Total Balance / Fiat Balance, hero
   Wallet (dan Portfolio Value di halaman Profile), riwayat
   History & Orders, plus Notification Center (Feed bawaan).
   Nilai DashData asli tidak pernah ditulis. Akun lain: pasif.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;

  const TARGET = 'astikaratukl';
  const RATE = 15850; /* USD ↔ IDR sesuai konvensi situs */

  let txs = [];
  let knownWdRefs = {};

  /* Basis tampilan DIBEKUKAN per sesi: dibaca SEKALI dari nilai yang
     pertama tampil (DashData tetap tidak disentuh), lalu seluruh
     overlay bergerak deterministik mengikuti ledger. Ini membuat
     contoh hitung pengguna selalu persis:
     saldo tampil − penarikan = saldo baru, tanpa selisih drift. */
  let usdBase = null;
  let idrBase = null;
  function takeUsdBase(el) {
    if (usdBase != null) return usdBase;
    const attr = parseFloat(el.dataset.count);
    usdBase = Number.isFinite(attr) && attr > 0
      ? attr
      : (parseFloat((el.textContent || '').replace(/[^0-9.]/g, '')) || 0);
    return usdBase;
  }
  function takeIdrBase(el) {
    if (idrBase != null) return idrBase;
    const attr = el.dataset ? parseFloat(el.dataset.count) : NaN;
    idrBase = Number.isFinite(attr) && attr > 0
      ? attr
      : (parseFloat((el.textContent || '').replace(/[^0-9]/g, '')) || 0);
    return idrBase;
  }

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function sKey() { return 'simtx.' + username(); }
  function save() { try { global.StorageService.set(sKey(), txs); } catch (e) {} }
  function load() {
    try { txs = global.StorageService.get(sKey(), []) || []; } catch (e) { txs = []; }
    txs.forEach((t) => { if (t.kind === 'withdraw' && t.ref) knownWdRefs[t.ref] = true; });
  }
  function feedPush(item) {
    try { global.Realtime.Feed.push(item); } catch (e) { /* noop */ }
  }
  function ymd(at) {
    const d = new Date(at);
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }

  /* ---------------- derived deltas ---------------- */
  /* Hook additif OPSIONAL: modul add-on lain (mis. meja trading)
     boleh mendaftarkan penyedia delta lewat global BalanceSimExt.
     Bila modul tsb dilepas, hook ini no-op dan perilaku modul
     persis seperti semula. */
  function extDelta() {
    try {
      const x = global.BalanceSimExt;
      if (x && typeof x.deltas === 'function') {
        const d = x.deltas() || {};
        return { idr: +d.idr || 0, usd: +d.usd || 0 };
      }
    } catch (e) { /* abaikan */ }
    return { idr: 0, usd: 0 };
  }
  function idrDelta() { return txs.reduce((s, t) => s + (t.idrDelta || 0), 0) + extDelta().idr; }
  function usdDelta() {
    return txs.reduce((s, t) => {
      if (t.kind === 'deposit') return s + (t.amountIdr || 0) / RATE;
      if (t.kind === 'withdraw') return s - (t.amountIdr || 0) / RATE;
      return s;
    }, 0) + extDelta().usd;
  }

  function addTx(tx) {
    tx.at = tx.at || Date.now();
    txs.unshift(tx);
    if (txs.length > 60) txs.pop();
    save();
    schedule();
  }

  /* ---------------- hooks: deposit / trade / transfer ---------------- */
  let lastFire = 0;
  function throttleFire() {
    const now = Date.now();
    if (now - lastFire < 700) return false;
    lastFire = now;
    return true;
  }

  function hookClicks() {
    document.addEventListener('click', (e) => {
      const dep = e.target.closest && e.target.closest('#dep-submit');
      if (dep) return onDeposit();
      const ws = e.target.closest && e.target.closest('#ws-submit');
      if (ws) return onTrade(ws);
      const tr = e.target.closest && e.target.closest('#tr-submit');
      if (tr) return onTransfer();
    }, true);
  }

  function onDeposit() {
    const amtEl = q('#dep-amt');
    const amt = amtEl ? parseInt((amtEl.value || '').replace(/[^0-9]/g, ''), 10) || 0 : 0;
    if (amt < 50000) return; /* validasi bawaan menolak */
    if (!throttleFire()) return;
    const method = (q('#sum-method') || {}).textContent || 'BCA';
    setTimeout(() => {
      const ref = 'DEP-' + ymd(Date.now()) + '-' + Math.floor(10000 + Math.random() * 89999);
      addTx({ kind: 'deposit', label: 'Bank Deposit', amountIdr: amt, idrDelta: amt, method: method.trim(), ref, status: 'Completed' });
      feedPush({
        icon: 'deposit', title: 'Deposit Credited',
        message: 'Deposit ' + F().idr(amt) + ' via ' + method.trim() + ' berhasil dikreditkan. Ref ' + ref
      });
    }, 1950); /* setelah animasi order bawaan selesai */
  }

  function onTrade(btn) {
    if (!throttleFire()) return;
    setTimeout(() => {
      const sym = (q('#ws-amt-sym') || {}).textContent || 'BTC';
      const amt = parseFloat((q('#ws-amount') || {}).value) || 0;
      if (!amt) return;
      let price = parseFloat((q('#ws-price') || {}).value) || 0;
      if (!price) {
        const last = (q('#ws-last') || {}).textContent || '0';
        price = parseFloat(last.replace(/[^0-9.]/g, '')) || 0;
      }
      const sideEl = q('.bsswitch [data-side].active');
      const side = sideEl ? sideEl.dataset.side : 'buy';
      const usdV = amt * price;
      const ref = 'ORD-' + ymd(Date.now()) + '-' + Math.floor(10000 + Math.random() * 89999);
      addTx({
        kind: side === 'buy' ? 'buy' : 'sell',
        label: 'Spot ' + (side === 'buy' ? 'Buy' : 'Sell'),
        asset: sym, qty: amt, price,
        usdValue: usdV,
        amountIdr: Math.round(usdV * RATE),
        idrDelta: side === 'buy' ? -Math.round(usdV * RATE) : Math.round(usdV * RATE),
        ref, status: 'Filled'
      });
      feedPush({
        icon: 'exchange', title: 'Spot ' + (side === 'buy' ? 'Buy' : 'Sell') + ' Filled',
        message: (side === 'buy' ? 'Buy' : 'Sell') + ' ' + amt + ' ' + sym + ' @ ' + price.toLocaleString('en-US') +
          ' USDT · Nilai ' + F().usd(usdV, 2) + ' · ' + ref
      });
    }, 1300);
  }

  function onTransfer() {
    const amt = parseFloat(((q('#tr-amt') || {}).value || '').replace(/,/g, '')) || 0;
    if (!amt) return;
    if (!throttleFire()) return;
    const from = q('#tr-from');
    const to = q('#tr-to');
    const sels = qa('#content select');
    const asset = (sels.length >= 3 ? sels[2].value : 'USDT');
    const fromLbl = from ? from.options[from.selectedIndex].text : 'Funding';
    const toLbl = to ? to.options[to.selectedIndex].text : 'Spot';
    setTimeout(() => {
      const ref = 'TRF-' + ymd(Date.now()) + '-' + Math.floor(10000 + Math.random() * 89999);
      addTx({
        kind: 'transfer', label: 'Internal Transfer', asset, qty: amt,
        amountIdr: 0, idrDelta: 0, ref, status: 'Completed',
        note: fromLbl + ' → ' + toLbl
      });
      feedPush({
        icon: 'swap', title: 'Internal Transfer',
        message: amt.toLocaleString('en-US') + ' ' + asset + ' · ' + fromLbl + ' → ' + toLbl + ' · Instant · ' + ref
      });
    }, 1200);
  }

  /* ---------------- withdraw bridge (data dari modul WdSim) ---------------- */
  function pollWithdrawals() {
    if (!global.WdSim || typeof global.WdSim.records !== 'function') return;
    const recs = global.WdSim.records();
    let changed = false;
    recs.forEach((r) => {
      if (!knownWdRefs[r.id]) {
        knownWdRefs[r.id] = true;
        txs.unshift({
          kind: 'withdraw', label: 'Bank Withdrawal', method: r.method, dest: r.acc,
          amountIdr: r.amount, idrDelta: -r.amount, ref: r.id,
          status: r.completed ? 'Completed' : 'Pending', at: r.at
        });
        changed = true;
      } else {
        const t = txs.find((x) => x.ref === r.id);
        if (t && r.completed && t.status !== 'Completed') {
          t.status = 'Completed';
          changed = true;
        }
      }
    });
    if (changed) {
      if (txs.length > 60) txs = txs.slice(0, 60);
      save();
      schedule();
    }
  }

  /* ---------------- patch tampilan saldo ---------------- */
  /* Hook additif OPSIONAL: modul add-on lain (mis. modul bahasa/
     mata uang) boleh mendaftarkan provider global.BalanceSimDisplay
     .idrOverride() → { base } untuk mengalihkan DASAR tampilan saldo
     utama (mis. mode IDR). Bila modul tsb dilepas, hook bernilai null
     dan perilaku persis seperti semula. */
  function idrOverride() {
    try {
      const o = global.BalanceSimDisplay;
      if (o && typeof o.idrOverride === 'function') {
        const v = o.idrOverride();
        if (v && typeof v.base === 'number') return v;
      }
    } catch (e) { /* abaikan */ }
    return null;
  }
  function writeIfChanged(el, txt) {
    if (el.textContent !== txt) {
      el.textContent = txt;
      el.classList.remove('sim-num-pulse');
      void el.offsetWidth;
      el.classList.add('sim-num-pulse');
    }
  }

  function patchUsd(el) {
    const ov = idrOverride();
    if (ov) {
      const nv = ov.base + idrDelta();
      el.dataset.count = String(nv / RATE); /* setara USD untuk baris ≈ */
      if (global.StorageService.get('bal.hidden', false) && el.id === 'wh-total') return;
      writeIfChanged(el, F().idr(Math.round(nv)));
      return;
    }
    const nv = takeUsdBase(el) + usdDelta();
    el.dataset.count = String(nv);
    if (global.StorageService.get('bal.hidden', false) && el.id === 'wh-total') return;
    writeIfChanged(el, F().usd(nv, 2));
  }
  function patchIdr(el) {
    const ov = idrOverride();
    writeIfChanged(el, F().idr(Math.round((ov ? ov.base : takeIdrBase(el)) + idrDelta())));
  }

  function patchBalances() {
    const content = q('#content');
    if (!content) return;

    /* Total Balance (USD) — hero wallet & profile, stat card overview */
    qa('.wh-total[data-count]', content).forEach(patchUsd);
    qa('.stat-card', content).forEach((card) => {
      const lbl = card.querySelector('.stat-label');
      const val = card.querySelector('[data-count]');
      if (!lbl || !val) return;
      const t = lbl.textContent.trim();
      /* klasifikasi label stat — hook opsional agar tetap dikenali
         ketika antarmuka diterjemahkan modul bahasa */
      let cls = t === 'Total Balance' ? 'usd' : t === 'Fiat Balance' ? 'idr' : null;
      if (!cls) {
        try {
          const o = global.BalanceSimDisplay;
          if (o && typeof o.classifyStat === 'function') cls = o.classifyStat(t) || null;
        } catch (e) { /* abaikan */ }
      }
      if (cls === 'usd') patchUsd(val);
      else if (cls === 'idr') {
        const ov = idrOverride();
        const nv = Math.round((ov ? ov.base : takeIdrBase(val)) + idrDelta());
        val.dataset.count = String(nv);
        writeIfChanged(val, F().idr(nv));
      }
    });

    /* hero wallet → baris ≈ IDR di bawah #wh-total
       (mode IDR: baris ≈ menampilkan setara USD agar tetap informatif) */
    const wh = q('#wh-total', content);
    if (wh && wh.dataset.count) {
      const wrap = wh.parentElement && wh.parentElement.parentElement;
      const idrSpan = wrap ? qa('span', wrap).find((s) => s.textContent.indexOf('≈') === 0) : null;
      if (idrSpan) {
        const ov = idrOverride();
        if (ov) writeIfChanged(idrSpan, '≈ ' + F().usd(parseFloat(wh.dataset.count), 2));
        else writeIfChanged(idrSpan, '≈ ' + F().idr(Math.round(parseFloat(wh.dataset.count) * RATE)));
      }
    }

    /* wallet → panel Fiat Balances → baris IDR
       (judul panel ikut terjemahan modul bahasa bila aktif) */
    const fiatTitles = ['Fiat Balances'];
    try {
      const o = global.BalanceSimDisplay;
      if (o && Array.isArray(o.fiatTitles)) fiatTitles.push.apply(fiatTitles, o.fiatTitles);
    } catch (e) { /* abaikan */ }
    const fiatPanel = qa('.panel', content).find((p) => {
      const t = p.querySelector('.panel-title');
      return t && fiatTitles.indexOf(t.textContent.trim()) !== -1;
    });
    if (fiatPanel) {
      qa('div', fiatPanel).forEach((row) => {
        const b = row.children && row.children.length === 3 ? row.querySelector('b.mono') : null;
        if (!b) return;
        const head = row.children[1] ? row.children[1].textContent : '';
        if (head.indexOf('IDR') === 0) patchIdr(b);
      });
    }

    /* withdraw step-2 (WdSim) → Saldo Tersedia */
    qa('.ord-summary span', content).forEach((sp) => {
      if (sp.textContent.trim() !== 'Saldo Tersedia (IDR)') return;
      const b = sp.parentElement && sp.parentElement.querySelector('b');
      if (b) patchIdr(b);
    });
  }

  /* ---------------- injeksi riwayat ---------------- */
  function fmtPrice(p) { return p >= 1 ? p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(p); }

  function histRows(tab) {
    const list = [];
    txs.forEach((t) => {
      if (tab === 'wd' && t.kind === 'withdraw') {
        list.push([
          '<span style="color:var(--text-3)">' + F().dateTime(t.at) + '</span>',
          '<span class="badge gold">Withdrawal</span>',
          t.method + (t.dest ? ' ' + t.dest : ''),
          '<b class="mono">' + F().idr(t.amountIdr) + '</b>',
          '<span class="mono" style="color:var(--text-3);font-size:11.5px">' + t.ref + '</span>',
          global.Widgets.txStatus(t.status)
        ].join(''));
      } else if (tab === 'dep' && t.kind === 'deposit') {
        list.push([
          '<span style="color:var(--text-3)">' + F().dateTime(t.at) + '</span>',
          '<span class="badge blue">Deposit</span>',
          t.method || 'Bank Transfer',
          '<b class="mono">' + F().idr(t.amountIdr) + '</b>',
          '<span class="mono" style="color:var(--text-3);font-size:11.5px">' + t.ref + '</span>',
          global.Widgets.txStatus(t.status)
        ].join(''));
      } else if (tab === 'tr' && (t.kind === 'buy' || t.kind === 'sell')) {
        const usdV = t.usdValue || 0;
        list.push([
          '<span style="color:var(--text-3)">' + F().dateTime(t.at) + '</span>',
          '<b>' + t.asset + '/USDT</b>',
          global.Widgets.buySell(t.kind === 'buy' ? 'Buy' : 'Sell'),
          '<span class="mono">' + fmtPrice(t.price) + '</span>',
          '<span class="mono">' + t.qty + '</span>',
          '<span class="mono">' + F().usd(usdV, 2) + '</span>',
          '<span class="mono" style="color:var(--text-3)">' + F().usd(usdV * 0.0002, 2) + '</span>',
          global.Widgets.txStatus('Filled')
        ].join(''));
      }
    });
    return list;
  }

  function injectHistory() {
    const body = q('#hist-body');
    if (!body) return;
    const tbody = body.querySelector('.tbl tbody');
    if (!tbody) return;
    const chip = q('#hist-tabs .chip.active');
    const tab = chip ? chip.dataset.hist : 'dep';
    const rows = histRows(tab);
    const sig = tab + ':' + rows.map((r) => r.length).join(',') + ':' + rows.join('').length + ':' + txs.filter((t) => t.status === 'Pending').length;
    if (tbody.dataset.simSig === sig) return;
    tbody.dataset.simSig = sig;
    qa('tr[data-simtx]', tbody).forEach((r) => r.remove());
    rows.slice(0, 8).forEach((cells, i) => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-simtx', '1');
      tr.innerHTML = cells;
      tbody.insertBefore(tr, tbody.children[i] || null);
    });
  }

  function injectOrders() {
    const route = (location.hash || '').replace(/^#\//, '').split('?')[0];
    if (route !== 'orders') return;
    const content = q('#content');
    if (!content) return;
    const tbody = content.querySelector('.tbl tbody');
    if (!tbody) return;
    const rows = txs.filter((t) => t.kind === 'buy' || t.kind === 'sell')
      .map((t) => [
        '<span style="color:var(--text-3)">' + F().dateTime(t.at) + '</span>',
        '<span class="badge blue">Spot</span>',
        '<b>' + t.asset + '/USDT</b>',
        '<span class="badge neutral">Market</span>',
        global.Widgets.buySell(t.kind === 'buy' ? 'Buy' : 'Sell'),
        '<span class="mono">' + fmtPrice(t.price) + '</span>',
        '<span class="mono">' + F().usd(t.usdValue || 0, 2) + '</span>',
        global.Widgets.txStatus('Filled')
      ].join(''));
    const sig = 'ord:' + rows.length + ':' + rows.join('').length;
    if (tbody.dataset.simSig === sig) return;
    tbody.dataset.simSig = sig;
    qa('tr[data-simtx]', tbody).forEach((r) => r.remove());
    rows.slice(0, 6).forEach((cells, i) => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-simtx', '1');
      tr.innerHTML = cells;
      tbody.insertBefore(tr, tbody.children[i] || null);
    });
  }

  /* ---------------- scheduler ---------------- */
  let t = null;
  function schedule() {
    if (t) return;
    t = setTimeout(() => {
      t = null;
      patchBalances();
      injectHistory();
      injectOrders();
    }, 110);
  }

  function init() {
    if (!global.SessionService || !global.StorageService) return;
    if (username() !== TARGET) return; /* akun lain: pasif total */
    load();
    hookClicks();
    pollWithdrawals();
    schedule();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(() => {
      pollWithdrawals();
      schedule();
    }, 2500);
  }

  global.BalanceSim = {
    txs() { return txs.map((x) => Object.assign({}, x)); },
    idrDelta, usdDelta,
    /* Hook additif OPSIONAL: modul add-on lain (mis. meja deposit)
       boleh menulis entri ledger lewat API ini sehingga mengalir ke
       SATU sumber data tampilan. Bila modul tsb dilepas, API tetap
       ada dan perilaku modul persis seperti semula. */
    record(tx) {
      if (!tx || typeof tx !== 'object' || !tx.kind) return null;
      addTx(Object.assign({ at: Date.now(), status: 'Completed' }, tx));
      return tx;
    },
    refresh: schedule
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
