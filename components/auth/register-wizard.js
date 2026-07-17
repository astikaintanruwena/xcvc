/* ============================================================
   AUREX — Multi-Step Registration Wizard (pure UI layer)
   ------------------------------------------------------------
   Add-on mandiri untuk halaman /register. TIDAK memuat dan
   TIDAK menyentuh modul autentikasi (services/*), credential,
   session, maupun storage. Seluruh data formulir hidup hanya
   di closure ini dan hilang saat halaman ditutup/di-refresh.
   Hasil akhir registrasi SELALU gagal (CAPTCHA-102).
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const F = (id) => document.getElementById(id);
  const U = () => global.AuthUI;

  const COUNTRIES = [
    'Indonesia', 'Malaysia', 'Singapore', 'Thailand', 'Vietnam', 'Philippines', 'Japan', 'South Korea',
    'China', 'Hong Kong', 'Taiwan', 'India', 'Australia', 'New Zealand', 'United Arab Emirates', 'Saudi Arabia',
    'United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Italy', 'Spain', 'Portugal',
    'United States', 'Canada', 'Brazil', 'Mexico', 'Argentina', 'Chile', 'South Africa', 'Nigeria', 'Egypt', 'Other'
  ];

  /* 6 tahap proses + persentase persis seperti spesifikasi */
  const STAGES = [
    { t: 'Encrypting account...', p: 10 },
    { t: 'Generating User ID...', p: 25 },
    { t: 'Checking security...', p: 47 },
    { t: 'Validating information...', p: 63 },
    { t: 'Creating digital wallet...', p: 82 },
    { t: 'Finalizing registration...', p: 100 }
  ];
  const STAGE_WEIGHT = [0.14, 0.15, 0.19, 0.16, 0.19, 0.17]; /* Σ = 1.00 */

  const SVG = {
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5.5 5.5L20 6.5"/></svg>',
    shieldX: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3.5v5.6c0 5-3.4 8.6-8 10.4-4.6-1.8-8-5.4-8-10.4V5.5L12 2z"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/></svg>',
    lockSm: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
    retry: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.94-6.18"/><path d="M20 3v5h-5"/></svg>'
  };

  let step = 1;
  let captchaCode = '';
  let refreshes = 0;
  let attempts = 0;
  let busy = false;

  /* ------------------------------ decorate ------------------------------ */
  function decorate() {
    const slot = F('brand-slot');
    if (slot && global.BrandLogo) slot.innerHTML = global.BrandLogo(40, true);
    const mob = F('brand-slot-mobile');
    if (mob && global.BrandLogo) mob.innerHTML = global.BrandLogo(30, true);
    if (U()) {
      U().initParticles(F('particles'));
      U().fillShowcaseTicker(F('showcase-ticker'));
      U().bindPasswordToggle(document);
    }
    qa('[data-toggle-pw]').forEach((b) => { b.innerHTML = global.Dom.icon('eye', 16); });

    const country = F('r-country');
    if (country) {
      country.innerHTML = COUNTRIES.map((c) =>
        '<option' + (c === 'Indonesia' ? ' selected' : '') + '>' + c + '</option>'
      ).join('');
    }
    if (global.Dom) { global.Dom.bindRipples(); global.Dom.countUp(document); }
  }

  /* ------------------------------ captcha ------------------------------ */
  function refreshCaptcha() {
    captchaCode = global.Captcha.generate(6); /* pola 6 karakter: 7FK29A / AB91XT / X93PWE */
    const cv = F('rw-captcha');
    if (cv) { try { global.Captcha.draw(cv, captchaCode); } catch (e) { /* headless/no-canvas */ } }
    refreshes++;
    const cap = F('r-captcha');
    if (cap) cap.value = '';
    if (cap) {
      const field = cap.closest('.field');
      if (field) field.classList.remove('ok', 'error');
    }
  }

  /* ------------------------------ validation ------------------------------ */
  function validStep1() {
    let ok = true;
    const full = F('r-fullname'), user = F('r-username'), email = F('r-email'),
      phone = F('r-phone'), country = F('r-country');
    if (full.value.trim().length < 3) { U().setErr(full, 'Nama lengkap wajib diisi (min. 3 karakter).'); ok = false; }
    if (user.value.trim().length < 5 || !/^[a-zA-Z0-9._-]+$/.test(user.value.trim())) { U().setErr(user, 'Username min. 5 karakter — huruf, angka, titik, underscore.'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { U().setErr(email, 'Masukkan alamat email yang valid.'); ok = false; }
    if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(phone.value.trim())) { U().setErr(phone, 'Nomor HP harus angka (format internasional).'); ok = false; }
    if (!country.value) { U().setErr(country, 'Pilih negara Anda.'); ok = false; }
    return ok;
  }

  function validStep2() {
    let ok = true;
    const pw = F('r-password'), cf = F('r-confirm');
    if (pw.value.length < 8) { U().setErr(pw, 'Password minimal 8 karakter.'); ok = false; }
    if (!cf.value || cf.value !== pw.value) { U().setErr(cf, 'Konfirmasi password tidak sama.'); ok = false; }
    return ok;
  }

  function validStep3() {
    let ok = true;
    ['r-agree-tos', 'r-agree-privacy', 'r-agree-aml'].forEach((id) => {
      const c = F(id);
      const row = c.closest('.rw-agree');
      if (!c.checked) {
        ok = false;
        row.classList.remove('need');
        void row.offsetWidth;
        row.classList.add('need');
        c.addEventListener('change', () => row.classList.remove('need'), { once: true });
      }
    });
    if (!ok && global.Toast) global.Toast.error('Centang seluruh persetujuan untuk melanjutkan.', 'Agreement');
    return ok;
  }

  function validStep4() {
    const cap = F('r-captcha');
    if (cap.value.trim().length < 4) { U().setErr(cap, 'Ketik kode keamanan yang terlihat.'); return false; }
    return true;
  }

  /* ------------------------------ navigation ------------------------------ */
  function goTo(n, dir) {
    if (busy) return;
    step = n;
    qa('.rw-step').forEach((p) => {
      const on = +p.dataset.step === n;
      p.classList.toggle('on', on);
      p.classList.remove('rw-anim-next', 'rw-anim-back');
      if (on && dir) {
        void p.offsetWidth;
        p.classList.add(dir === 'back' ? 'rw-anim-back' : 'rw-anim-next');
      }
    });
    qa('.rw-pnode').forEach((d, i) => {
      const idx = i + 1;
      d.classList.toggle('active', idx === n);
      d.classList.toggle('done', idx < n);
      d.querySelector('.rw-pdot').innerHTML = idx < n ? SVG.check : String(idx);
    });
    qa('.rw-plink i').forEach((l, i) => { l.style.transform = i < n - 1 ? 'scaleX(1)' : 'scaleX(0)'; });
    if (dir) {
      const first = q('.rw-step.on input, .rw-step.on select');
      if (first) setTimeout(() => first.focus(), 320);
    }
  }

  function next() {
    if (busy) return;
    let ok = true;
    if (step === 1) ok = validStep1();
    else if (step === 2) ok = validStep2();
    else if (step === 3) ok = validStep3();
    else return;
    if (!ok) {
      if (step !== 3 && global.Toast) global.Toast.error('Periksa kembali data yang Anda masukkan.', 'Validasi');
      return;
    }
    goTo(step + 1, 'next');
  }

  function back() {
    if (busy || step <= 1) return;
    goTo(step - 1, 'back');
  }

  /* ------------------------------ overlays ------------------------------ */
  function procOverlay() {
    const root = document.createElement('div');
    root.className = 'rw-overlay';
    root.innerHTML =
      '<div class="rw-scrim"></div>' +
      '<div class="rw-oc"><div class="rw-proc" role="status">' +
      '<div class="rw-proc-ring"></div>' +
      '<div class="rw-proc-title">Creating Your Account</div>' +
      '<div class="rw-proc-stage" id="rw-stage"></div>' +
      '<div class="rw-bar"><i id="rw-bar-i"></i></div>' +
      '<div class="rw-pct" id="rw-pct">0<small>%</small></div>' +
      '<div class="rw-proc-note">' + SVG.lockSm + ' AES-256 secured channel · jangan tutup jendela ini</div>' +
      '</div></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    const stageEl = q('#rw-stage', root), barEl = q('#rw-bar-i', root), pctEl = q('#rw-pct', root);
    return {
      showStage(s) {
        stageEl.classList.remove('pop');
        void stageEl.offsetWidth;
        stageEl.textContent = s.t;
        stageEl.classList.add('pop');
        barEl.style.width = s.p + '%';
        pctEl.innerHTML = s.p + '<small>%</small>';
      },
      close() { root.classList.remove('on'); setTimeout(() => root.remove(), 300); }
    };
  }

  function failureOverlay() {
    const root = document.createElement('div');
    root.className = 'rw-overlay';
    const ref = 'AF-' + Date.now().toString(36).toUpperCase().slice(-6);
    root.innerHTML =
      '<div class="rw-scrim"></div>' +
      '<div class="rw-oc"><div class="rw-fail rw-fail-shake" role="alert">' +
      '<div class="rw-fail-ic">' + SVG.shieldX + '</div>' +
      '<h3>Registration Failed</h3>' +
      '<p>Security verification failed.<br>' +
      'The CAPTCHA verification could not be completed.<br>' +
      'Please refresh the verification code and try again.</p>' +
      '<span class="rw-code">Error Code: CAPTCHA-102</span>' +
      '<div><button class="btn btn-primary ripple" id="rw-try">' + SVG.retry + ' Try Again</button></div>' +
      '<div class="rw-fail-note">Anti-fraud engine · percobaan tercatat secara aman · ref ' + ref + '</div>' +
      '</div></div>';
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    q('#rw-try', root).addEventListener('click', () => {
      root.classList.remove('on');
      setTimeout(() => root.remove(), 280);
      refreshCaptcha();               /* kode baru setiap percobaan ulang */
      goTo(4);                        /* kembali ke STEP 4 */
      setTimeout(() => { const c = F('r-captcha'); if (c) c.focus(); }, 330);
      if (global.Toast) global.Toast.info('Kode verifikasi baru telah dibuat.', 'Security');
    });
  }

  /* ------------------------------ create account ------------------------------ */
  function resetCreateBtn() {
    const btn = F('rw-create');
    if (!btn || !btn.dataset.label) return;
    btn.disabled = false;
    btn.classList.remove('btn-loading');
    btn.innerHTML = btn.dataset.label;
  }

  function createAccount() {
    if (busy) return;
    if (!validStep4()) return;
    busy = true;
    attempts++;

    const btn = F('rw-create');
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '<span class="spinner"></span> Processing...';

    const total = 4600 + Math.random() * 1200; /* 4.6 – 5.8 detik (sesuai 4–6 s) */
    const ov = procOverlay();

    let acc = 260; /* jeda entrance overlay */
    STAGES.forEach((s, i) => {
      setTimeout(() => ov.showStage(s), acc);
      acc += total * STAGE_WEIGHT[i];
    });
    setTimeout(() => {
      ov.close();
      resetCreateBtn();
      busy = false;
      /* HASIL AKHIR SELALU GAGAL — berapapun input CAPTCHA-nya */
      failureOverlay();
    }, acc + 180);
  }

  /* ------------------------------ wiring ------------------------------ */
  function pwStrength(v) {
    let s = 0;
    if (v.length >= 8) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v) && v.length >= 12) s++;
    return s;
  }

  function wire() {
    const form = F('rw-form');
    if (!form) return;

    const createBtn = F('rw-create');
    createBtn.dataset.label = createBtn.innerHTML;

    /* nav buttons */
    qa('[data-rw-next]').forEach((b) => b.addEventListener('click', next));
    qa('[data-rw-back]').forEach((b) => b.addEventListener('click', back));

    /* Enter: lanjutkan step; di step 4 = Create Account */
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step < 4) next();
      else createAccount();
    });

    /* captcha refresh — kedua tombol */
    const doRefresh = () => {
      refreshCaptcha();
      if (global.Toast) global.Toast.info('Kode CAPTCHA baru telah dibuat.', 'Security');
    };
    const capTextBtn = F('rw-cap-refresh');
    if (capTextBtn) capTextBtn.addEventListener('click', doRefresh);
    const capIconBtn = F('rw-cap-icon');
    if (capIconBtn) capIconBtn.addEventListener('click', doRefresh);
    if (capIconBtn) capIconBtn.innerHTML = global.Dom.icon('refresh', 14);

    /* password meter */
    const pw = F('r-password');
    pw.addEventListener('input', () => {
      const s = pwStrength(pw.value);
      const meter = F('pw-meter');
      const hint = F('pw-hint');
      meter.className = 'pw-meter' + (pw.value && s ? ' s' + s : '');
      hint.textContent = !pw.value
        ? 'Gunakan huruf besar, angka & simbol untuk keamanan maksimal'
        : ['Terlalu lemah — perkuat password Anda', 'Lemah — tambahkan angka & simbol', 'Cukup — bisa ditingkatkan', 'Kuat — kombinasi yang baik', 'Sangat kuat — standar institusional'][Math.min(s, 4)];
    });

    /* agreement rows → state visual */
    ['r-agree-tos', 'r-agree-privacy', 'r-agree-aml'].forEach((id) => {
      const c = F(id);
      c.addEventListener('change', () => c.closest('.rw-agree').classList.toggle('checked', c.checked));
    });

    /* link kebijakan di dalam label jangan men-toggle checkbox */
    qa('.rw-agree a').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (global.Toast) global.Toast.info('Dokumen legal tersedia di Compliance Center setelah akun aktif.', 'Legal');
      });
    });

    /* real-time valid/ok indicators */
    const rules = [
      ['r-fullname', (v) => v.trim().length >= 3],
      ['r-username', (v) => v.trim().length >= 5 && /^[a-zA-Z0-9._-]+$/.test(v.trim())],
      ['r-email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
      ['r-phone', (v) => /^\+?[0-9][0-9\s-]{7,16}$/.test(v.trim())],
      ['r-password', (v) => v.length >= 8],
      ['r-confirm', () => { const p = F('r-password'), c = F('r-confirm'); return c.value.length > 0 && c.value === p.value; }],
      ['r-captcha', (v) => v.trim().length >= 4]
    ];
    rules.forEach(([id, test]) => {
      const el = F(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const field = el.closest('.field');
        if (!field) return;
        field.classList.toggle('ok', !!test(el.value));
      });
    });

    refreshCaptcha();
    goTo(1, null);
  }

  /* state ringan untuk observabilitas UI (tanpa data sensitif) */
  global.RegWizard = {
    state() { return { step, refreshes, attempts, busy }; }
  };

  function init() {
    decorate();
    wire();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
