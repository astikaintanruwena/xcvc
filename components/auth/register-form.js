/* ============================================================
   AUREX — Registration page controller
   Full modern validation, visual CAPTCHA, staged verification.
   ============================================================ */
(function (global) {
  'use strict';

  const UI = () => global.AuthUI;

  const COUNTRIES = [
    'Indonesia', 'Malaysia', 'Singapore', 'Thailand', 'Vietnam', 'Philippines', 'Japan', 'South Korea',
    'China', 'Hong Kong', 'Taiwan', 'India', 'Australia', 'New Zealand', 'United Arab Emirates', 'Saudi Arabia',
    'United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Italy', 'Spain', 'Portugal',
    'United States', 'Canada', 'Brazil', 'Mexico', 'Argentina', 'Chile', 'South Africa', 'Nigeria', 'Egypt', 'Other'
  ];

  let captchaCode = '';

  function init() {
    decorate();
    wire();
  }

  function decorate() {
    const slot = document.getElementById('brand-slot');
    if (slot) slot.innerHTML = global.BrandLogo(40, true);
    const mob = document.getElementById('brand-slot-mobile');
    if (mob) mob.innerHTML = global.BrandLogo(30, true);

    UI().initParticles(document.getElementById('particles'));
    UI().fillShowcaseTicker(document.getElementById('showcase-ticker'));

    document.querySelectorAll('[data-toggle-pw]').forEach((b) => (b.innerHTML = global.Dom.icon('eye', 16)));
    UI().bindPasswordToggle(document);

    const country = document.getElementById('r-country');
    country.innerHTML = COUNTRIES.map((c) => '<option' + (c === 'Indonesia' ? ' selected' : '') + '>' + c + '</option>').join('');

    refreshCaptcha();
    document.getElementById('captcha-refresh').innerHTML = global.Dom.icon('refresh', 14);
    document.getElementById('captcha-refresh').addEventListener('click', () => {
      refreshCaptcha();
      document.getElementById('r-captcha').value = '';
    });

    global.Dom.bindRipples();
    global.Dom.countUp(document);
  }

  function refreshCaptcha() {
    captchaCode = global.Captcha.generate(5);
    global.Captcha.draw(document.getElementById('captcha'), captchaCode);
  }

  function pwStrength(v) {
    let s = 0;
    if (v.length >= 12) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v) && v.length >= 14) s++;
    return s;
  }

  function wire() {
    const form = document.getElementById('register-form');
    const F = (id) => document.getElementById(id);
    const user = F('r-username'), email = F('r-email'), phone = F('r-phone'), country = F('r-country'),
      pw = F('r-password'), cf = F('r-confirm'), ref = F('r-ref'), cap = F('r-captcha'),
      agree = F('r-agree'), submit = F('register-submit');

    pw.addEventListener('input', () => {
      const s = pwStrength(pw.value);
      const meter = document.getElementById('pw-meter');
      const hint = document.getElementById('pw-hint');
      meter.className = 'pw-meter' + (s ? ' s' + s : '');
      hint.textContent = ['Terlalu lemah — perkuat password Anda', 'Lemah — tambahkan angka & simbol', 'Cukup — bisa ditingkatkan', 'Kuat — kombinasi yang baik', 'Sangat kuat — standar institusional'][Math.min(s, 4)];
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      if (user.value.trim().length < 4 || !/^[a-zA-Z0-9._-]+$/.test(user.value.trim())) {
        UI().setErr(user, 'Username min. 4 karakter — huruf, angka, titik, underscore.'); valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        UI().setErr(email, 'Masukkan alamat email yang valid.'); valid = false;
      }
      if (!/^\+?[\d\s-]{9,17}$/.test(phone.value.trim())) {
        UI().setErr(phone, 'Nomor telepon tidak valid — gunakan format internasional.'); valid = false;
      }
      if (pwStrength(pw.value) < 3) {
        UI().setErr(pw, 'Password belum memenuhi standar keamanan institusional.'); valid = false;
      }
      if (cf.value !== pw.value || !cf.value) {
        UI().setErr(cf, 'Konfirmasi password tidak sama.'); valid = false;
      }
      if (!global.Captcha.verify(cap.value, captchaCode)) {
        UI().setErr(cap.closest('.field').querySelector('input') || cap, 'Kode verifikasi tidak cocok.');
        refreshCaptcha(); cap.value = '';
        valid = false;
      }
      if (!agree.checked) {
        const f = agree.closest('.field');
        f.classList.add('error');
        f.querySelector('.field-err').textContent = 'Anda wajib menyetujui syarat & ketentuan.';
        valid = false;
        agree.addEventListener('change', () => f.classList.remove('error'), { once: true });
      }
      if (!valid) {
        global.Toast.error('Periksa kembali data yang Anda masukkan.', 'Validasi');
        return;
      }

      /* staged verification sequence */
      submit.disabled = true;
      submit.classList.add('btn-loading');
      submit.innerHTML = '<span class="spinner"></span> Processing registration…';
      const steps = document.getElementById('verify-steps');
      steps.classList.add('active');
      const nodes = Array.from(steps.querySelectorAll('.step'));

      let i = 0;
      function next() {
        if (i > 0) { nodes[i - 1].classList.remove('running'); nodes[i - 1].classList.add('done'); }
        if (i >= nodes.length) {
          setTimeout(() => {
            submit.disabled = false;
            submit.classList.remove('btn-loading');
            submit.innerHTML = submit.dataset.label;
            nodes.forEach((n) => n.classList.remove('done', 'running'));
            steps.classList.remove('active');
            refreshCaptcha();
            cap.value = '';
            global.Toast.error('Registrasi tidak dapat diproses saat ini. Silakan coba kembali nanti.', 'Registrasi');
          }, 650);
          return;
        }
        nodes[i].classList.add('running');
        i++;
        setTimeout(next, 700 + Math.random() * 350);
      }
      next();
    });

    submit.dataset.label = submit.innerHTML;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
