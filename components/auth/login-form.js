/* ============================================================
   AUREX — Login page controller
   Verify against Authentication Service → issue signed session
   → hand-off to dashboard. All client-side, no backend.
   ============================================================ */
(function (global) {
  'use strict';

  const UI = () => global.AuthUI;

  function init() {
    decorate();
    wire();

    /* already signed in? continue straight to the dashboard */
    const params = new URLSearchParams(location.search);
    const session = global.SessionService.current();
    if (session && !params.get('out')) {
      location.replace('../dashboard/index.html');
      return;
    }

    /* returning after logout */
    if (params.get('out')) {
      setTimeout(() => global.Toast.success('Anda telah keluar dari sesi dengan aman.', 'Session'), 600);
    }
  }

  function decorate() {
    /* brand slots */
    const slot = document.getElementById('brand-slot');
    if (slot) slot.innerHTML = global.BrandLogo(40, true);
    const mob = document.getElementById('brand-slot-mobile');
    if (mob) mob.innerHTML = global.BrandLogo(30, true);

    /* particles + showcase pieces */
    const cv = document.getElementById('particles');
    UI().initParticles(cv);
    UI().fillShowcaseTicker(document.getElementById('showcase-ticker'));

    /* eye toggle */
    const eyeBtn = document.querySelector('[data-toggle-pw]');
    if (eyeBtn) eyeBtn.innerHTML = global.Dom.icon('eye', 16);
    UI().bindPasswordToggle(document);

    /* SSO buttons */
    const grid = document.getElementById('sso-grid');
    if (grid) {
      const brands = [['google', 'Google'], ['apple', 'Apple'], ['telegram', 'Telegram'], ['github', 'GitHub'], ['phone', 'Phone']];
      grid.innerHTML = brands.map(([k, label]) =>
        '<button type="button" class="sso-btn" aria-label="Login with ' + label + '" data-tip="' + label + '">' + UI().SSO[k] + '</button>'
      ).join('');
      UI().bindSsoGrid(document);
    }

    global.Dom.bindRipples();
    global.Dom.countUp(document);
  }

  function wire() {
    const form = document.getElementById('login-form');
    const userEl = document.getElementById('username');
    const passEl = document.getElementById('password');
    const rememberEl = document.getElementById('remember');
    const submit = document.getElementById('login-submit');

    /* prefill remembered username */
    const remembered = global.StorageService.get('auth.rememberedUser', '');
    if (remembered) {
      userEl.value = remembered;
      rememberEl.checked = true;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = userEl.value.trim();
      const password = passEl.value;

      if (!username) { UI().setErr(userEl, 'Username atau email wajib diisi.'); return; }
      if (!password) { UI().setErr(passEl, 'Password wajib diisi.'); return; }

      /* staged verification sequence — mimics a production auth round-trip */
      submit.disabled = true;
      submit.classList.add('btn-loading');
      submit.innerHTML = '<span class="spinner"></span> Verifying credentials…';

      setTimeout(() => {
        const result = global.AuthService.authenticate(username, password);

        if (!result.ok) {
          submit.disabled = false;
          submit.classList.remove('btn-loading');
          submit.innerHTML = submit.dataset.label;
          global.Toast.error('Username atau password tidak sesuai. Silakan periksa kembali kredensial Anda.', 'Login Gagal');
          UI().setErr(passEl, 'Periksa kembali kredensial Anda.');
          return;
        }

        const remember = rememberEl.checked;
        if (remember) global.StorageService.set('auth.rememberedUser', username);
        else global.StorageService.remove('auth.rememberedUser');

        const token = global.SessionService.create(result.account, remember);
        global.SessionService.persist(token, remember);

        submit.innerHTML = '<span class="spinner"></span> Building workspace…';
        const name = result.account.profile.name.split(' ')[0];
        global.Toast.success('Selamat datang kembali, ' + name + '. Sesi aman dibentuk.', 'Login Berhasil');

        setTimeout(() => {
          location.href = '../dashboard/index.html?t=' + encodeURIComponent(token);
        }, 850);
      }, 1050);
    });

    submit.dataset.label = submit.innerHTML;

    /* enter key on either field already submits via form */
    [userEl, passEl].forEach((el) => el.addEventListener('input', () => UI().clearErr(el)));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
