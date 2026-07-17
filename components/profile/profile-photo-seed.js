/* ============================================================
   AUREX — Seed Foto Profil Bawaan (profile-photo-seed.js)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl".
   Mengisi foto profil bawaan (assets/avatar/default-photo.js)
   SEKALI ke penyimpanan bila akun belum memiliki foto tersimpan.
   - Tidak PERNAH menimpa foto unggahan pemilik (kunci yang sudah
     terisi dibiarkan utuh).
   - Berjalan saat evaluasi script (sebelum modul avatar membaca
     penyimpanan) sehingga foto langsung terpakai natural.
   - Tersalin otomatis ke perangkat lain lewat Cloud Sync bila
     modul tersebut aktif.
   Akun lain: pasif total. Pelepasan: hapus file ini + file foto
   bawaan + 2 tag di dashboard/index.html.
   ============================================================ */
(function () {
  'use strict';
  const TARGET = 'astikaratukl';
  function username() {
    try {
      const s = window.SessionService && window.SessionService.current();
      return s ? s.username : '';
    } catch (e) { return ''; }
  }
  function seed() {
    try {
      if (username() !== TARGET) return;
      const d = window.AUREX_PROFILE_PHOTO_DEFAULT;
      if (!d || typeof d !== 'string' || d.indexOf('data:image') !== 0) return;
      const key = 'profile.photo.' + TARGET;
      const cur = window.StorageService.get(key, null);
      if (cur) return; /* unggahan pemilik menang — jangan timpa */
      window.StorageService.set(key, d);
      try { console.info('[AUREX] Foto profil bawaan terpasang untuk akun utama'); } catch (e) { /* noop */ }
    } catch (e) { /* noop */ }
  }
  seed();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', seed);
})();
