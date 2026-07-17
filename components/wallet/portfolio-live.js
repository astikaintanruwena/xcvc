/* ============================================================
   AUREX — Portfolio Value Live (portfolio-live.js)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl".
   Menjamin SETIAP transaksi (penarikan, penyetoran, konfirmasi
   perdagangan) MEMINDAHKAN Portfolio Value persis sebesar
   nilainya — untuk nominal BERAPA PUN, termasuk di atas
   Rp 50 miliar per transaksi, seperti bursa sungguhan.

   Latar teknis: BalanceSync mengecualikan entri ledger ekstrem
   (|delta| > maxTxDeltaIdr) demi menetralisir entri korup
   satuan (pernah −Rp 8,2 triliun). Dampak samping: transaksi
   SAH bernilai besar ikut tersaring, sehingga Portfolio Value
   tampak "tidak berkurang" setelah penarikan besar.

   Cara kerja (100% additif, runtime saja — file lama tak diubah):
   1. TAMPILAN PECAHAN pada API publik BalanceSim.txs(): entri
      berprovenance sah (ref WD-/DP-/DEP-/ORD-/TRF-) di pita
      (cap, hardCap] dipecah menjadi beberapa potong ≤ cap
      dengan JUMLAH MATEMATIS PERSIS sama. BalanceSync menjumlah
      potongan itu seperti biasa → Portfolio Value ikut setiap
      transaksi. Entri korup raksasa (> hardCap) atau tanpa ref
      sah TETAP tersaring seperti sebelumnya.
      Ledger asli, riwayat, status & notifikasi tidak pernah
      ditulis ulang — yang dibungkus hanya SALINAN baca.
   2. PENJAGA PLAFON LIVE (capture-phase): permintaan penarikan
      yang melebihi saldo portofolio saat ini ditolak dengan
      pesan "Saldo Tidak Cukup" sebelum alur verifikasi berjalan.
      Saldo live memperhitungkan penarikan yang sedang diproses
      bank (terkunci sesaat), persis perilaku bursa.

   Akun lain: pasif total — tidak dibungkus, tidak dijaga.
   Pelepasan: hapus file ini + 1 tag script di dashboard/index.html;
   sistem kembali persis seperti semula tanpa sisa apa pun.
   ============================================================ */
