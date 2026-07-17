/* ============================================================
   AUREX — Konfigurasi Sinkronisasi Basis Data Cloud (cloud-sync.js)
   ------------------------------------------------------------
   SATU tempat untuk menghubungkan platform ke basis data eksternal
   (Supabase / Firebase Realtime Database / backend REST sendiri),
   sehingga seluruh data akun utama tersimpan persisten di server
   dan tersinkron antar perangkat (HP, laptop, browser lain,
   mode incognito, jaringan berbeda).

   STATUS: NONAKTIF secara bawaan (enabled:false). Platform
   berperilaku PERSIS seperti sebelumnya sampai Anda mengisi
   kredensial provider di bawah lalu mengubah enabled:true.
   Panduan lengkap langkah-demi-langkah: docs/CLOUD-SYNC-SETUP.md

   Catatan keamanan: password TIDAK pernah disimpan ke cloud —
   login tetap 100% lokal (SHA-256). Hanya data tampilan akun
   (saldo ledger, riwayat, pengaturan, avatar, dsb) yang disalin.
   ============================================================ */
(function () {
  'use strict';
  window.AUREX_CLOUD_SYNC = {
    /* tombol utama: ubah menjadi true setelah kredensial terisi */
    enabled: false,

    /* 'supabase' | 'firebase' | 'custom' */
    provider: 'supabase',

    /* akun yang datanya disinkronkan (akun lain: tidak tersentuh) */
    target: 'astikaratukl',

    /* ---- SUPABASE (disarankan; free tier) ----
       1. Buat project di supabase.com → Project Settings → API
       2. Salin "Project URL" dan "anon public key" ke bawah.
       3. Jalankan SQL pembuatan tabel (ada di docs/CLOUD-SYNC-SETUP.md). */
    supabase: {
      url: '',        /* contoh: https://abcdefgh.supabase.co */
      anonKey: '',    /* anon/public key dari dashboard Supabase */
      table: 'aurex_store'
    },

    /* ---- FIREBASE Realtime Database (alternatif) ----
       databaseURL dari console Firebase (Realtime Database). */
    firebase: {
      databaseURL: '', /* contoh: https://nama-project-default-rtdb.firebaseio.com */
      secret: ''       /* kosongkan bila rules read/write publik; atau isi
                          database secret / token untuk rules terbatas */
    },

    /* ---- BACKEND REST SENDIRI (alternatif) ----
       Kontrak minimal:
         GET  {pullUrl}?username=<u>  → [{key,value,rev,updated_at,device}]
         POST {pushUrl}  body {username, rows:[{key,value,rev,updated_at,device}]}
       (Appwrite / VPS / serverless function dapat dipetakan ke kontrak ini) */
    custom: {
      pullUrl: '',
      pushUrl: '',
      authHeader: ''    /* opsional: nilai header Authorization */
    },

    /* parameter operasional — nilai bawaan sudah optimal */
    pollMs: 8000,          /* jeda tarik pembaruan dari server */
    pushDebounceMs: 600,   /* burst penulisan lokal digabung 1 kirim */
    reloadMinGapMs: 60000, /* jarak minimum antar penyegaran halaman otomatis */
    routeSync: true,       /* pulihkan halaman terakhir di perangkat baru */
    version: 1
  };
})();
