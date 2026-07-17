/* ============================================================
   AUREX — Account recovery page controller
   ============================================================ */
(function (global) {
  'use strict';

  const UI = () => global.AuthUI;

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
    global.Dom.bindRipples();
    global.Dom.countUp(document);
  }

  function wire() {
    const form = document.getElementById('forgot-form');
    const email = document.getElementById('f-email');
    const username = document.getElementById('f-username');
    const submit = document.getElementById('forgot-submit');
    submit.dataset.label = submit.innerHTML;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        UI().setErr(email, 'Masukkan alamat email yang valid.'); valid = false;
      }
      if (username.value.trim().length < 4) {
        UI().setErr(username, 'Masukkan username akun Anda.'); valid = false;
      }
      if (!valid) return;

      submit.disabled = true;
      submit.classList.add('btn-loading');
      submit.innerHTML = '<span class="spinner"></span> Memverifikasi identitas…';

      /* simulate verification round-trip — never confirms account existence */
      setTimeout(() => {
        submit.innerHTML = '<span class="spinner"></span> Mengirim instruksi…';
        setTimeout(() => {
          submit.disabled = false;
          submit.classList.remove('btn-loading');
          submit.innerHTML = submit.dataset.label;
          email.value = '';
          username.value = '';
          global.Toast.success('Jika informasi akun valid, instruksi pemulihan akan dikirim.', 'Recovery');
        }, 900);
      }, 1100);
    });

    [email, username].forEach((el) => el.addEventListener('input', () => UI().clearErr(el)));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