(function () {
  'use strict';
  const global = window;
  const TARGET = 'astikaratukl';

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : '';
    } catch (e) { return ''; }
  }
  function isTarget() { return username() === TARGET; }

  /* Batas mengikuti satu sumber konfigurasi (bila ada); bawaan
     identik dengan nilai yang dipakai BalanceSync. */
  function cap() {
    try {
      const c = global.ACCOUNT_BALANCE;
      if (c && typeof c.maxTxDeltaIdr === 'number' && c.maxTxDeltaIdr > 0) return c.maxTxDeltaIdr;
    } catch (e) { /* noop */ }
    return 50000000000; /* Rp 50 miliar */
  }
  /* Di atas ini entri tetap dianggap korup satuan (contoh nyata:
     −Rp 8,2 triliun). Pita (cap, cap×5] cukup untuk SEMUA gerak
     sah akun ini (plafon penarikan Rp 148,5 miliar; settle
     perdagangan hingga ±$15 juta). */
  function hardCap() { return cap() * 5; }

  /* Provenance sah: referensi yang memang diterbitkan jalur
     transaksi platform (format PREFIX-YYYYMMDD-NNN…). */
  const REF_OK = /^(WD|DP|DEP|ORD|TRF)-\d{8}-\d{3,}$/;
  function legitEntry(t) {
    if (!t || typeof t !== 'object') return false;
    if (['deposit', 'withdraw', 'buy', 'sell'].indexOf(t.kind) === -1) return false;
    return typeof t.ref === 'string' && REF_OK.test(t.ref);
  }

  function cloneTx(t) {
    const c = {};
    for (const k in t) c[k] = t[k];
    return c;
  }

  /* Pecah SATU entri menjadi potongan ≤ cap, jumlah persis sama. */
  function splitTx(t, d, pieces) {
    const out = [];
    let left = d;
    for (let i = pieces; i > 0; i--) {
      const part = Math.round(left / i);
      left -= part;
      const c = cloneTx(t);
      c.idrDelta = part;
      out.push(c);
    }
    return out;
  }

  /* View pecahan atas salinan ledger (dipakai BalanceSync untuk
     menjumlah). Entri normal lolos apa adanya — identitas objek
     & urutan dipertahankan. */
  function chunkList(list) {
    const out = [];
    const cp = cap(), hc = hardCap();
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const d = t && typeof t.idrDelta === 'number' && isFinite(t.idrDelta) ? t.idrDelta : 0;
      const mag = d < 0 ? -d : d;
      if (mag > cp && mag <= hc && legitEntry(t)) {
        const pieces = Math.ceil(mag / cp);
        const parts = splitTx(t, d, pieces);
        for (let p = 0; p < parts.length; p++) out.push(parts[p]);
      } else {
        out.push(t);
      }
    }
    return out;
  }

  /* ---------------- 1) pembungkus BalanceSim.txs() ---------------- */
  function armWrapper() {
    if (!isTarget()) return false;
    const BS = global.BalanceSim;
    if (!BS || typeof BS.txs !== 'function' || BS.__plvWrapped) return !!(BS && BS.__plvWrapped);
    const orig = BS.txs.bind(BS);
    BS.txs = function () {
      const list = orig();
      try { return chunkList(list); } catch (e) { return list; }
    };
    BS.__plvWrapped = 1;
    return true;
  }

  /* ---------------- 2) penjaga plafon penarikan live ---------------- */
  function bridgedRefs() {
    const seen = {};
    try {
      const list = global.BalanceSim && typeof global.BalanceSim.txs === 'function' ? global.BalanceSim.txs() : [];
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (t && t.kind === 'withdraw' && t.ref) seen[t.ref] = true;
      }
    } catch (e) { /* noop */ }
    return seen;
  }
  function lockedWithdrawals() {
    /* penarikan yang sudah diajukan namun BELUM masuk ledger
       (jembatan ≤ 2,5 dtk) — ikut mengunci saldo sesaat */
    let locked = 0;
    try {
      if (global.WdSim && typeof global.WdSim.records === 'function') {
        const bridged = bridgedRefs();
        const recs = global.WdSim.records();
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i];
          if (r && typeof r.amount === 'number' && !bridged[r.id]) locked += r.amount;
        }
      }
    } catch (e) { /* noop */ }
    return locked;
  }
  function liveAvail() {
    let v = 0;
    try {
      const S = global.BalanceSync;
      if (S && typeof S.mainIdr === 'function') v = S.mainIdr();
    } catch (e) { /* noop */ }
    if (!(v > 0)) {
      try { v = global.DashData.totals(username()).fiat.IDR; } catch (e) { v = 0; }
    }
    v -= lockedWithdrawals();
    return v > 0 ? v : 0;
  }

  function armGuard() {
    if (armGuard.done) return;
    armGuard.done = true;
    document.addEventListener('click', (e) => {
      if (!isTarget()) return; /* akun lain: pasif total */
      const btn = e.target && e.target.closest ? e.target.closest('#wds-next') : null;
      if (!btn) return;
      const inp = document.querySelector('#wds-amt');
      const n = inp ? parseInt((inp.value || '').replace(/[^0-9]/g, ''), 10) || 0 : 0;
      if (!n) return; /* biarkan validasi asli menangani */
      if (n > liveAvail()) {
        e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        else if (e.stopPropagation) e.stopPropagation();
        try { global.Toast.error('Jumlah melebihi saldo IDR yang tersedia.', 'Saldo Tidak Cukup'); } catch (e2) { /* noop */ }
      }
    }, true); /* capture: berjalan SEBELUM listener asli */
  }

  /* ---------------- lifecycle ---------------- */
  function init() {
    if (!isTarget()) return;
    armWrapper();
    armGuard();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* jaga-jaga: pasang ulang bila API diganti pasca-boot */
  setInterval(() => { if (isTarget()) armWrapper(); }, 1500);

  global.PortfolioLive = {
    active() { return isTarget() && !!(global.BalanceSim && global.BalanceSim.__plvWrapped); },
    cap,
    hardCap,
    liveAvail
  };
  try { if (isTarget()) console.info('[AUREX] PortfolioLive v1 aktif — setiap transaksi memindahkan Portfolio Value'); } catch (e) { /* noop */ }
})();
