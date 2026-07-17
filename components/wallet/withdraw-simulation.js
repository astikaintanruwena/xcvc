/* ============================================================
   AUREX — Withdraw Process Simulation (pure frontend add-on)
   ------------------------------------------------------------
   Modul murni-antarmuka. TIDAK mengubah sistem withdraw lama,
   wallet, saldo, session, auth, routing, atau file apa pun.
   - Mengambil alih #wd-stage pada route #/withdraw dan merender
     ulang flow dengan class/desain yang identik.
   - Riwayat, status Pending→Completed, notifikasi, dan aktivitas
     dashboard ditenagai timer frontend + StorageService.
   - Tidak ada dana nyata yang berpindah.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;

  const FEE = 5000;
  const MIN_AMT = 75000;
  const OTP_OK = ['8564', '4232', '4836', '1106', '1197'];

  const PROC_STAGES = [
    { t: 'Verifying Security...', p: 12 },
    { t: 'Checking Transaction...', p: 28 },
    { t: 'Validating Account...', p: 46 },
    { t: 'Preparing Withdrawal...', p: 64 },
    { t: 'Creating Transfer Request...', p: 82 },
    { t: 'Please wait...', p: 100 }
  ];
  const PROC_WEIGHT = [0.17, 0.17, 0.17, 0.17, 0.17, 0.15];

  const X_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';

  let records = [];
  let dirty = true;
  let popupQueue = [];
  let popupActive = false;
  let busy = false;

  /* ------------------------------ identity / records ------------------------------ */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function key() { return 'wdsim.records.' + username(); }
  function user() { return (global.AUREX && global.AUREX.user) || { name: 'AUREX Client' }; }

  function save() {
    try { global.StorageService.set(key(), records); } catch (e) { /* penuh */ }
  }
  function load() {
    let arr = [];
    try { arr = global.StorageService.get(key(), []) || []; } catch (e) { arr = []; }
    let backfilled = false;
    arr.forEach((r) => {
      if (!r.completed && Date.now() >= r.completesAt) {
        r.completed = true; r.popupShown = true; backfilled = true;
      }
    });
    records = arr;
    if (backfilled) save();
    dirty = true;
  }

  function makeId(at) {
    const d = new Date(at);
    const ymd = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    return 'WD-' + ymd + '-' + Math.floor(100000 + Math.random() * 900000);
  }

  function availableIdr() {
    try { return global.DashData.totals(username()).fiat.IDR; } catch (e) { return 0; }
  }

  /* rekening terdaftar: pakai data sistem bila ada; admin mengikuti
     settlement account yang sama dengan Identity Information */
  function resolveAccount() {
    const uname = username();
    if (uname === 'astikaratukl') return { owner: 'ASTIKA INTAN RUWENA', num: '•••• •••• ••3974' };
    if (uname === 'enoarfnda007') return { owner: user().name, num: '•••• •••• ••7743' };
    const ov = (global.AUREX_PROFILE_OVERRIDES || {})[uname];
    const m = ov && ov.bankAccount ? ov.bankAccount.match(/(\d{2,4})$/) : null;
    return { owner: user().name, num: '•••• •••• ••' + (m ? m[1] : '0000') };
  }

  /* ------------------------------ notify helpers ------------------------------ */
  function feedPush(item) {
    try { global.Realtime.Feed.push(item); } catch (e) { /* noop */ }
  }

  /* ------------------------------ withdrawal page takeover ------------------------------ */
  const route = () => (location.hash || '#/overview').replace(/^#\//, '').split('?')[0] || 'overview';

  let method = null; /* nama metode terpilih */

  function paintSteps(n) {
    const nodes = qa('#wd-steps .step-node');
    nodes.forEach((nd, i) => {
      nd.classList.toggle('done', i < n);
      nd.classList.toggle('active', i === n);
      if (i < n) {
        const dot = nd.querySelector('.sn-dot');
        if (dot) dot.innerHTML = D().icon('check', 15);
      }
    });
  }

  function takeover(stage) {
    if (stage.dataset.wds) return;
    stage.dataset.wds = '1';
    method = null;
    renderStep1(stage);
  }

  function cryptoCard(sym) {
    return '<div class="method-card" data-method="' + sym + '">' + global.Widgets.coinLogo(sym, 40) +
      '<div class="m-name" style="margin-top:10px">' + sym + '</div><div class="m-sub">On-chain network</div>' +
      '<div class="m-fee"><span class="badge neutral">Network fee applies</span></div></div>';
  }

  /* STEP 1 — identik dengan tampilan bawaan (class & markup sama) */
  function renderStep1(stage, rail) {
    const el = stage || q('#wd-stage');
    if (!el) return;
    rail = rail || 'bank';
    paintSteps(0);
    const banks = global.MarketData.banks;
    const wallets = global.MarketData.ewallets;
    let grid = '';
    if (rail === 'crypto') {
      grid = ['BTC', 'ETH', 'USDT', 'SOL', 'XRP', 'TON'].map(cryptoCard).join('');
    } else {
      const list = rail === 'bank' ? banks : wallets;
      grid = list.map((m) => global.Widgets.methodCard(m, rail, method && m.name === method)).join('');
    }
    el.innerHTML =
      '<div style="font-weight:700;margin-bottom:12px">Pilih tujuan penarikan:</div>' +
      '<div class="wtab">' +
      '<span class="chip' + (rail === 'bank' ? ' active' : '') + '" data-wrail="bank">Bank Indonesia (' + banks.length + ')</span>' +
      '<span class="chip' + (rail === 'ewallet' ? ' active' : '') + '" data-wrail="ewallet">E-Wallet (' + wallets.length + ')</span>' +
      '<span class="chip' + (rail === 'crypto' ? ' active' : '') + '" data-wrail="crypto">Crypto Address</span></div>' +
      '<div class="method-grid" id="wd-methods">' + grid + '</div>';

    qa('[data-wrail]', el).forEach((chip) => chip.addEventListener('click', () => {
      renderStep1(el, chip.dataset.wrail);
    }));
    const gridEl = q('#wd-methods', el);
    gridEl.addEventListener('click', (e) => {
      const c = e.target.closest('.method-card');
      if (!c) return;
      qa('.method-card', gridEl).forEach((x) => x.classList.remove('selected'));
      c.classList.add('selected');
      if (rail !== 'bank') {
        global.Toast.warn('Kanal penarikan ini sedang maintenance. Silakan gunakan metode Bank Indonesia.', 'Channel Maintenance');
        return;
      }
      method = c.dataset.method;
      setTimeout(() => renderStep2(el), 380);
    });
  }

  /* STEP 2 — detail withdraw + rekening terdaftar */
  function renderStep2(stage) {
    const el = stage || q('#wd-stage');
    if (!el) return;
    paintSteps(1);
    const acct = resolveAccount();
    const avail = availableIdr();
    el.innerHTML =
      '<div style="font-weight:700;margin-bottom:12px">Detail penarikan ke <b class="up">' + acctSafe(method) + '</b>:</div>' +
      '<div class="wds-acct">' +
      '<div class="wds-acct-logo">' + acctSafe(method).slice(0, 3).toUpperCase() + '</div>' +
      '<div class="wds-acct-meta">' +
      '<div class="n">' + acct.owner + ' <span class="wds-badge-ver">' + D().icon('verified', 10) + ' Verified</span></div>' +
      '<div class="a">' + acct.num + ' · Registered Account</div>' +
      '</div></div>' +
      '<div class="field"><label>Jumlah Withdraw (IDR)</label><div class="control"><input id="wds-amt" placeholder="0" inputmode="numeric" autocomplete="off"></div></div>' +
      '<div class="field"><label>Catatan <span style="color:var(--text-3);text-transform:none;font-weight:500">(Opsional)</span></label><div class="control"><input id="wds-note" maxlength="80" placeholder="Mis. Penarikan mingguan" autocomplete="off"></div></div>' +
      '<div class="wds-sum">' +
      '<div class="ord-summary"><span>Saldo Tersedia (IDR)</span><b>' + F().idr(avail) + '</b></div>' +
      '<div class="ord-summary"><span>Estimasi</span><b class="up">±3–5 menit</b></div>' +
      '<div class="ord-summary"><span>Biaya Admin</span><b>' + F().idr(FEE) + '</b></div>' +
      '<div class="ord-summary" style="border-top:1px dashed var(--line-strong);margin-top:6px;padding-top:10px"><span>Total diterima</span><b class="up wds-total-out" id="wds-total">' + F().idr(0) + '</b></div>' +
      '</div>' +
      '<div style="display:flex;gap:10px;margin-top:16px">' +
      '<button class="btn btn-ghost ripple" id="wds-back">' + D().icon('chevright', 14) + ' Back</button>' +
      '<button class="btn btn-primary ripple" id="wds-next" style="flex:1">Continue to Verification ' + D().icon('arrowrt', 14) + '</button></div>';

    const amtInput = q('#wds-amt', el);
    const totalEl = q('#wds-total', el);
    amtInput.addEventListener('input', () => {
      let raw = amtInput.value.replace(/[^0-9]/g, '').slice(0, 13);
      const n = raw ? parseInt(raw, 10) : 0;
      amtInput.value = n ? n.toLocaleString('id-ID') : '';
      const total = Math.max(0, n - FEE);
      totalEl.textContent = F().idr(total);
    });
    setTimeout(() => amtInput.focus(), 120);

    q('#wds-back', el).addEventListener('click', () => renderStep1(el));
    q('#wds-next', el).addEventListener('click', () => {
      const n = parseInt(amtInput.value.replace(/[^0-9]/g, ''), 10) || 0;
      if (n < MIN_AMT) {
        global.Toast.error('Minimal penarikan ' + F().idr(MIN_AMT) + '.', 'Validasi');
        return;
      }
      if (n > avail) {
        global.Toast.error('Jumlah melebihi saldo IDR yang tersedia.', 'Saldo Tidak Cukup');
        return;
      }
      if (n - FEE <= 0) {
        global.Toast.error('Nominal terlalu kecil setelah biaya admin.', 'Validasi');
        return;
      }
      const note = (q('#wds-note', el).value || '').trim();
      openOtp({ method, owner: acct.owner, num: acct.num, amount: n, note, total: n - FEE });
    });
  }

  function acctSafe(s) { return String(s || 'Bank'); }

  /* ------------------------------ overlay core ------------------------------ */
  function mkOverlay() {
    const root = document.createElement('div');
    root.className = 'wds-overlay';
    root.innerHTML = '<div class="wds-scrim"></div><div class="wds-oc"></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    return { root, oc: root.querySelector('.wds-oc'), close() { root.classList.remove('on'); setTimeout(() => root.remove(), 300); } };
  }

  /* ------------------------------ STEP 3 — 2FA ------------------------------ */
  function openOtp(payload) {
    if (busy) return;
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal" role="dialog" aria-label="Security Verification">' +
      '<button class="wds-x" id="wds-otp-x" aria-label="Close">' + X_SVG + '</button>' +
      '<div class="wds-m-ic">' + D().icon('fingerprint', 30) + '</div>' +
      '<h3>Security Verification</h3>' +
      '<div class="wds-copy">Masukkan kode verifikasi 4 digit.<br>Kode dikirim ke authenticator &amp; perangkat tepercaya Anda.</div>' +
      '<div class="wds-otp" id="wds-otp">' +
      '<input maxlength="1" inputmode="numeric" autocomplete="one-time-code" aria-label="Digit 1">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 2">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 3">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 4">' +
      '</div>' +
      '<div class="wds-otp-err" id="wds-otp-err">Invalid verification code.<br>Please try again.</div>' +
      '<div class="wds-actions">' +
      '<button class="btn btn-ghost ripple" id="wds-otp-cancel">Cancel</button>' +
      '<button class="btn btn-primary ripple" id="wds-otp-verify">' + D().icon('check', 14) + ' Verify Code</button>' +
      '</div></div>';

    const boxes = qa('#wds-otp input', ov.oc);
    const wrap = q('#wds-otp', ov.oc);
    const err = q('#wds-otp-err', ov.oc);
    let verifying = false;

    function code() { return boxes.map((b) => b.value).join(''); }

    function verify() {
      if (verifying) return;
      const c = code();
      if (c.length < 4) {
        global.Toast.error('Silakan lengkapi 4 digit kode verifikasi.', '2FA');
        return;
      }
      if (OTP_OK.indexOf(c) === -1) {
        wrap.classList.remove('ok');
        wrap.classList.add('err');
        err.classList.add('show');
        setTimeout(() => {
          boxes.forEach((b) => { b.value = ''; b.classList.remove('filled'); });
          wrap.classList.remove('err');
          boxes[0].focus();
        }, 650);
        return;
      }
      /* kode benar → proses berlanjut */
      verifying = true;
      err.classList.remove('show');
      wrap.classList.remove('err');
      wrap.classList.add('ok');
      const vBtn = q('#wds-otp-verify', ov.oc);
      vBtn.disabled = true;
      vBtn.innerHTML = '<span class="spinner"></span> Verifying...';
      setTimeout(() => {
        ov.close();
        runProcessing(payload);
      }, 620);
    }

    boxes.forEach((box, i) => {
      box.addEventListener('input', () => {
        box.value = box.value.replace(/[^0-9]/g, '').slice(0, 1);
        box.classList.toggle('filled', !!box.value);
        if (box.value && i < 3) boxes[i + 1].focus();
        if (code().length === 4) setTimeout(verify, 320);
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && i > 0) {
          boxes[i - 1].focus();
          boxes[i - 1].value = '';
          boxes[i - 1].classList.remove('filled');
          e.preventDefault();
        }
        if (e.key === 'Enter') verify();
      });
      box.addEventListener('paste', (e) => {
        e.preventDefault();
        const txt = ((e.clipboardData || global.clipboardData || {}).getData ? (e.clipboardData || global.clipboardData).getData('text') : '').replace(/[^0-9]/g, '').slice(0, 4);
        txt.split('').forEach((dgt, j) => {
          if (boxes[j]) { boxes[j].value = dgt; boxes[j].classList.add('filled'); }
        });
        if (txt.length >= 4) setTimeout(verify, 320);
        else if (boxes[txt.length]) boxes[txt.length].focus();
      });
    });
    setTimeout(() => boxes[0].focus(), 320);

    q('#wds-otp-verify', ov.oc).addEventListener('click', verify);
    q('#wds-otp-cancel', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
    q('#wds-otp-x', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
    ov.root.querySelector('.wds-scrim').addEventListener('click', () => { if (!verifying) ov.close(); });
  }

  /* ------------------------------ processing ------------------------------ */
  function runProcessing(payload) {
    busy = true;
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-proc" role="status">' +
      '<div class="wds-proc-ring"></div>' +
      '<div class="wds-proc-title">Processing Withdrawal</div>' +
      '<div class="wds-proc-stage" id="wds-stage-txt"></div>' +
      '<div class="wds-bar"><i id="wds-bar-i"></i></div>' +
      '<div class="wds-pct" id="wds-pct">0<small>%</small></div>' +
      '</div>';
    const stageEl = q('#wds-stage-txt', ov.oc), barEl = q('#wds-bar-i', ov.oc), pctEl = q('#wds-pct', ov.oc);
    const total = 3200 + Math.random() * 1600; /* 3.2–4.8 detik (sesuai 3–5 s) */
    let acc = 240;
    PROC_STAGES.forEach((s) => {
      setTimeout(() => {
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = s.t;
        stageEl.classList.add('pop');
        barEl.style.width = s.p + '%';
        pctEl.innerHTML = s.p + '<small>%</small>';
      }, acc);
      acc += total * PROC_WEIGHT[PROC_STAGES.indexOf(s)];
    });
    setTimeout(() => {
      ov.close();
      busy = false;
      const rec = createRecord(payload);
      paintSteps(3);
      successOverlay(rec);
    }, acc + 180);
  }

  function createRecord(p) {
    const now = Date.now();
    const rec = {
      id: makeId(now),
      at: now,
      rail: 'bank',
      method: p.method,
      acc: p.num,
      beneficiary: p.owner,
      amount: p.amount,
      fee: FEE,
      total: p.total,
      note: p.note || '',
      completesAt: now + 180000 + Math.floor(Math.random() * 120001), /* 3–5 menit */
      completed: false,
      popupShown: false
    };
    records.unshift(rec);
    if (records.length > 15) records.pop();
    save();
    dirty = true;
    tickViews();

    /* notification center + bell badge (otomatis via Feed) */
    feedPush({
      icon: 'withdraw', title: 'Withdrawal Created',
      message: 'Withdrawal request created. ' + rec.id + ' · ' + F().idr(rec.amount) + ' → ' + rec.method + ' ' + rec.acc
    });
    feedPush({
      icon: 'history', title: 'Bank Confirmation',
      message: 'Waiting bank confirmation. Estimasi penyelesaian 3–5 menit.'
    });
    return rec;
  }

  /* ------------------------------ STEP 4 — success ------------------------------ */
  function successOverlay(rec) {
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal green" role="dialog">' +
      '<div class="wds-m-ic green">' + D().icon('check', 34) + '</div>' +
      '<h3>Withdrawal Request Submitted Successfully</h3>' +
      '<div class="wds-copy">Your withdrawal request has been received successfully.<br>' +
      'The transaction is now waiting for banking confirmation.<br>' +
      'Estimated completion: <b>3–5 minutes</b>.</div>' +
      '<span class="wds-txid">' + D().icon('history', 13) + ' ' + rec.id + '</span>' +
      '<div class="wds-actions">' +
      '<button class="btn btn-ghost ripple" id="wds-view-tx">' + D().icon('history', 14) + ' View Transaction</button>' +
      '<button class="btn btn-primary ripple" id="wds-back-wallet">' + D().icon('wallet', 14) + ' Back to Wallet</button>' +
      '</div></div>';

    q('#wds-view-tx', ov.oc).addEventListener('click', () => {
      ov.close();
      if (route() !== 'withdraw') location.hash = '#/withdraw';
      setTimeout(() => {
        ensureInjected(); /* tanpa dirty — jangan timpa kelas flash */
        const row = q('[data-wds-id="' + rec.id + '"]');
        const card = q('#wds-history');
        if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (row) {
          row.classList.remove('wds-flash');
          void row.offsetWidth;
          row.classList.add('wds-flash');
        }
      }, 750);
    });
    q('#wds-back-wallet', ov.oc).addEventListener('click', () => {
      ov.close();
      location.hash = '#/wallet';
    });
  }

  /* ------------------------------ completed popup ------------------------------ */
  function completedOverlay(rec) {
    popupActive = true;
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal green" role="dialog">' +
      '<div class="wds-m-ic green">' + D().icon('check', 34) + '</div>' +
      '<h3>Withdrawal Successful</h3>' +
      '<div class="wds-copy">Your withdrawal has been successfully processed.<br>' +
      'Funds have been sent to your registered bank account.<br>' +
      'Thank you for using our platform.</div>' +
      '<span class="wds-txid">' + rec.id + ' · ' + F().idr(rec.total) + '</span>' +
      '<div class="wds-actions">' +
      '<button class="btn btn-primary ripple" id="wds-done-ok" style="flex:1">' + D().icon('check', 14) + ' OK</button>' +
      '</div></div>';
    q('#wds-done-ok', ov.oc).addEventListener('click', () => {
      ov.close();
      popupActive = false;
      showNextPopup();
    });
  }
  function showNextPopup() {
    if (popupActive || !popupQueue.length) return;
    const id = popupQueue.shift();
    const rec = records.find((r) => r.id === id);
    if (rec) completedOverlay(rec);
  }

  /* ------------------------------ status cells / tables ------------------------------ */
  function statusCell(rec) {
    if (rec.completed) {
      return '<span class="wds-st done">' + D().icon('check', 11) + ' Completed</span>';
    }
    return '<span class="wds-st pending"><span class="dot"></span>Pending</span>' +
      '<span class="wds-wait">Waiting Bank Confirmation<b>.</b><b>.</b><b>.</b></span>';
  }

  function historyPanel() {
    const rows = records.map((r) => ({
      hl: r.hlOnce ? (r.hlOnce = false, true) : false,
      cells: [
        '<span class="mono" style="font-weight:700" data-wds-txid>' + r.id + '</span>',
        '<span style="color:var(--text-2)">' + F().dateTime(r.at) + '</span>',
        '<span class="mono" style="font-weight:700">' + F().idr(r.amount) + '</span>',
        '<b>' + r.method + '</b>',
        '<span class="mono">' + r.acc + '</span>',
        r.beneficiary,
        statusCell(r)
      ]
    }));
    const body = rows.length
      ? global.Widgets.table(
          [{ label: 'Transaction ID' }, { label: 'Date' }, { label: 'Amount', cls: 'num' }, { label: 'Bank' },
           { label: 'Account Number' }, { label: 'Beneficiary' }, { label: 'Status', cls: 'num' }],
          rows, { maxH: 360 })
      : '<div class="empty-state"><div class="ic">' + D().icon('withdraw', 30) + '</div><div>No withdrawal transactions yet</div>' +
        '<div style="font-size:11.5px;margin-top:5px">Pengajuan penarikan Anda akan muncul di sini dengan status real-time.</div></div>';
    return '<div class="mt wds-in" id="wds-history">' +
      global.Widgets.panel({ title: 'Withdrawal History', icon: 'history', sub: 'Live status · auto-updated', body }) +
      '</div>';
  }

  function dashPanel() {
    const rows = records.slice(0, 3).map((r) => ({
      cells: [
        '<span style="display:inline-flex;align-items:center;gap:8px"><span class="stat-icon" style="width:30px;height:30px;background:rgba(227,193,92,.1);color:var(--gold)">' + D().icon('withdraw', 14) + '</span><b>Withdrawal</b></span>',
        '<b>' + r.method + '</b>',
        '<span class="mono" style="font-weight:700">' + F().idr(r.amount) + '</span>',
        statusCell(r),
        '<span style="color:var(--text-2)">' + F().dateTime(r.at) + '</span>'
      ]
    }));
    if (!rows.length) return '';
    return '<div class="mt wds-in" id="wds-dash">' +
      global.Widgets.panel({ title: 'Recent Withdrawal Activity', icon: 'withdraw', sub: 'Withdrawal terbaru pada akun Anda', body: global.Widgets.table(
        [{ label: 'Type' }, { label: 'Bank' }, { label: 'Amount', cls: 'num' }, { label: 'Status', cls: 'num' }, { label: 'Date & Time', cls: 'num' }], rows) }) +
      '</div>';
  }

  function tagRows() {
    qa('#wds-history [data-wds-txid]').forEach((cell) => {
      const tr = cell.closest('tr');
      if (tr) tr.setAttribute('data-wds-id', cell.textContent.trim());
    });
  }

  function ensureInjected() {
    const content = q('#content');
    if (!content) return;
    const r = route();

    if (r === 'withdraw') {
      const stage = q('#wd-stage');
      if (stage && !stage.dataset.wds) takeover(stage);
      const anchor = q('.grid-23', content);
      const existing = q('#wds-history');
      if (anchor && (dirty || !existing)) {
        if (existing) existing.remove();
        anchor.insertAdjacentHTML('afterend', historyPanel());
        tagRows();
      }
    } else if (r === 'overview' || r === '') {
      const grid = q('.stat-grid', content);
      const existing = q('#wds-dash');
      if (grid && records.length && (dirty || !existing)) {
        if (existing) existing.remove();
        grid.insertAdjacentHTML('afterend', dashPanel());
      }
    }
    dirty = false;
  }

  /* ------------------------------ lifecycle ------------------------------ */
  let tickTimer = null;
  function tickViews() {
    if (tickTimer) return;
    tickTimer = setTimeout(() => { tickTimer = null; ensureInjected(); }, 70);
  }

  function sweep() {
    let changed = false;
    records.forEach((r) => {
      if (!r.completed && Date.now() >= r.completesAt) {
        r.completed = true;
        changed = true;
        if (!r.popupShown) {
          r.popupShown = true;
          popupQueue.push(r.id);
          feedPush({
            icon: 'check', title: 'Withdrawal Completed',
            message: 'Withdrawal completed successfully. ' + F().idr(r.total) + ' telah dikirim ke ' + r.method + ' ' + r.acc + '.'
          });
        }
      }
    });
    if (changed) {
      save();
      dirty = true;
      tickViews();
    }
    showNextPopup();
  }

  /* Escape menutup overlay non-proses */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (busy) return;
    const ovs = qa('.wds-overlay');
    const last = ovs[ovs.length - 1];
    if (last && last.querySelector('#wds-otp-cancel, .wds-actions')) {
      last.classList.remove('on');
      setTimeout(() => last.remove(), 260);
      popupActive = false;
      setTimeout(showNextPopup, 300);
    }
  });

  function init() {
    if (!global.SessionService || !global.StorageService || !global.Realtime) return;
    if (!username()) return;
    load();
    ensureInjected();
    const mo = new MutationObserver(() => {
      tickViews();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(sweep, 3000);
    sweep();
  }

  global.WdSim = {
    state() { return { route: route(), records: records.length, busy }; },
    records() { return records.map((r) => Object.assign({}, r)); },
    debug: {
      forceComplete(id) {
        const r = records.find((x) => x.id === id);
        if (!r || r.completed) return false;
        r.completesAt = Date.now() - 1;
        sweep();
        return true;
      },
      lastId() { return records.length ? records[0].id : null; }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
