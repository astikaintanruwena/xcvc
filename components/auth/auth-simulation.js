/* ============================================================
   AUREX — Auth Simulation Layer (pure UI overlay)
   ------------------------------------------------------------
   Add-on module only. It NEVER touches the real authentication
   system (services/auth.js), credentials, sessions or storage.
   - SSO buttons open faithful-looking provider popups
   - Registration runs a staged verification that always ends
     in a security-failure modal (no accounts are created)
   - Every input stays transient in this closure; nothing is
     persisted, transmitted or logged.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const SSR = global.AuthUI ? global.AuthUI.SSO : {};

  /* --------------------------- overlay core --------------------------- */
  function mkOverlay(cls) {
    const root = document.createElement('div');
    root.className = 'asim-overlay ' + (cls || '');
    root.innerHTML = '<div class="asim-scrim"></div><div class="asim-card"></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add('on'));
    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      root.classList.remove('on');
      setTimeout(() => root.remove(), 260);
    }
    root.querySelector('.asim-scrim').addEventListener('click', close);
    return { root, card: root.querySelector('.asim-card'), close };
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const ovs = document.querySelectorAll('.asim-overlay');
    const last = ovs[ovs.length - 1];
    if (last) {
      last.classList.remove('on');
      setTimeout(() => last.remove(), 260);
    }
  });

  function closeAll() {
    document.querySelectorAll('.asim-overlay').forEach((o) => {
      o.classList.remove('on');
      setTimeout(() => o.remove(), 260);
    });
  }

  function closeBtn(onClose) {
    const b = document.createElement('button');
    b.className = 'asim-x';
    b.setAttribute('aria-label', 'Close');
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    b.addEventListener('click', (e) => { e.stopPropagation(); if (onClose) onClose(); });
    return b;
  }

  /* rotating stage text */
  function stageText(el, msgs, interval) {
    let i = 0;
    el.textContent = msgs[0];
    el.classList.add('asim-stage-pop');
    const t = setInterval(() => {
      i++;
      if (i >= msgs.length) { clearInterval(t); return; }
      el.classList.remove('asim-stage-pop');
      void el.offsetWidth;
      el.textContent = msgs[i];
      el.classList.add('asim-stage-pop');
    }, interval || 850);
    return t;
  }

  function loadingView(card, opts) {
    card.innerHTML =
      '<div class="asim-load ' + (opts.white ? 'white' : '') + '">' +
      '<div class="asim-load-ring"></div>' +
      '<div class="asim-load-title">' + opts.title + '</div>' +
      '<div class="asim-load-stage" id="asim-stage-txt"></div>' +
      '<div class="asim-load-bar"><i id="asim-load-i"></i></div></div>';
    const stage = q('#asim-stage-txt', card);
    const timer = stageText(stage, opts.stages, 820);
    const bar = q('#asim-load-i', card);
    setTimeout(() => { if (bar) bar.style.width = '38%'; }, 60);
    setTimeout(() => { if (bar) bar.style.width = '62%'; }, 1000);
    setTimeout(() => { if (bar) bar.style.width = '86%'; }, 1900);
    setTimeout(() => { if (bar) bar.style.width = '100%'; }, 2700);
    return timer;
  }

  /* --------------------------- maintenance modal --------------------------- */
  function maintenanceModal(providerName) {
    const ov = mkOverlay('asim-maintain');
    ov.card.innerHTML =
      '<div class="asim-modal">' +
      '<div class="asim-ic warn">' + D_Icon('alert', 30) + '</div>' +
      '<h3>Service Temporarily Unavailable</h3>' +
      '<p>' + providerName + ' Authentication is currently under maintenance.<br>Please try again later.</p>' +
      '<div><span class="asim-code">Code: AUTH-503</span></div>' +
      '<button class="btn btn-primary ripple" style="min-width:140px" id="asim-mok">OK</button>' +
      '<div class="asim-sub-note">AURORA Identity Gateway · incident ref auto-logged</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    q('#asim-mok', ov.card).addEventListener('click', closeAll);
  }

  /* --------------------------- provider popups --------------------------- */
  const PROVIDERS = {
    google: {
      name: 'Google', themeClass: 'google', white: true,
      field: { type: 'email', ph: 'Email address', label: 'Email' },
      stages: ['Connecting…', 'Verifying…', 'Syncing…', 'Securing…'],
      render(p) {
        return (
          '<div class="asim-prov-body">' +
          (SSR.google || '') + '</div>' /* placeholder replaced below */
        );
      }
    },
    apple: { name: 'Apple', themeClass: 'apple', white: true },
    telegram: { name: 'Telegram', themeClass: 'telegram', white: false },
    github: { name: 'GitHub', themeClass: 'github', white: false },
    phone: { name: 'SMS Verification', themeClass: 'phone', white: false }
  };

  function providerModal(key) {
    if (key === 'google') return googleModal();
    if (key === 'apple') return appleModal();
    if (key === 'telegram') return telegramModal();
    if (key === 'github') return githubModal();
    return phoneModal();
  }

  function endFlow(ov, cfg, inputEl) {
    const P = PROVIDERS[cfg];
    const timer = loadingView(ov.card, { title: 'Menghubungi layanan ' + P.name + '…', stages: P.stages, white: P.white });
    setTimeout(() => {
      clearInterval(timer);
      ov.close();
      maintenanceModal(P.name);
    }, 3400 + Math.random() * 900);
  }

  function invalid(prov, msg) {
    const p = prov.closest('.asim-prov');
    p.classList.add('err');
    const e = p.querySelector('.asim-err');
    if (e) e.textContent = msg;
    prov.addEventListener('input', () => p.classList.remove('err'), { once: true });
    prov.focus();
  }

  /* --- Google (faithful light sign-in) --- */
  function googleModal() {
    const ov = mkOverlay('asim-google');
    ov.card.innerHTML =
      '<div class="asim-prov asim-prov-google">' +
      '<div class="asim-prov-body">' +
      '<div class="g-logo">' + (SSR.google || '') + '</div>' +
      '<h3>Sign in with Google</h3>' +
      '<div class="g-sub">to continue to <b>AUREX Exchange</b></div>' +
      '<input id="asim-g-mail" type="email" placeholder="Email address" autocomplete="email" spellcheck="false">' +
      '<div class="asim-err">Enter a valid email address</div>' +
      '<a class="g-forgot">Forgot email?</a>' +
      '<div class="g-more">Akun Google Anda digunakan untuk verifikasi identitas institusional. ' +
      '<a>Pelajari lebih lanjut</a>.</div>' +
      '<div class="g-actions"><button class="g-create" id="asim-g-create">Create account</button>' +
      '<button class="asim-prov-action" id="asim-g-next">Continue</button></div>' +
      '</div>' +
      '<div class="asim-prov-foot">Lapisan verifikasi visual AUREX Identity — bukan situs web resmi Google.</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    const input = q('#asim-g-mail', ov.card);
    const next = q('#asim-g-next', ov.card);
    setTimeout(() => input.focus(), 320);
    function go() {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) { invalid(input, 'Enter a valid email address'); return; }
      endFlow(ov, 'google', input);
    }
    next.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    q('#asim-g-create', ov.card).addEventListener('click', () => {
      ov.close();
      const reg = document.querySelector('a[href*="register"]');
      if (reg) location.href = reg.getAttribute('href');
    });
    ov.card.querySelector('.g-forgot').addEventListener('click', () => recoveryPopup());
  }

  /* --- Apple ID --- */
  function appleModal() {
    const ov = mkOverlay('asim-apple');
    ov.card.innerHTML =
      '<div class="asim-prov asim-prov-apple">' +
      '<div class="asim-prov-body">' +
      '<div class="a-logo">' + (SSR.apple || '') + '</div>' +
      '<h3>Sign in with Apple</h3>' +
      '<div class="a-sub">Gunakan Apple ID Anda untuk melanjutkan ke AUREX Exchange.</div>' +
      '<input id="asim-a-mail" type="email" placeholder="Apple ID (email)" autocomplete="email" spellcheck="false">' +
      '<div class="asim-err">Apple ID tidak valid</div>' +
      '<button class="asim-prov-action ripple" id="asim-a-next">Continue with Apple ID</button>' +
      '<div class="a-links"><a id="asim-a-forgot">Forgot Apple ID or password?</a></div>' +
      '</div>' +
      '<div class="asim-prov-foot">Lapisan verifikasi visual AUREX Identity — bukan situs web resmi Apple.</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    const input = q('#asim-a-mail', ov.card);
    const next = q('#asim-a-next', ov.card);
    setTimeout(() => input.focus(), 320);
    function go() {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) { invalid(input, 'Apple ID tidak valid'); return; }
      endFlow(ov, 'apple', input);
    }
    next.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    q('#asim-a-forgot', ov.card).addEventListener('click', recoveryPopup);
  }

  /* --- Telegram --- */
  function telegramModal() {
    const ov = mkOverlay('asim-telegram');
    ov.card.innerHTML =
      '<div class="asim-prov asim-prov-telegram">' +
      '<div class="asim-prov-body" style="text-align:center">' +
      '<div class="t-plane">' + (SSR.telegram ? SSR.telegram.replace('<svg', '<svg width="30" height="30"') : '') + '</div>' +
      '<h3>Login with Telegram</h3>' +
      '<div class="t-sub">Masukkan nomor ponsel yang terdaftar di Telegram.<br>Kode verifikasi dikirim ke aplikasi Anda.</div>' +
      '<input id="asim-t-phone" type="tel" placeholder="+62 812 •••• ••••" inputmode="tel" autocomplete="tel">' +
      '<div class="asim-err">Nomor ponsel tidak valid</div>' +
      '<button class="asim-prov-action ripple" id="asim-t-next">Send Verification Code</button>' +
      '</div>' +
      '<div class="asim-prov-foot">Lapisan verifikasi visual AUREX Identity — bukan situs web resmi Telegram.</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    const input = q('#asim-t-phone', ov.card);
    const next = q('#asim-t-next', ov.card);
    setTimeout(() => input.focus(), 320);
    function go() {
      if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(input.value.trim())) { invalid(input, 'Nomor ponsel tidak valid'); return; }
      endFlow(ov, 'telegram', input);
    }
    next.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  /* --- GitHub --- */
  function githubModal() {
    const ov = mkOverlay('asim-github');
    ov.card.innerHTML =
      '<div class="asim-prov asim-prov-github">' +
      '<div class="asim-prov-body">' +
      '<div class="g-mark">' + (SSR.github ? SSR.github.replace('<svg', '<svg width="30" height="30"') : '') + '</div>' +
      '<h3>Sign in with GitHub</h3>' +
      '<div class="gh-sub">Authorize AUREX Identity Gateway untuk akses akun.</div>' +
      '<input id="asim-gh-user" type="text" placeholder="GitHub username or email" spellcheck="false" autocomplete="username">' +
      '<div class="asim-err">Masukkan username atau email GitHub</div>' +
      '<button class="asim-prov-action ripple" id="asim-gh-next">Continue with GitHub</button>' +
      '</div>' +
      '<div class="asim-prov-foot">Lapisan verifikasi visual AUREX Identity — bukan situs web resmi GitHub.</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    const input = q('#asim-gh-user', ov.card);
    const next = q('#asim-gh-next', ov.card);
    setTimeout(() => input.focus(), 320);
    function go() {
      if (input.value.trim().length < 3) { invalid(input, 'Masukkan username atau email GitHub'); return; }
      endFlow(ov, 'github', input);
    }
    next.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  /* --- Phone number --- */
  function phoneModal() {
    const ov = mkOverlay('asim-phone');
    ov.card.innerHTML =
      '<div class="asim-prov asim-prov-phone">' +
      '<div class="asim-prov-body">' +
      '<div class="p-ic">' + D_Icon('phone', 26) + '</div>' +
      '<h3>Login with Phone Number</h3>' +
      '<div class="ph-sub">Kode OTP dikirim via SMS ke nomor Anda.</div>' +
      '<div class="ph-row"><select class="ctl" id="asim-ph-cc">' +
      ['+62', '+65', '+60', '+66', '+84', '+63', '+91', '+81', '+82', '+61', '+971', '+44', '+1'].map((c) => '<option' + (c === '+62' ? ' selected' : '') + '>' + c + '</option>').join('') +
      '</select><input id="asim-ph-num" type="tel" placeholder="812 •••• ••••" inputmode="numeric"></div>' +
      '<div class="asim-err" style="display:none">Nomor HP harus angka (9–15 digit)</div>' +
      '<button class="asim-prov-action ripple" id="asim-ph-next">' + D_Icon('send', 15) + ' Send OTP Code</button>' +
      '</div>' +
      '<div class="asim-prov-foot">Lapisan verifikasi visual AUREX Identity — bukan layanan SMS operator resmi.</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    const input = q('#asim-ph-num', ov.card);
    const cc = q('#asim-ph-cc', ov.card);
    const next = q('#asim-ph-next', ov.card);
    setTimeout(() => input.focus(), 320);
    function go() {
      if (!/^[0-9]{8,15}$/.test(input.value.replace(/[\s-]/g, ''))) { invalid(input, 'Nomor HP harus angka (9–15 digit)'); return; }
      endFlow(ov, 'phone', input);
    }
    next.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  /* --------------------------- recovery popup --------------------------- */
  function recoveryPopup() {
    const ov = mkOverlay('asim-recovery');
    ov.card.innerHTML =
      '<div class="asim-modal">' +
      '<div class="asim-ic info">' + D_Icon('lock', 28) + '</div>' +
      '<h3>Service Unavailable</h3>' +
      '<p>Password recovery service is currently unavailable.<br>Please contact support later.</p>' +
      '<button class="btn btn-ghost ripple" style="min-width:140px" id="asim-r-ok">OK</button>' +
      '<div class="asim-sub-note">Security Desk 24/7 · support@aurex.exchange</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(ov.close));
    q('#asim-r-ok', ov.card).addEventListener('click', ov.close);
  }

  /* --------------------------- register failure --------------------------- */
  const FAIL_VARIANTS = [
    {
      title: 'Verification Failed',
      msg: 'CAPTCHA verification failed.<br>Please complete the security verification again.',
      btn: 'Try Again',
      code: null
    },
    {
      title: 'Verification Failed',
      msg: 'Security verification expired.<br>Please refresh CAPTCHA.',
      btn: 'Try Again',
      code: null
    },
    {
      title: 'Verification Failed',
      msg: 'Security verification timeout.<br>Please verify again.',
      btn: 'Try Again',
      code: null
    }
  ];

  function registerFailureModal() {
    const v = FAIL_VARIANTS[Math.floor(Math.random() * FAIL_VARIANTS.length)];
    const ov = mkOverlay('asim-regfail');
    ov.card.innerHTML =
      '<div class="asim-modal">' +
      '<div class="asim-ic fail">' + D_Icon('alert', 30) + '</div>' +
      '<h3>' + v.title + '</h3>' +
      '<p>' + v.msg + '</p>' +
      '<button class="btn btn-primary ripple" style="min-width:170px" id="asim-rf-try">' + D_Icon('refresh', 15) + ' ' + v.btn + '</button>' +
      '<div class="asim-sub-note">Anti-fraud engine · percobaan tercatat dengan aman</div>' +
      '</div>';
    ov.card.appendChild(closeBtn(() => { afterFailure(); ov.close(); }));
    q('#asim-rf-try', ov.card).addEventListener('click', () => {
      ov.close();
      afterFailure();
    });
  }

  function afterFailure() {
    /* fresh CAPTCHA every retry — still always fails at Register */
    const refresh = q('#captcha-refresh');
    if (refresh) refresh.click();
    const cap = q('#r-captcha');
    if (cap) cap.value = '';
    const submit = q('#register-submit');
    if (submit && submit.dataset.label) {
      submit.disabled = false;
      submit.classList.remove('btn-loading');
      submit.innerHTML = submit.dataset.label;
    }
  }

  /* --------------------------- register flow --------------------------- */
  const REG_STAGES = [
    'Creating your secure account…',
    'Encrypting account…',
    'Verifying identity…',
    'Checking anti fraud…'
  ];

  function runRegisterFlow(form) {
    const U = global.AuthUI;
    const F = (id) => document.getElementById(id);
    const full = F('r-fullname'), user = F('r-username'), email = F('r-email'),
      phone = F('r-phone'), country = F('r-country'), pw = F('r-password'),
      cf = F('r-confirm'), cap = F('r-captcha'), agree = F('r-agree'),
      submit = F('register-submit');

    let ok = true;
    const mark = (inp, msg) => { ok = false; if (U) U.setErr(inp, msg); };

    if (!full || full.value.trim().length < 3) mark(full, 'Nama lengkap wajib diisi (min. 3 karakter).');
    if (user.value.trim().length < 5) mark(user, 'Username minimal 5 karakter.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) mark(email, 'Email harus valid.');
    if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(phone.value.trim())) mark(phone, 'Nomor HP harus angka.');
    if (!country.value) mark(country, 'Pilih negara Anda.');
    if (pw.value.length < 8) mark(pw, 'Password minimal 8 karakter.');
    if (cf.value !== pw.value || !cf.value) mark(cf, 'Password harus sama.');
    if (!cap.value.trim() || cap.value.trim().length < 4) mark(cap, 'Ketik kode keamanan yang terlihat.');
    if (!agree.checked) {
      ok = false;
      const f = agree.closest('.field');
      f.classList.add('error');
      f.querySelector('.field-err').textContent = 'Anda wajib menyetujui Terms of Service.';
      agree.addEventListener('change', () => f.classList.remove('error'), { once: true });
    }

    if (!ok) {
      if (global.Toast) global.Toast.error('Periksa kembali data yang Anda masukkan.', 'Validasi');
      return;
    }

    /* staged loading 2.2–4s */
    submit.disabled = true;
    submit.classList.add('btn-loading');
    submit.innerHTML = '<span class="spinner"></span> Processing…';
    const steps = F('verify-steps');
    steps.classList.add('active');
    const nodes = Array.from(steps.querySelectorAll('.step'));
    nodes.forEach((n) => n.classList.remove('done', 'running'));

    let i = 0;
    const totalMs = 2400 + Math.random() * 1300;
    const perStep = totalMs / nodes.length;
    function next() {
      if (i > 0) { nodes[i - 1].classList.remove('running'); nodes[i - 1].classList.add('done'); }
      if (i >= nodes.length) {
        setTimeout(() => {
          nodes.forEach((n) => n.classList.remove('done', 'running'));
          steps.classList.remove('active');
          registerFailureModal();
        }, 420);
        return;
      }
      nodes[i].classList.add('running');
      submit.innerHTML = '<span class="spinner"></span> ' + REG_STAGES[i];
      i++;
      setTimeout(next, perStep);
    }
    next();
  }

  function relabelSteps() {
    const steps = q('#verify-steps');
    if (!steps) return;
    steps.innerHTML = REG_STAGES.map((t, i) =>
      '<div class="step" data-step="' + i + '"><span class="st-ic"></span> ' + t + '</div>'
    ).join('');
  }

  function wireRealtimeValidation(form) {
    const U = global.AuthUI;
    const rules = [
      ['r-fullname', (v) => v.trim().length >= 3],
      ['r-username', (v) => v.trim().length >= 5],
      ['r-email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
      ['r-phone', (v) => /^\+?[0-9][0-9\s-]{7,16}$/.test(v.trim())],
      ['r-password', (v) => v.length >= 8],
      ['r-confirm', () => {
        const pw = document.getElementById('r-password');
        const cf = document.getElementById('r-confirm');
        return cf.value.length > 0 && cf.value === pw.value;
      }],
      ['r-captcha', (v) => v.trim().length >= 4]
    ];
    rules.forEach(([id, test]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const field = el.closest('.field');
        if (!field) return;
        if (test(el.value)) { field.classList.remove('error'); field.classList.add('ok'); }
        else field.classList.remove('ok');
      });
      el.addEventListener('blur', () => {
        const field = el.closest('.field');
        if (!field) return;
        field.classList.toggle('ok', test(el.value));
      });
    });
  }

  /* --------------------------- page bindings --------------------------- */
  function bindLoginPage() {
    const grid = q('#sso-grid');
    if (grid) {
      const map = [
        ['google', 'google'], ['apple', 'apple'], ['telegram', 'telegram'],
        ['github', 'github'], ['phone', 'phone']
      ];
      grid.querySelectorAll('.sso-btn').forEach((btn) => {
        const label = (btn.getAttribute('aria-label') || '').toLowerCase();
        const hit = map.find(([, name]) => label.includes(name));
        if (!hit) return;
        /* replace node with a clean clone — removes the legacy toast handler */
        const clone = btn.cloneNode(true);
        btn.parentNode.replaceChild(clone, btn);
        clone.addEventListener('click', function () {
          this.style.transform = 'scale(.93)';
          setTimeout(() => (this.style.transform = ''), 160);
          providerModal(hit[0]);
        });
      });
    }

    /* Forgot password → popup instead of page */
    document.querySelectorAll('a[href*="forgot-password"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        recoveryPopup();
      }, true);
    });
  }

  function bindRegisterPage() {
    const form = q('#register-form');
    if (!form) return;

    relabelSteps();
    wireRealtimeValidation(form);

    /* simulation takes over submission at capture phase; the original
       controller stays intact underneath but never fires */
    document.addEventListener('submit', (e) => {
      if (e.target !== form) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      runRegisterFlow(form);
    }, true);
  }

  function icon(name, size) {
    if (global.Dom && global.Dom.icon) return global.Dom.icon(name, size);
    return '';
  }
  function D_Icon(n, s) { return icon(n, s); }

  function init() {
    bindLoginPage();
    bindRegisterPage();
  }

  global.AuthSim = {
    providerModal, maintenanceModal, recoveryPopup, registerFailureModal, closeAll
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
