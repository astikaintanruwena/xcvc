/* ============================================================
   AUREX — Konfigurasi Saldo Akun (SATU SUMBER KEBENARAN)
   ------------------------------------------------------------
   Berlaku khusus untuk { target }. Seluruh modul sinkronisasi
   saldo (balance-sync.js) membaca nilai DARI FILE INI, sehingga
   setiap halaman yang menampilkan saldo / total aset selalu
   memakai angka yang sama.

   Nilai di bawah adalah DASAR total aset akun (mode Rupiah) beserta
   pasangan resminya dalam Dolar AS. Setiap aktivitas berjalan
   (setor, tarik, konfirmasi perdagangan) diterapkan di atas dasar
   ini; perbandingan USD dihitung proporsional dari pasangan acuan
   (kurs implisit ≈ Rp 17.986/USD).

   Modul dapat dilepas kapan saja: hapus file ini + tag-nya.
   ============================================================ */
window.ACCOUNT_BALANCE = Object.freeze({
  target: 'astikaratukl',
  idrBaseTotal: 84328492703, /* Rp 84.328.492.703 — total aset akun */
  usdEquivalent: 4688563,    /* $4,688,563.00 — pasangan USD resmi  */
  maxTxDeltaIdr: 50000000000, /* Rp 50 miliar — batas wajar satu entri
     ledger; entri di atas batas ini dianggap data korup satuan dan
     TIDAK menggerakkan anchor (riwayat tampilan tidak disentuh) */
  currency: 'IDR',
  version: 5
});
