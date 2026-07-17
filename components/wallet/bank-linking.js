/* ============================================================
   AUREX — Bank Linking Module (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   • Withdraw → Bank Indonesia: hanya BCA (dan rekening yang
     sudah dilink) yang aktif; bank lain tampil "Account Not
     Added" + tombol Add Bank Account.
   • Alur tambah rekening: form lengkap → 2FA (kode yang sama
     dengan modul keamanan UI) → loading 3–5 dtk → sukses
     "Bank Account Added Successfully" + badge Verified.
   Modul ini pasif total untuk akun lain. Tidak mengubah
   sistem lama; data linked disimpan via StorageService.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => global.Dom;
  const F = () => global.Format;

  const TARGET = 'astikaratukl';
  const OTP_OK = ['8564', '4232', '4836', '1106', '1197'];

  const PROC_STAGES = [
    { t: 'Verifying Identity...', p: 18 },
    { t: 'Checking Account...', p: 38 },
    { t: 'Encrypting Data...', p: 58 },
    { t: 'Syncing Bank Information...', p: 80 },
    { t: 'Finalizing...', p: 100 }
  ];
  const PROC_WEIGHT = [0.2, 0.2, 0.2, 0.2, 0.2];

  const X_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  const PLUS_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  const BANK_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 4l9 5.5"/><path d="M4.5 9.5h15V19a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 19V9.5z"/><path d="M9 12.5v4M12.5 12.5v4M16 12.5v4"/></svg>';

  const COUNTRIES = ['Indonesia', 'Malaysia', 'Singapore', 'Thailand', 'Vietnam', 'Philippines', 'Other'];

  /* base registered account (kondisi khusus) */
  const BASE = [{ bank: 'BCA', owner: 'ASTIKA INTAN RUWENA', numMasked: '•••• ••3974' }];

  let busy = false;

  /* ---------------- identity & storage ---------------- */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function sKey() { return 'sim.banks.' + username(); }
  function stored() {
    try { return global.StorageService.get(sKey(), []) || []; } catch (e) { return []; }
  }
  function saveStored(arr) { try { global.StorageService.set(sKey(), arr); } catch (e) {} }
  function linkedAll() { return BASE.concat(stored()); }
  function findLinked(name) {
    return linkedAll().find((b) => b.bank.toLowerCase() === String(name || '').toLowerCase()) || null;
  }

  /* ---------------- helper ui ---------------- */
  function mkOverlay() {
    const root = document.createElement('div');
    root.className = 'wds-overlay';
    root.innerHTML = '<div class="wds-scrim"></div><div class="wds-oc"></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    return { root, oc: root.querySelector('.wds-oc'), close() { root.classList.remove('on'); setTimeout(() => root.remove(), 300); } };
  }
  function setErr(input, msg) {
    const f = input.closest('.field');
    if (!f) return;
    f.classList.remove('error');
    void f.offsetWidth;
    f.classList.add('error');
    const e = f.querySelector('.field-err');
    if (e) e.textContent = msg;
    input.addEventListener('input', () => f.classList.remove('error'), { once: true });
  }
  function feedPush(item) {
    try { global.Realtime.Feed.push(item); } catch (e) { /* noop */ }
  }

  /* ---------------- decorate withdraw grid (STEP 1 milik WdSim) ---------------- */
  function decorate() {
    const route = (location.hash || '').replace(/^#\//, '').split('?')[0];
    if (route !== 'withdraw') return;
    const stage = q('#wd-stage');
    if (!stage || !stage.dataset.wds) return; /* biar WdSim yang merender */

    /* patch rekening pada Step 2 milik WdSim untuk bank yang baru
       dilink — dijalankan SEBELUM cek grid karena Step 2 tidak
       lagi menampilkan grid metode */
    const acct = q('.wds-acct', stage);
    if (acct) {
      const meta = q('.wds-acct-meta .a', acct);
      const logo = q('.wds-acct-logo', acct);
      const headB = qa('b.up', stage)[0];
      const methodName = headB ? headB.textContent.trim() : '';
      const linkedAcc = findLinked(methodName);
      if (linkedAcc && methodName && methodName.toUpperCase() !== 'BCA') {
        if (meta && meta.textContent.indexOf(linkedAcc.numMasked) === -1) {
          meta.textContent = linkedAcc.numMasked + ' · Registered Account';
        }
        if (logo) logo.textContent = methodName.slice(0, 3).toUpperCase();
      }
    }

    const grid = q('#wd-methods', stage);
    if (!grid) return;

    const activeChip = q('.wtab .chip.active', stage);
    const railBank = !activeChip || activeChip.dataset.wrail === 'bank';

    /* hook satu kali per grid — blokir kartu yang belum tertaut
       (capture, sebelum handler WdSim) */
    if (!grid.dataset.blHook) {
      grid.dataset.blHook = '1';
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.method-card');
        if (!card) return;
        const chipNow = q('.wtab .chip.active', stage.parentElement ? stage : document);
        if (chipNow && chipNow.dataset.wrail !== 'bank') return;
        if (findLinked(card.dataset.method)) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openForm(card.dataset.method);
      }, true);
    }

    qa('.method-card', grid).forEach((card) => {
      if (!railBank) {
        if (card.dataset.bl) { delete card.dataset.bl; card.classList.remove('bl-dim'); }
        return;
      }
      const linked = findLinked(card.dataset.method);
      const state = linked ? 'y' : 'n';
      if (card.dataset.bl === state) return;
      card.dataset.bl = state;
      const fee = card.querySelector('.m-fee');
      if (linked) {
        card.classList.remove('bl-dim');
        if (fee) fee.innerHTML = '<span class="bl-ver">' + D().icon('verified', 9) + ' Verified · Linked</span>';
      } else {
        card.classList.add('bl-dim');
        if (fee) fee.innerHTML = '<span class="bl-none">Account Not Added</span>';
      }
    });

    /* tombol Add Bank Account di bawah grid */
    if (railBank && !q('#bl-add-btn', stage.parentElement || stage)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'bl-add-btn';
      btn.className = 'btn btn-ghost btn-block bl-add ripple';
      btn.innerHTML = PLUS_SVG + ' Add Bank Account';
      btn.addEventListener('click', () => openForm(null));
      grid.insertAdjacentElement('afterend', btn);
    }
  }

  /* ---------------- form Add Bank Account ---------------- */
  function fieldHtml(id, label, inner) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><div class="control">' + inner + '</div><div class="field-err"></div></div>';
  }

  function openForm(bankPreset) {
    if (busy) return;
    const banks = global.MarketData ? global.MarketData.banks : [{ name: bankPreset || 'BCA' }];
    const unlinked = banks.filter((b) => !findLinked(b.name));
    const list = unlinked.length ? unlinked : banks;
    const chosen = bankPreset && !findLinked(bankPreset) ? bankPreset : (list[0] && list[0].name);

    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal" role="dialog" aria-label="Add Bank Account" style="text-align:left;max-height:92vh;overflow-y:auto">' +
      '<button class="wds-x" id="bl-x" aria-label="Close">' + X_SVG + '</button>' +
      '<div style="text-align:center"><div class="wds-m-ic" style="border-radius:16px">' + BANK_SVG + '</div>' +
      '<h3>Add Bank Account</h3>' +
      '<div class="wds-copy">Tautkan rekening bank untuk penarikan instan.<br>Semua data diverifikasi sesuai standar AML &amp; KYC Level 3.</div></div>' +

      fieldHtml('bl-owner', 'Nama Pemilik Rekening', '<input id="bl-owner" type="text" autocomplete="name" placeholder="Sesuai nama di buku tabungan">') +
      fieldHtml('bl-bank', 'Nama Bank', '<select id="bl-bank">' +
        list.map((b) => '<option' + (b.name === chosen ? ' selected' : '') + '>' + b.name + '</option>').join('') + '</select>') +
      '<div class="form-row-2" style="display:grid;grid-template-columns:1fr 1fr;gap:13px">' +
      fieldHtml('bl-num', 'Nomor Rekening', '<input id="bl-num" type="text" inputmode="numeric" autocomplete="off" placeholder="8–16 digit">') +
      fieldHtml('bl-num2', 'Konfirmasi Nomor Rekening', '<input id="bl-num2" type="text" inputmode="numeric" autocomplete="off" placeholder="Ulangi nomor">') +
      '</div>' +
      fieldHtml('bl-branch', 'Cabang Bank', '<input id="bl-branch" type="text" autocomplete="off" placeholder="Mis. KCU Jatinegara">') +
      '<div class="form-row-2" style="display:grid;grid-template-columns:1fr 1fr;gap:13px">' +
      fieldHtml('bl-country', 'Negara', '<select id="bl-country">' +
        COUNTRIES.map((c) => '<option' + (c === 'Indonesia' ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>') +
      fieldHtml('bl-phone', 'Nomor HP', '<input id="bl-phone" type="tel" autocomplete="tel" placeholder="+62 8xx xxxx xxxx">') +
      '</div>' +
      '<div class="wds-actions" style="display:flex;gap:10px;margin-top:20px">' +
      '<button class="btn btn-ghost ripple" id="bl-cancel" style="flex:.8">Cancel</button>' +
      '<button class="btn btn-primary ripple" id="bl-go" style="flex:1.2">Continue ' + D().icon('arrowrt', 14) + '</button>' +
      '</div></div>';

    const F2 = (id) => q('#' + id, ov.oc);
    F2('bl-owner').value = 'ASTIKA INTAN RUWENA';
    ['bl-num', 'bl-num2'].forEach((id) => {
      F2(id).addEventListener('input', () => { F2(id).value = F2(id).value.replace(/[^0-9]/g, '').slice(0, 16); });
    });

    function collect() {
      return {
        owner: F2('bl-owner').value.trim(),
        bank: F2('bl-bank').value,
        num: F2('bl-num').value.trim(),
        num2: F2('bl-num2').value.trim(),
        branch: F2('bl-branch').value.trim(),
        country: F2('bl-country').value,
        phone: F2('bl-phone').value.trim()
      };
    }

    function validate(v) {
      let ok = true;
      if (!/^[A-Za-zÀ-ÿ'.,\s]{3,}$/.test(v.owner)) { setErr(F2('bl-owner'), 'Nama pemilik wajib huruf, min. 3 karakter.'); ok = false; }
      if (!/^\d{8,16}$/.test(v.num)) { setErr(F2('bl-num'), 'Nomor rekening harus 8–16 digit angka.'); ok = false; }
      if (v.num2 !== v.num || !v.num2) { setErr(F2('bl-num2'), 'Konfirmasi nomor rekening tidak sama.'); ok = false; }
      if (v.branch.length < 3) { setErr(F2('bl-branch'), 'Cabang bank wajib diisi (min. 3 karakter).'); ok = false; }
      if (!v.country) { setErr(F2('bl-country'), 'Pilih negara.'); ok = false; }
      if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(v.phone)) { setErr(F2('bl-phone'), 'Nomor HP harus angka (format internasional).'); ok = false; }
      return ok;
    }

    F2('bl-go').addEventListener('click', () => {
      const v = collect();
      if (!validate(v)) {
        global.Toast.error('Periksa kembali data rekening yang Anda masukkan.', 'Validasi');
        return;
      }
      ov.close();
      openOtp(v);
    });
    F2('bl-cancel').addEventListener('click', ov.close);
    F2('bl-x').addEventListener('click', ov.close);
    ov.root.querySelector('.wds-scrim').addEventListener('click', () => { if (!busy) ov.close(); });
  }

  /* ---------------- 2FA ---------------- */
  function openOtp(data) {
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal" role="dialog" aria-label="Verify Security">' +
      '<button class="wds-x" id="bl-otp-x" aria-label="Close">' + X_SVG + '</button>' +
      '<div class="wds-m-ic">' + D().icon('fingerprint', 30) + '</div>' +
      '<h3>Verify Security (2FA)</h3>' +
      '<div class="wds-copy">Masukkan kode verifikasi 4 digit.<br>Kode dikirim ke authenticator &amp; perangkat tepercaya Anda.</div>' +
      '<div class="wds-otp" id="bl-otp">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 1">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 2">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 3">' +
      '<input maxlength="1" inputmode="numeric" aria-label="Digit 4">' +
      '</div>' +
      '<div class="wds-otp-err" id="bl-otp-err">Invalid verification code.<br>Please try again.</div>' +
      '<div class="wds-actions">' +
      '<button class="btn btn-ghost ripple" id="bl-otp-cancel">Cancel</button>' +
      '<button class="btn btn-primary ripple" id="bl-otp-verify">' + D().icon('check', 14) + ' Verify Code</button>' +
      '</div></div>';

    const boxes = qa('#bl-otp input', ov.oc);
    const wrap = q('#bl-otp', ov.oc);
    const err = q('#bl-otp-err', ov.oc);
    let verifying = false;
    const code = () => boxes.map((b) => b.value).join('');

    function verify() {
      if (verifying) return;
      const c = code();
      if (c.length < 4) { global.Toast.error('Silakan lengkapi 4 digit kode verifikasi.', '2FA'); return; }
      if (OTP_OK.indexOf(c) === -1) {
        wrap.classList.add('err');
        err.classList.add('show');
        setTimeout(() => {
          boxes.forEach((b) => { b.value = ''; b.classList.remove('filled'); });
          wrap.classList.remove('err');
          boxes[0].focus();
        }, 650);
        return;
      }
      verifying = true;
      err.classList.remove('show');
      wrap.classList.add('ok');
      const btn = q('#bl-otp-verify', ov.oc);
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Verifying...';
      setTimeout(() => { ov.close(); runProc(data); }, 620);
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
    });
    setTimeout(() => boxes[0].focus(), 320);

    q('#bl-otp-verify', ov.oc).addEventListener('click', verify);
    q('#bl-otp-cancel', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
    q('#bl-otp-x', ov.oc).addEventListener('click', () => { if (!verifying) ov.close(); });
    ov.root.querySelector('.wds-scrim').addEventListener('click', () => { if (!verifying) ov.close(); });
  }

  /* ---------------- processing ---------------- */
  function runProc(data) {
    busy = true;
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-proc" role="status">' +
      '<div class="wds-proc-ring"></div>' +
      '<div class="wds-proc-title">Linking Bank Account</div>' +
      '<div class="wds-proc-stage" id="bl-stage"></div>' +
      '<div class="wds-bar"><i id="bl-bar-i"></i></div>' +
      '<div class="wds-pct" id="bl-pct">0<small>%</small></div>' +
      '</div>';
    const stageEl = q('#bl-stage', ov.oc), barEl = q('#bl-bar-i', ov.oc), pctEl = q('#bl-pct', ov.oc);
    const total = 3200 + Math.random() * 1600;
    let acc = 240;
    PROC_STAGES.forEach((s, i) => {
      setTimeout(() => {
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = s.t;
        stageEl.classList.add('pop');
        barEl.style.width = s.p + '%';
        pctEl.innerHTML = s.p + '<small>%</small>';
      }, acc);
      acc += total * PROC_WEIGHT[i];
    });
    setTimeout(() => {
      /* simpan rekening baru (masked) */
      const numMasked = '•••• ••' + data.num.slice(-4);
      const arr = stored();
      if (!findLinked(data.bank)) {
        arr.push({ bank: data.bank, owner: data.owner, numMasked, branch: data.branch, country: data.country, phone: data.phone, at: Date.now() });
        saveStored(arr);
      }
      busy = false;
      ov.close();
      successOverlay({ bank: data.bank, owner: data.owner, numMasked });
      feedPush({
        icon: 'bank', title: 'Bank Account Linked',
        message: 'Bank account linked successfully. ' + data.bank + ' ' + numMasked + ' · Status: Verified · siap untuk penarikan.'
      });
      decorate();
    }, acc + 180);
  }

  /* ---------------- success ---------------- */
  function successOverlay(rec) {
    const ov = mkOverlay();
    ov.oc.innerHTML =
      '<div class="wds-modal green" role="dialog">' +
      '<div class="wds-m-ic green">' + D().icon('check', 34) + '</div>' +
      '<h3>Bank Account Added Successfully</h3>' +
      '<div class="wds-copy">Your bank account has been successfully linked to your profile.</div>' +
      '<div class="bl-recap"><b>' + rec.bank + '</b> · ' + rec.numMasked + '<br>' + rec.owner + '</div>' +
      '<div class="bl-stline">Status: <span class="wds-badge-ver">' + D().icon('verified', 9) + ' Verified</span></div>' +
      '<div class="wds-actions">' +
      '<button class="btn btn-primary ripple" id="bl-ok" style="flex:1">' + D().icon('check', 14) + ' OK</button>' +
      '</div></div>';
    q('#bl-ok', ov.oc).addEventListener('click', () => {
      ov.close();
      decorate();
    });
  }

  /* ---------------- lifecycle ---------------- */
  let t = null;
  function schedule() {
    if (t) return;
    t = setTimeout(() => { t = null; decorate(); }, 80);
  }

  function init() {
    if (!global.SessionService || !global.StorageService) return;
    if (username() !== TARGET) return; /* akun lain: perilaku lama utuh */
    decorate();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
  }

  global.BankLink = {
    linked() { return linkedAll().map((b) => Object.assign({}, b)); },
    isLinked: findLinked,
    decorate
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
