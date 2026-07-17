/* ============================================================
   AUREX — Historical Activity Layer (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   Menampilkan dataset HistGen (2017 → sekarang) ke antarmuka
   yang SUDAH ADA tanpa mengubah file/sistem lama:
   • Transaction History → baris historis digabung kronologis
     dengan baris bawaan (filter Deposits / Withdrawals /
     Trades / Rewards / Referrals tetap akurat per kategori).
   • Baris fiat bawaan untuk akun ini dinormalkan ke rekening
     satu-satunya yang terdaftar: BCA •••• ••3974.
   • Recent Activity (Overview), Wallet Activity (Wallet),
     Portfolio Activity (Portfolio), Notification Center.
   • Detail drawer mewah per transaksi (hash blockchain penuh,
     kartu rekening BCA, fee, salinan referensi 1-klik).
   Akun lain: modul pasif total.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;

  const TARGET = 'astikaratukl';
  const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const X_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  const COPY_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg>';

  let DATA = [];
  let curTab = null;

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  const route = () => (location.hash || '#/overview').replace(/^#\//, '').split('?')[0] || 'overview';
  const esc = (s) => D().escapeHtml(String(s == null ? '' : s));

  /* ---------------- Notification Center (riwayat lampau) ---------------- */
  function mergeFeed() {
    const Feed = global.Realtime && global.Realtime.Feed;
    if (!Feed) return;
    const byRef = {};
    DATA.forEach((e) => { byRef[e.ref] = e; });
    const picks = [];
    const firstOf = (tab, cat) => DATA.find((e) => e.tab === tab && (!cat || e.cat === cat));
    const d = firstOf('dep', 'Deposit IDR');
    if (d) picks.push({ icon: 'deposit', title: 'Deposit Credited', message: 'Deposit ' + F().idr(d.amountIdr) + ' via BCA berhasil dikreditkan. Ref ' + d.ref, at: d.at, hsxRef: d.ref });
    const r1 = firstOf('rw', 'Staking Reward');
    if (r1) picks.push({ icon: 'sprout', title: 'Staking Reward', message: r1.amount + ' dikreditkan ke Earn Wallet. Ref ' + r1.ref, at: r1.at, hsxRef: r1.ref });
    const r2 = firstOf('rw', 'VIP Cashback');
    if (r2) picks.push({ icon: 'crown', title: 'VIP Cashback', message: 'Cashback VIP Diamond ' + r2.amount + ' telah dikreditkan. Ref ' + r2.ref, at: r2.at, hsxRef: r2.ref });
    const f = firstOf('rf');
    if (f) picks.push({ icon: 'share', title: 'Referral Commission', message: 'Komisi referal ' + F().usd(f.commission, 2) + ' dari ' + f.name + ' diterima.', at: f.at, hsxRef: f.ref });
    const s = firstOf('sec');
    if (s) picks.push({ icon: 'fingerprint', title: s.cat, message: s.note + '.', at: s.at, hsxRef: s.ref });
    let added = false;
    picks.forEach((p) => {
      if (!Feed.items.some((i) => i.hsxRef === p.hsxRef)) {
        Feed.items.push(Object.assign({ unread: false }, p));
        added = true;
      }
    });
    if (added) Feed.items.sort((a, b) => (b.at || 0) - (a.at || 0));
  }

  /* ---------------- util tabel ---------------- */
  function parseCellTime(tr) {
    const cell = tr.children[0];
    if (!cell) return 0;
    const m = cell.textContent.trim().match(/^(\d{2})\s([A-Za-z]{3})\s(\d{4}),\s(\d{2}):(\d{2})$/);
    if (!m) return 0;
    return new Date(+m[3], MONTHS[m[2]] || 0, +m[1], +m[4], +m[5]).getTime();
  }
  const CELL_TIME = (at) => '<span style="color:var(--text-3)">' + F().dateTime(at) + '</span>';
  const CELL_REF = (ref) => '<span class="mono" style="color:var(--text-3);font-size:11.5px">' + ref + '</span>';
  const CELL_AMT = (txt) => '<b class="mono">' + txt + '</b>';

  function rowCells(e) {
    const W = global.Widgets;
    if (e.tab === 'dep') {
      const badge = e.cat === 'Transfer In' ? 'neutral' : 'blue';
      const type = e.cat === 'Deposit IDR' ? 'Deposit IDR' : e.cat === 'Bank Settlement' ? 'Bank Settlement'
        : e.cat === 'Transfer In' ? 'Transfer In' : e.cat;
      const method = e.bank ? 'BCA' : (e.method || '');
      const amt = e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || (e.qty + ' ' + e.sym));
      const ref = e.tx ? F().maskMiddle(e.tx, 10, 8) : e.ref;
      return [CELL_TIME(e.at), '<span class="badge ' + badge + '">' + type + '</span>', esc(method), CELL_AMT(amt), CELL_REF(ref), W.txStatus(e.status)];
    }
    if (e.tab === 'wd') {
      const badge = e.cat === 'Transfer Out' ? 'neutral' : 'gold';
      const type = e.cat === 'Withdraw IDR' ? 'Withdraw IDR' : e.cat === 'Transfer Out' ? 'Transfer Out' : e.cat;
      const dest = e.bank ? 'BCA ' + e.bankMask : (e.tx ? esc(e.method) + ' · ' + F().maskMiddle(e.tx, 8, 6) : esc(e.method || ''));
      const amt = e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || (e.qty + ' ' + e.sym));
      const ref = e.tx ? F().maskMiddle(e.tx, 10, 8) : e.ref;
      return [CELL_TIME(e.at), '<span class="badge ' + badge + '">' + type + '</span>', dest, CELL_AMT(amt), CELL_REF(ref), W.txStatus(e.status)];
    }
    if (e.tab === 'tr') {
      return [CELL_TIME(e.at), '<b>' + esc(e.pair) + '</b>', W.buySell(e.side),
        '<span class="mono">' + esc(e.price) + '</span>', '<span class="mono">' + esc(e.qty) + '</span>',
        '<span class="mono">' + F().usd(e.usd, 2) + '</span>',
        '<span class="mono" style="color:var(--text-3)">' + F().usd(e.fee || 0, 2) + '</span>', W.txStatus(e.status)];
    }
    if (e.tab === 'rw') {
      return [CELL_TIME(e.at),
        '<span style="display:inline-flex;align-items:center;gap:8px">' + D().icon(e.icon || 'gift', 14) + ' ' + esc(e.cat) + '</span>',
        '<b class="mono up">' + esc(e.amount) + '</b>',
        '<span class="mono">' + F().usd(e.usd, 2) + '</span>'];
    }
    /* rf */
    return [CELL_TIME(e.at),
      '<div style="display:flex;align-items:center;gap:8px">' + D().initialsAvatar(e.name, 26) + '<b>' + esc(e.name) + '</b></div>',
      esc(e.country), '<span class="badge neutral">' + e.tier + '</span>',
      '<span class="mono">' + F().usd(e.vol, 0) + '</span>',
      '<b class="mono up">' + F().usd(e.commission, 2) + '</b>', W.txStatus(e.status)];
  }

  function skeletonRows(cols) {
    let html = '';
    const widths = ['w70', 'w55', 'w40', 'w65', 'w30', 'w50'];
    for (let i = 0; i < 6; i++) {
      html += '<tr class="hsx-skrow"><td colspan="' + cols + '"><div class="hsx-sk ' + widths[i % widths.length] + '"></div></td></tr>';
    }
    return html;
  }
  const TAB_COLS = { dep: 6, wd: 6, tr: 8, rw: 4, rf: 7 };

  /* ---------------- normalisasi rekening fiat (akun ini: hanya BCA) ---------------- */
  function normalizeBankCells(tbody, tab) {
    if (tab !== 'dep' && tab !== 'wd') return;
    qa('tr', tbody).forEach((tr) => {
      if (tr.dataset.hsxBank || tr.dataset.hsx || tr.dataset.simtx || tr.classList.contains('hsx-skrow')) return;
      const typeCell = tr.children[1];
      const methodCell = tr.children[2];
      if (!typeCell || !methodCell) return;
      if (/Fiat/.test(typeCell.textContent)) {
        methodCell.textContent = tab === 'dep' ? 'BCA' : 'BCA •••• ••3974 · ASTIKA INTAN RUWENA';
        tr.dataset.hsxBank = '1';
      }
    });
  }

  /* ---------------- penggabungan kronologis ---------------- */
  function injectRows(tbody, tab) {
    qa('tr.hsx-skrow', tbody).forEach((r) => r.remove());
    qa('tr[data-hsx]', tbody).forEach((r) => r.remove());

    normalizeBankCells(tbody, tab);

    const mine = DATA.filter((e) => e.tab === tab).map((e) => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-hsx', '1');
      tr.setAttribute('data-hsx-idx', String(e.idx));
      tr.className = 'hsx-fade ripple';
      tr.style.cursor = 'pointer';
      tr.innerHTML = rowCells(e).map((c) => '<td>' + c + '</td>').join('');
      return { tr, ts: e.at };
    });

    const existing = qa('tr', tbody)
      .filter((tr) => !tr.dataset.simtx)
      .map((tr) => ({ tr, ts: parseCellTime(tr) }));

    const merged = existing.concat(mine).sort((a, b) => b.ts - a.ts);
    let order = 0;
    merged.forEach((m) => {
      tbody.appendChild(m.tr);
      if (m.tr.dataset.hsx) { m.tr.style.animationDelay = Math.min(order * 26, 380) + 'ms'; }
      order++;
    });
    tbody.dataset.hsxSig = tab + ':' + existing.length + ':' + (existing[0] ? existing[0].ts : 0);
  }

  function syncTabs() {
    const body = q('#hist-body');
    if (!body) return;
    const tbody = body.querySelector('.tbl tbody');
    if (!tbody) return;
    const chip = q('#hist-tabs .chip.active');
    const tab = chip ? chip.dataset.hist : 'dep';

    /* saat ganti filter: skeleton shimmer singkat lalu baris masuk */
    if (curTab !== tab || tbody.dataset.hsxPending === tab) {
      if (tbody.dataset.hsxPending !== tab) {
        tbody.dataset.hsxPending = tab;
        qa('tr[data-hsx]', tbody).forEach((r) => r.remove());
        tbody.insertAdjacentHTML('beforeend', skeletonRows(TAB_COLS[tab] || 6));
        setTimeout(() => {
          const tb = q('#hist-body .tbl tbody');
          if (!tb) return;
          delete tb.dataset.hsxPending;
          const chipNow = q('#hist-tabs .chip.active');
          const tabNow = chipNow ? chipNow.dataset.hist : 'dep';
          if (tabNow !== tab) return; /* pengguna sudah pindah filter */
          curTab = tab;
          injectRows(tb, tab);
        }, 240);
        return;
      }
      return; /* masih fase skeleton */
    }

    const builtIns = qa('tr', tbody).filter((tr) => !tr.dataset.hsx && !tr.dataset.simtx && !tr.classList.contains('hsx-skrow'));
    const sig = tab + ':' + builtIns.length + ':' + (builtIns[0] ? parseCellTime(builtIns[0]) : 0);
    if (tbody.dataset.hsxSig === sig) return;
    injectRows(tbody, tab);
  }

  /* ---------------- panel aktivitas per halaman ---------------- */
  const ICON_META = {
    dep: ['deposit', 't-dep'], wd: ['withdraw', 't-wd'], tr: ['exchange', 't-tr'],
    rw: ['gift', 't-rw'], rf: ['people', 't-rf'], sec: ['shield', 't-sec']
  };
  function feedAmount(e) {
    if (e.tab === 'dep') return '<b class="up">+' + (e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || e.qty + ' ' + e.sym)) + '</b>';
    if (e.tab === 'wd') return '<b class="dn-gold">−' + (e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || e.qty + ' ' + e.sym)) + '</b>';
    if (e.tab === 'rw') return '<b class="up">' + esc(e.amount) + '</b>';
    if (e.tab === 'rf') return '<b class="up">+' + F().usd(e.commission, 2) + '</b>';
    if (e.tab === 'tr') return '<b>' + F().usd(e.usd, 2) + '</b>';
    return '<b>' + esc(e.cat) + '</b>';
  }
  function feedLabel(e) {
    if (e.tab === 'tr') return esc(e.pair) + ' · ' + esc(e.cat);
    if (e.tab === 'rf') return esc(e.name) + ' · Referral ' + e.tier;
    if (e.bank) return esc(e.cat) + ' · BCA';
    if (e.sym) return esc(e.cat) + ' · ' + esc(e.method);
    return esc(e.cat);
  }
  function feedSub(e) {
    const st = e.status === 'Completed' || e.status === 'Filled' ? e.status : '<b>' + e.status + '</b>';
    return F().timeAgo(e.at) + ' · ' + st;
  }
  function feedRow(e) {
    const meta = ICON_META[e.tab] || ICON_META.sec;
    return '<div class="hsx-row ripple" data-hsx-idx="' + e.idx + '">' +
      '<div class="hsx-ic ' + meta[1] + '">' + D().icon(e.icon || meta[0], 15) + '</div>' +
      '<div class="hsx-mid"><div class="hsx-t">' + feedAmount(e) + '<span>' + feedLabel(e) + '</span></div>' +
      '<div class="hsx-s">' + feedSub(e) + '</div></div>' +
      global.Widgets.txStatus(e.status) +
      '</div>';
  }
  function pickFeed(tabs, n) {
    const got = [];
    const seenCat = {};
    DATA.forEach((e) => {
      if (got.length >= n) return;
      if (tabs.indexOf(e.tab) === -1) return;
      seenCat[e.cat] = (seenCat[e.cat] || 0) + 1;
      if (seenCat[e.cat] > 2) return;
      got.push(e);
    });
    return got;
  }
  function activityPanel(id, title, icon, sub, tabs, n) {
    const rows = pickFeed(tabs, n);
    return '<div class="mt hsx-in" id="' + id + '">' +
      global.Widgets.panel({
        title, icon, sub,
        actions: '<button class="btn btn-ghost btn-xs ripple" data-go="history">' + D().icon('history', 12) + ' Full History</button>',
        body: '<div class="hsx-feed">' + rows.map(feedRow).join('') + '</div>'
      }) + '</div>';
  }
  function ensurePanel(id, anchorSel, after, html) {
    const content = q('#content');
    if (!content) return;
    const existing = q('#' + id, content);
    const sig = String(html.length);
    if (existing) { if (existing.dataset.sig === sig) return; existing.remove(); }
    const anchor = after === 'end' ? content : q(anchorSel, content);
    if (!anchor) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const node = wrap.firstElementChild;
    node.dataset.sig = sig;
    if (after === 'end') content.appendChild(node);
    else anchor.insertAdjacentElement('afterend', node);
  }

  function syncPanels() {
    const r = route();
    if (r === 'overview') {
      ensurePanel('hsx-recent', '.stat-grid', 'after',
        activityPanel('hsx-recent', 'Recent Activity', 'history', 'Aktivitas akun terbaru · tersinkron lintas perangkat', ['dep', 'wd', 'tr', 'rw', 'rf', 'sec'], 6));
    } else if (r === 'wallet') {
      ensurePanel('hsx-wactivity', '.grid-23', 'after',
        activityPanel('hsx-wactivity', 'Wallet Activity', 'wallet', 'Pergerakan dana terbaru · semua kanal', ['dep', 'wd'], 5));
    } else if (r === 'portfolio') {
      ensurePanel('hsx-pactivity', null, 'end',
        activityPanel('hsx-pactivity', 'Portfolio Activity', 'pie', 'Aktivitas portofolio · trading & reward', ['tr', 'rw'], 5));
    }
  }

  /* ---------------- detail drawer ---------------- */
  function copyText(text, label) {
    const done = () => global.Toast.success((label || 'Teks') + ' disalin ke clipboard.', 'Clipboard');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
        return;
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      done();
    } catch (e) { done(); }
  }

  function kv(k, vHtml) { return '<div class="hsx-kv hsx-fade"><span class="hsx-k">' + k + '</span><span class="hsx-v">' + vHtml + '</span></div>'; }
  function copyBtn(val, label) {
    return '<button class="hsx-copy" data-copy="' + esc(val) + '" data-label="' + esc(label) + '" title="Salin">' + COPY_SVG + '</button>';
  }

  function drawerContent(e) {
    const meta = ICON_META[e.tab] || ICON_META.sec;
    const stPending = e.status === 'Pending' || e.status === 'Processing';
    let amtHero, amtSub = '';
    if (e.tab === 'dep') { amtHero = '+' + (e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || e.qty + ' ' + e.sym)); amtSub = F().usd(e.usd, 2); }
    else if (e.tab === 'wd') { amtHero = '−' + (e.amountIdr ? F().idr(e.amountIdr) : (e.qtyText || e.qty + ' ' + e.sym)); amtSub = F().usd(e.usd, 2); }
    else if (e.tab === 'rw') { amtHero = e.amount; amtSub = F().usd(e.usd, 2); }
    else if (e.tab === 'rf') { amtHero = '+' + F().usd(e.commission, 2); amtSub = 'Volume ' + F().usd(e.vol, 0); }
    else if (e.tab === 'tr') {
      amtHero = e.convert ? (esc(e.qtyFrom) + ' → ' + esc(e.qtyTo)) : (esc(e.qty) + ' ' + esc((e.pair || '').split('/')[0]));
      amtSub = F().usd(e.usd, 2);
    }
    else { amtHero = ''; amtSub = ''; }

    const rows = [];
    rows.push(kv('Transaction ID', '<span class="mono">' + e.ref + '</span>' + copyBtn(e.ref, 'Referensi')));
    rows.push(kv('Waktu', F().dateTime(e.at) + ' <span style="color:var(--text-3)">· ' + F().timeAgo(e.at) + '</span>'));
    rows.push(kv('Jenis Aktivitas', esc(e.cat)));
    if (e.tab === 'tr' && !e.convert) {
      rows.push(kv('Pair · Side', esc(e.pair) + ' · ' + global.Widgets.buySell(e.side)));
      rows.push(kv('Harga Eksekusi', '<span class="mono">' + esc(e.price) + '</span>'));
      const feePct = e.usd ? (e.fee || 0) / e.usd * 100 : 0;
      rows.push(kv('Fee', '<span class="mono">' + F().usd(e.fee || 0, 2) + '</span> (' + (feePct < 0.01 ? feePct.toFixed(3) : feePct.toFixed(2)) + '%)'));
    }
    if (e.convert) rows.push(kv('Konversi', esc(e.qtyFrom) + ' → ' + esc(e.qtyTo) + ' <span class="badge up">Bebas Fee</span>'));
    if (e.sym) rows.push(kv('Jaringan', esc(e.method)));
    if (e.tx) rows.push(kv('Blockchain Hash', '<span class="mono hsx-hash">' + e.tx + '</span>' + copyBtn(e.tx, 'Hash transaksi')));
    if (e.bank) {
      rows.push(
        '<div class="hsx-bankcard hsx-fade">' +
        '<div class="hsx-blogo">BCA</div>' +
        '<div class="hsx-bmeta"><div class="hsx-bname">' + e.owner + ' ' + D().icon('verified', 12) + '</div>' +
        '<div class="hsx-bnum mono">' + e.bankMask + ' · Bank Central Asia · Registered Account</div></div>' +
        '<span class="hsx-badge-ver">' + D().icon('check', 10) + ' Verified</span>' +
        '</div>');
    }
    if (e.internal) rows.push(kv('Jalur', esc(e.method) + ' <span class="badge blue">Internal · Instant</span>'));
    if (e.tab === 'rw') rows.push(kv('Program', esc(e.cat) + ' · dikreditkan otomatis'));
    if (e.tab === 'rf') {
      rows.push(kv('Pengguna Referal', esc(e.name) + ' · ' + esc(e.country)));
      rows.push(kv('Tier · Volume', e.tier + ' · ' + '<span class="mono">' + F().usd(e.vol, 0) + '</span>'));
      rows.push(kv('Komisi Diterima', '<b class="up mono">' + F().usd(e.commission, 2) + '</b>'));
    }
    if (e.tab === 'sec') rows.push(kv('Perangkat / Detail', esc(e.note)));
    if (e.note && e.tab !== 'sec') rows.push(kv('Catatan', esc(e.note)));
    rows.push(kv('Status', global.Widgets.txStatus(e.status)));

    const timeline = stPending
      ? '<div class="hsx-steps hsx-fade">' +
        '<div class="hsx-step done"><i></i>Request diterima</div>' +
        '<div class="hsx-step done"><i></i>Validasi keamanan</div>' +
        '<div class="hsx-step active"><i class="hsx-pdot"></i>' + (e.status === 'Pending' ? 'Menunggu konfirmasi bank' : 'Diproses settlement desk') + '</div>' +
        '</div>'
      : '';

    return '<div class="hsx-scrim" id="hsx-scrim"></div>' +
      '<aside class="hsx-drawer" role="dialog" aria-label="Transaction Detail">' +
      '<div class="hsx-dhead">' +
      '<div class="hsx-ic lg ' + meta[1] + '">' + D().icon(e.icon || meta[0], 20) + '</div>' +
      '<div style="flex:1;min-width:0"><div class="hsx-dtitle">' + esc(e.cat) + '</div>' +
      '<div class="hsx-dsub">' + esc(feedLabel(e)) + '</div></div>' +
      '<button class="hsx-x" id="hsx-x" aria-label="Tutup">' + X_SVG + '</button></div>' +
      (amtHero ? '<div class="hsx-amt hsx-fade">' + amtHero + '</div><div class="hsx-amtsub hsx-fade">' + amtSub + '</div>' : '') +
      '<div class="hsx-dstatus">' + global.Widgets.txStatus(e.status) + (stPending ? '<span class="hsx-wait">live tracking</span>' : '') + '</div>' +
      timeline +
      '<div class="hsx-kvs">' + rows.join('') + '</div>' +
      '<div class="hsx-dfoot">' +
      '<button class="btn btn-gold ripple" id="hsx-copyref" style="flex:1">' + COPY_SVG + ' Copy Reference</button>' +
      '<button class="btn btn-ghost ripple" id="hsx-close">Tutup</button>' +
      '</div></aside>';
  }

  function openDrawer(idx) {
    const e = DATA[idx];
    if (!e) return;
    closeDrawer(true);
    const root = document.createElement('div');
    root.className = 'hsx-overlay';
    root.innerHTML = drawerContent(e);
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    const close = () => closeDrawer();
    q('#hsx-x', root).addEventListener('click', close);
    q('#hsx-close', root).addEventListener('click', close);
    q('#hsx-scrim', root).addEventListener('click', close);
    q('#hsx-copyref', root).addEventListener('click', () => copyText(e.ref, 'Referensi'));
    qa('.hsx-copy', root).forEach((b) => b.addEventListener('click', () => copyText(b.dataset.copy, b.dataset.label)));
  }
  function closeDrawer(instant) {
    const root = q('.hsx-overlay');
    if (!root) return;
    document.body.style.overflow = '';
    root.classList.remove('on');
    setTimeout(() => root.remove(), instant ? 0 : 320);
  }

  /* ---------------- klik baris (delegasi) ---------------- */
  function hookClicks() {
    document.addEventListener('click', (e) => {
      const row = e.target.closest && e.target.closest('[data-hsx-idx]');
      if (row) openDrawer(parseInt(row.dataset.hsxIdx, 10));
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  }

  /* ---------------- lifecycle ---------------- */
  let t = null;
  function sync() { syncTabs(); syncPanels(); }
  function schedule() {
    if (t) return;
    t = setTimeout(() => { t = null; sync(); }, 55);
  }

  function init() {
    if (!global.SessionService || !global.StorageService || !global.HistGen) return;
    if (username() !== TARGET) return; /* akun lain: pasif total */
    DATA = global.HistGen.build(username());
    mergeFeed();
    hookClicks();
    sync();
    const content = q('#content');
    if (content) {
      const mo = new MutationObserver(schedule);
      mo.observe(content, { childList: true, subtree: true });
    }
  }

  global.HistSim = {
    entries() { return DATA.slice(); },
    open: openDrawer,
    refresh: schedule
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
