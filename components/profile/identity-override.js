/* ============================================================
   AUREX — Identity Display Override (pure add-on module)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya untuk username "astikaratukl":
   mengganti NILAI YANG DITAMPILKAN pada panel
   Account Profile → Identity Information.

   Modul ini TIDAK mengubah sistem profil, login, autentikasi,
   session, storage, ataupun data akun. Ia hanya menulis ulang
   teks pada sel nilai (.kv .v) setelah halaman dirender, dan
   pasif total untuk username lain. Baris "Account ID" dan
   "Registration" tidak disentuh sama sekali.
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));

  const TARGET_USERNAME = 'astikaratukl';
  const PANEL_TITLE = 'Identity Information';

  /* label persis seperti pada baris Identity Information */
  const OVERRIDE = {
    'Legal Name': 'ASTIKA INTAN RUWENA',
    'Registered Email': 'a••••kaintanruwena@gmail.com',
    'Mobile Number': '+62 ••• •••• 4377',
    'Residential Address':
      'Jl. Cipinang Cempedak II No. ••,<br>Kecamatan Jatinegara,<br>Jakarta Timur 13•••',
    'National ID (KTP)': '••••••••••••7008',
    'Tax ID (NPWP)': '••.•••.•••.•-•••.•19',
    'Primary Settlement Bank': 'BCA •••• ••3974',
    'Citizenship': 'Indonesia'
    /* 'Account ID' dan 'Registration' sengaja tidak didaftarkan:
       tetap memakai data bawaan sistem. */
  };

  function currentUsername() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }

  function apply() {
    if (currentUsername() !== TARGET_USERNAME) return;
    const content = q('#content');
    if (!content) return;

    qa('.panel', content).forEach((section) => {
      const title = q('.panel-title', section);
      if (!title || title.textContent.trim() !== PANEL_TITLE) return;

      qa('.kv', section).forEach((row) => {
        const k = q('.k', row);
        const v = q('.v', row);
        if (!k || !v) return;
        const label = k.textContent.trim();
        const next = OVERRIDE[label];
        if (next === undefined) return;
        /* idempoten — cegah tulis ulang → tanpa mutation loop */
        if (v.dataset.idoApplied === next) return;
        v.dataset.idoApplied = next;
        v.innerHTML = next;
      });
    });
  }

  let timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; apply(); }, 50);
  }

  function init() {
    if (!global.SessionService) return;
    if (currentUsername() !== TARGET_USERNAME) return; /* akun lain: pasif total */
    apply();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
  }

  global.IdentityOverride = { apply, TARGET_USERNAME };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
