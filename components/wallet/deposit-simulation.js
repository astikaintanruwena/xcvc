/* ============================================================
   AUREX — Deposit Desk Module (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   • Alur deposit seperti platform internasional, memakai
     metode yang sudah tersedia (Bank Transfer / E-Wallet &
     QRIS / Crypto), validasi min–max sesuai yang ditampilkan.
   • Security Verification (2FA) 4 digit dengan auto-focus;
     kode diterima sesuai daftar resmi modul.
   • Tahap proses persis: "Verifying Security..." /
     "Checking Deposit..." / "Generating Deposit Order..." /
     "Confirming Payment..." / "Updating Wallet..." /
     "Please wait..." dengan progress bar (±3–5 dtk).
   • Layar sukses "Deposit Successful" + Amount + Transaction
     ID acak (DP-YYYYMMDD-XXXXXX).
   • Kredit masuk SATU sumber ledger (BalanceSim.record) →
     seluruh tampilan saldo di situs ikut tanpa refresh —
     History, Recent Activity, Notification Center terisi
     status Completed.
   Akun lain: pasif total (flow deposit lama berjalan utuh).
   Modul dapat dilepas: hapus file + 2 tag; API BalanceSim.record
   bersifat opsional dan aman tanpa modul ini.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;

  const TARGET = 'astikaratukl';
  const MIN_IDR = 50000;
  const MAX_IDR = 2000000000;
  const RATE = 15850;
  const OTP_OK = ['8564', '4232', '4836', '1106', '1197'];
  const PROC_STAGES = [
    'Verifying Security...',
    'Checking Deposit...',
    'Generating Deposit Order...',
    'Confirming Payment...',
    'Updating Wallet...',
    'Please wait...'
  ];

  const X_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  const CHECK_SVG = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L20 6.5"/></svg>';

  let records = [];

  /* ---------------- identity & storage ---------------- */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  const route = () => (location.hash || '#/overview').replace(/^#\//, '').split('?')[0] || 'overview';
  function sKey() { return 'depsim.records.' + username(); }
  function save() {
    try { global.StorageService.set(sKey(), records.slice(0, 60)); } catch (e) { /* penuh */ }
  }
  function load() {
    try {
      const s = global.StorageService.get(sKey(), []);
      if (Array.isArray(s)) records = s;
    } catch (e) { /* abaikan */ }
  }
  function ymd(at) {
    const d = new Date(at);
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function txId(at) { return 'DP-' + ymd(at) + '-' + String(100000 + Math.floor(Math.random() * 899999)); }
  function feedPush(item) { try { global.Realtime.Feed.push(item); } catch (e) { /* noop */ } }

  /* ---------------- overlay dasar ---------------- */
  function mkOverlay(inner) {
    const root = document.createElement('div');
    root.className = 'deps-overlay';
    root.innerHTML = '<div class="deps-scrim"></div><div class="deps-oc">' + inner + '</div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    return {
      root, oc: root.querySelector('.deps-oc'),
      close() { root.classList.remove('on'); setTimeout(() => root.remove(), 280); }
    };
  }

  /* ---------------- baca konteks halaman deposit ---------------- */
  function currentMethod() {
    const el = q('#sum-method');
    return el ? (el.textContent || '').trim() : 'BCA';
  }
  function currentAmount() {
    const el = q('#dep-amt');
    return el ? (parseFloat((el.value || '').replace(/[^0-9]/g, '')) || 0) : 0;
  }
  function isCrypto(sym) { return !!(global.MarketData && global.MarketData.coinBySym(sym)); }
  function cryptoEstimate(sym, idr) {
    const c = global.MarketData.coinBySym(sym);
    if (!c || !c.price) return null;
    const usd = idr / RATE;
    const qty = usd / c.price;
    return (qty >= 100 ? qty.toFixed(2) : qty >= 1 ? qty.toFixed(4) : qty.toFixed(6)) + ' ' + sym;
  }

  /* ---------------- STEP 3 — Security Verification (2FA) ---------------- */
  function open2fa(payload) {
    const ov = mkOverlay(
      '<div class="deps-modal" role="dialog" aria-label="Security Verification (2FA)">' +
      '<button class="deps-x" id="deps-2fa-x" aria-label="Close">' + X_SVG + '</button>' +
      '<div class="deps-m-ic">' + D().icon('fingerprint', 30) + '</div>' +
      '<h3>Security Verification</h3>' +
      '<div class="deps-sub">Two-Factor Authentication (2FA)</div>' +
      '<div class="deps-copy">Enter the 4-digit verification code.<br>A code was sent to your authenticator &amp; trusted devices.</div>' +
      '<div class="deps-otp" id="deps-otp">' +
      '<input maxlength="1" inputmode="numeric" autocomplete="one-time-code" aria-label="Digit 1">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 2">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 3">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 4">' +
      '</div>' +
      '<div class="deps-otp-err" id="deps-otp-err">Invalid verification code.<br>Please try again.</div>' +
      '<div class="deps-actions">' +
      '<button class="btn btn-ghost ripple" id="deps-otp-cancel">Cancel</button>' +
      '<button class="btn btn-primary ripple" id="deps-otp-verify">' + D().icon('check', 14) + ' Verify Code</button>' +
      '</div></div>');

    const boxes = qa('#deps-otp input', ov.oc);
    const wrap = q('#deps-otp', ov.oc);
    const err = q('#deps-otp-err', ov.oc);
    let verifying = false;
    setTimeout(() => { try { boxes[0].focus(); } catch (e) { /* noop */ } }, 260);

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
        global.Toast.error('Invalid verification code. Please try again.', '2FA');
        setTimeout(() => {
          boxes.forEach((b) => { b.value = ''; b.classList.remove('filled'); });
          wrap.classList.remove('err');
          try { boxes[0].focus(); } catch (e) { /* noop */ }
        }, 650);
        return;
      }
      verifying = true;
      err.classList.remove('show');
      wrap.classList.remove('err');
      wrap.classList.add('ok');
      const vBtn = q('#deps-otp-verify', ov.oc);
      vBtn.disabled = true;
      vBtn.innerHTML = '<span class="spinner"></span> Verifying...';
      setTimeout(() => { ov.close(); runProcessing(payload); }, 620);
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
        const cd = (e.clipboardData || (global.clipboardData || {}));
        const txt = (cd && cd.getData ? cd.getData('text') : '').replace(/[^0-9]/g, '').slice(0, 4);
        txt.split('').forEach((dg, j) => {
          if (boxes[j]) { boxes[j].value = dg; boxes[j].classList.add('filled'); }
        });
        if (txt.length >= 4) setTimeout(verify, 320);
        else if (boxes[txt.length]) boxes[txt.length].focus();
      });
    });
    q('#deps-otp-verify', ov.oc).addEventListener('click', verify);
    q('#deps-otp-cancel', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
    q('#deps-2fa-x', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
  }

  /* ---------------- STEP 4 — tahap proses ---------------- */
  function runProcessing(payload) {
    const ov = mkOverlay(
      '<div class="deps-proc" role="status">' +
      '<div class="deps-ring"></div>' +
      '<div class="deps-proc-title">Deposit ' + D().escapeHtml(payload.method) + ' · ' + F().idr(payload.amount) + '</div>' +
      '<div class="deps-stage" id="deps-stage">' + PROC_STAGES[0] + '</div>' +
      '<div class="deps-bar"><i id="deps-bar-i"></i></div>' +
      '<div class="deps-pct" id="deps-pct">0<small>%</small></div>' +
      '</div>');
    const stageEl = q('#deps-stage', ov.oc), barEl = q('#deps-bar-i', ov.oc), pctEl = q('#deps-pct', ov.oc);
    const total = 3000 + Math.random() * 2000;
    const stepMs = total / PROC_STAGES.length;
    let idx = 0, done = false;

    payload.ref = txId(Date.now());
    feedPush({
      icon: 'deposit', title: 'Deposit Order Created',
      message: 'Order ' + payload.ref + ' · ' + F().idr(payload.amount) + ' via ' + payload.method + ' · menunggu konfirmasi pembayaran'
    });

    function tickT(t) {
      if (done) return;
      const pct = Math.min(100, t / total * 100);
      barEl.style.width = pct + '%';
      pctEl.innerHTML = Math.round(pct) + '<small>%</small>';
      const si = Math.min(PROC_STAGES.length - 1, Math.floor(t / stepMs));
      if (si !== idx && si < PROC_STAGES.length - 1) {
        idx = si;
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = PROC_STAGES[idx];
        stageEl.classList.add('pop');
      }
      if (pct < 100) setTimeout(() => tickT(t + 60), 60);
      else finish();
    }
    function finish() {
      done = true;
      stageEl.textContent = PROC_STAGES[PROC_STAGES.length - 1];
      barEl.style.width = '100%';
      pctEl.innerHTML = '100<small>%</small>';
      q('.deps-ring', ov.oc).classList.add('done');
      setTimeout(() => { ov.close(); creditAndSucceed(payload); }, 380);
    }
    setTimeout(() => tickT(stepMs * 0.75), 220);
  }

  /* ---------------- STEP 5 — kredit & layar sukses ---------------- */
  function creditAndSucceed(payload) {
    /* SATU sumber: entri ledger → semua tampilan saldo ikut tanpa refresh */
    try {
      global.BalanceSim.record({
        kind: 'deposit', label: 'Bank Deposit',
        amountIdr: payload.amount, idrDelta: payload.amount,
        method: payload.method, ref: payload.ref, status: 'Completed'
      });
    } catch (e) { /* sumber tidak tersedia */ }

    records.unshift({
      ref: payload.ref, method: payload.method, amount: payload.amount,
      crypto: payload.cryptoEst || null, at: Date.now(), status: 'Completed'
    });
    save();

    feedPush({
      icon: 'check', title: 'Deposit Confirmed',
      message: F().idr(payload.amount) + ' via ' + payload.method + ' · Ref ' + payload.ref + ' · Completed'
    });
    feedPush({
      icon: 'wallet', title: 'Wallet Updated',
      message: 'Saldo Funding Wallet diperbarui · +' + F().idr(payload.amount) + ' (IDR)'
    });
    global.Toast.success(
      F().idr(payload.amount) + ' via ' + payload.method + ' berhasil dikreditkan. Ref ' + payload.ref,
      'Deposit Successful');
    setTimeout(() => {
      global.Toast.info('Saldo Anda telah diperbarui di seluruh halaman.', 'Wallet Updated');
    }, 900);

    const estLine = payload.cryptoEst
      ? '<div class="kv"><span class="k">Credited As</span><span class="v mono">' + payload.cryptoEst + '</span></div>'
      : '';
    const ov = mkOverlay(
      '<div class="deps-success" role="dialog" aria-label="Deposit Successful">' +
      '<div class="deps-check-wrap"><div class="deps-check">' + CHECK_SVG + '</div></div>' +
      '<h3>Deposit Successful</h3>' +
      '<div class="deps-copy">Your deposit has been successfully credited to your account.</div>' +
      '<div class="deps-sum">' +
      '<div class="kv"><span class="k">Amount</span><span class="v"><b class="mono up">' + F().idr(payload.amount) + '</b></span></div>' +
      estLine +
      '<div class="kv"><span class="k">Method</span><span class="v">' + D().escapeHtml(payload.method) + '</span></div>' +
      '<div class="kv"><span class="k">Transaction ID</span><span class="v mono">' + payload.ref + '</span></div>' +
      '<div class="kv"><span class="k">Status</span><span class="v">' + global.Widgets.txStatus('Completed') + '</span></div>' +
      '</div>' +
      '<div class="deps-actions">' +
      '<button class="btn btn-ghost ripple" id="deps-done-hist">' + D().icon('history', 14) + ' View History</button>' +
      '<button class="btn btn-primary ripple" id="deps-done">' + D().icon('check', 14) + ' Done</button>' +
      '</div></div>');
    q('#deps-done', ov.oc).addEventListener('click', () => { ov.close(); refreshRecent(); });
    q('#deps-done-hist', ov.oc).addEventListener('click', () => {
      ov.close();
      refreshRecent();
      location.hash = '#/history';
    });
    refreshRecent();
  }

  /* ---------------- panel Recent Deposits halaman deposit ---------------- */
  function refreshRecent() {
    if (route() !== 'deposit') return;
    renderRecent();
  }
  function renderRecent() {
    if (route() !== 'deposit') return;
    let list = null;
    qa('#content .panel-title').forEach((t) => {
      if (/Recent Deposits/i.test(t.textContent || '')) {
        const p = t.closest('.panel');
        if (p) list = p.querySelector('div[style*="overflow-y"]');
      }
    });
    if (!list) return;
    const sig = 'deps:' + records.length + ':' + (records[0] ? records[0].ref : '-');
    if (list.dataset.depsSig === sig) return;
    list.dataset.depsSig = sig;
    qa('[data-depsim]', list).forEach((n) => n.remove());
    records.slice(0, 6).forEach((r) => {
      const node = document.createElement('div');
      node.setAttribute('data-depsim', '1');
      node.className = 'pop-item deps-row';
      node.style.cursor = 'default';
      node.innerHTML =
        '<div class="p-ic" style="background:rgba(22,224,161,.1);color:var(--up)">' + D().icon('deposit', 14) + '</div>' +
        '<div style="flex:1"><div class="p-txt"><b>' + F().idr(r.amount) + '</b> via ' + D().escapeHtml(r.method) + ' · ' + r.ref + '</div>' +
        '<div class="p-time">' + F().dateTime(r.at) + ' · ' + r.status + '</div></div>' + global.Widgets.txStatus(r.status);
      list.insertBefore(node, list.firstChild);
    });
  }

  /* ---------------- handler submit (gantikan flow lama utk akun ini) ----------------
     Capture di level window agar berjalan lebih dulu dari hook document
     modul lain; akun lain tetap memakai flow lama tanpa perbedaan. */
  function hookSubmit() {
    global.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('#dep-submit') : null;
      if (!btn) return;
      if (route() !== 'deposit') return;
      e.preventDefault();
      e.stopPropagation();
      const amt = currentAmount();
      if (amt < MIN_IDR) {
        global.Toast.error('Minimal deposit Rp ' + MIN_IDR.toLocaleString('id-ID') + '. Silakan periksa kembali jumlah Anda.', 'Deposit');
        return;
      }
      if (amt > MAX_IDR) {
        global.Toast.error('Maksimal deposit Rp ' + MAX_IDR.toLocaleString('id-ID') + ' per transaksi. Silakan pecah menjadi beberapa order.', 'Deposit');
        return;
      }
      const method = currentMethod();
      btn.classList.add('deps-busy');
      setTimeout(() => btn.classList.remove('deps-busy'), 900);
      open2fa({ method, amount: amt, cryptoEst: isCrypto(method) ? cryptoEstimate(method, amt) : null });
    }, true);
  }

  /* ---------------- lifecycle ---------------- */
  let moT = null;
  function scheduleRender() {
    if (moT) return;
    moT = setTimeout(() => { moT = null; renderRecent(); }, 120);
  }

  function init() {
    if (!global.SessionService || !global.StorageService || !global.BalanceSim) return;
    if (username() !== TARGET) return; /* akun lain: pasif total */
    if (global.__depsimBooted) return;
    global.__depsimBooted = 1;
    load();
    hookSubmit();
    scheduleRender();
    const content = q('#content');
    if (content) {
      const mo = new MutationObserver(scheduleRender);
      mo.observe(content, { childList: true, subtree: true });
    }
  }

  global.DepositSim = {
    records() { return records.map((r) => Object.assign({}, r)); },
    acceptedCodes() { return OTP_OK.slice(); },
    limits() { return { min: MIN_IDR, max: MAX_IDR }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
