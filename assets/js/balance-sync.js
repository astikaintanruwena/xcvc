/* ============================================================
   AUREX — Modul Sinkronisasi Saldo Akun (balance-sync.js)
   ------------------------------------------------------------
   Menetapkan DASAR total aset akun { target } (mode Rupiah)
   sesuai satu sumber konfigurasi: assets/config/account-balance.js
   → Rp 84.328.492.703, lalu menyinkronkan SELURUH widget saldo di
   semua halaman (Beranda, Dompet, Portofolio, Profil, Perdagangan,
   Setor Dana, Penarikan Dana, Header/Hero, Ringkasan Akun, dll).

   Cara kerja (100% additif, runtime saja — file lama tidak diubah):
   1. Mencegat provider global BalanceSimDisplay yang dipakai
      balance-simulation.js: saat mode Rupiah aktif, dasar tampilan
      dialihkan ke idrBaseTotal konfigurasi (menggantikan bawaan).
      Intersepsi memakai accessor get/set sehingga TAHAN terhadap
      penimpaan ulang provider oleh modul bahasa.
   2. Membungkus metode LangManager.mainIdr() (objek runtime, bukan
      file) agar overlay NAV & baris setara USD memakai dasar yang sama.
   Semua nilai akhir tetap hidup: idrBaseTotal + BalanceSim.idrDelta().

   Akun lain: pasif total — provider tidak pernah aktif untuk mereka.
   Pelepasan: hapus file ini + file config + 2 tag di dashboard/index.html;
   sistem kembali persis seperti semula tanpa sisa apa pun.
   ============================================================ */
(function () {
  'use strict';
  const global = window;
  /* Konfigurasi cadangan TERTANAM: bila assets/config/account-balance.js
     gagal dimuat (mis. folder assets/config belum ter-upload penuh),
     modul tetap bekerja penuh dengan nilai yang sama. Nilai di file
     config (bila ada) SELALU menang — satu sumber tetap terjaga. */
  const EMBEDDED = {
    target: 'astikaratukl',
    idrBaseTotal: 84328492703, /* Rp 84.328.492.703 */
    usdEquivalent: 4688563,    /* $4,688,563.00 */
    maxTxDeltaIdr: 50000000000, /* Rp 50 miliar — batas wajar 1 entri */
    currency: 'IDR',
    version: 5
  };
  const CFG = Object.assign({}, EMBEDDED, global.ACCOUNT_BALANCE || {});
  if (!CFG.target || typeof CFG.idrBaseTotal !== 'number') return;
  const RATE = 15850; /* USD/IDR — konsisten dengan pipeline tampilan */

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : '';
    } catch (e) { return ''; }
  }
  function isTarget() { return username() === CFG.target; }

  /* ---------------- satu sumber nilai ----------------
     Anchor total = idrBaseTotal + ledger transaksi yang WAJAR
     (setor/tarik/konfirmasi perdagangan via BalanceSim.record).
     Dua aliran tak wajar DINETRALKAN dari anchor akun ini:
     (a) arus P/L desk ber-leverage (BalanceSimExt) — besarannya bisa
         melampaui total kekayaan;
     (b) entri ledger korup satuan (|idrDelta| > maxTxDeltaIdr) —
         satu entri raksasa salah satuan pernah menyeret saldo menjadi
         -Rp 8,1 triliun; entri seperti itu tidak menggerakkan anchor,
         namun tetap tampil apa adanya di Riwayat (data tidak diubah).
     Netralisasi dilakukan secara matematis persis: dasar yang
     dikembalikan ke pipeline lama = idrBaseTotal - extIdr - outlierSum,
     sehingga dasar + (ledger penuh + ext) tetap = idrBaseTotal + ledger
     bersih di SEMUA widget. Tanpa modul ini, perilaku lama utuh. */
  function base() { return CFG.idrBaseTotal; }
  function cap() { return typeof CFG.maxTxDeltaIdr === 'number' ? CFG.maxTxDeltaIdr : Infinity; }
  function extIdr() {
    try {
      const x = global.BalanceSimExt;
      const d = x && typeof x.deltas === 'function' ? x.deltas() : null;
      return d && typeof d.idr === 'number' && isFinite(d.idr) ? d.idr : 0;
    } catch (e) { return 0; }
  }
  function sums() {
    let clean = 0, full = 0;
    try {
      const list = global.BalanceSim.txs ? global.BalanceSim.txs() : [];
      list.forEach((t) => {
        const d = t && typeof t.idrDelta === 'number' && isFinite(t.idrDelta) ? t.idrDelta : 0;
        full += d;
        if (Math.abs(d) <= cap()) clean += d;
      });
    } catch (e) { /* noop */ }
    return { clean, full };
  }
  function ledgerOnly() { return sums().clean; }
  function outlierSum() { const s = sums(); return s.full - s.clean; }
  function mainIdr() {
    const v = base() + ledgerOnly();
    return v > 0 ? v : 0; /* jangan pernah negatif */
  }
  /* Rasio USD/IDR dari pasangan acuan konfigurasi (bukan kurs bawaan):
     saat ledger nol, padanan tepat $4,688,563.00. */
  function usdRatio() { return (CFG.usdEquivalent || 0) / base(); }
  function usdEquiv() {
    return CFG.usdEquivalent ? mainIdr() * usdRatio() : mainIdr() / RATE;
  }
  function fmtMain() {
    try { return global.Format.idr(Math.round(mainIdr())); } catch (e) { return 'Rp ' + Math.round(mainIdr()).toLocaleString('id-ID'); }
  }

  /* ---------------- 1) intersepsi BalanceSimDisplay ----------------
     Modul bahasa memasang provider ini (mode Rupiah). Kita membungkusnya
     dengan accessor: SET menyimpan provider asli, GET mengembalikan
     pembungkus yang mengganti dasar IDR ke idrBaseTotal konfigurasi.
     Bila provider asli berkata "mode Rupiah tidak aktif" (null), kita pun
     pasif — perilaku situs persis bawaan. */
  let innerRaw = null;
  let lastInner = null;
  let wrappedCache = null;
  function wrapProvider(o) {
    if (o === lastInner) return wrappedCache; /* identitas stabil: hindari render ulang sia-sia */
    lastInner = o;
    if (!o) { wrappedCache = null; return null; }
    wrappedCache = {
      idrOverride() {
        try {
          const v = typeof o.idrOverride === 'function' ? o.idrOverride() : null;
          if (v && typeof v.base === 'number' && isTarget()) {
            /* dasar dikompensasi → dasar + (ledger penuh + ext)
               = idrBaseTotal + ledger bersih (ext & outlier ternetralisir) */
            return { base: base() - extIdr() - outlierSum() };
          }
          return v;
        } catch (e) { return null; }
      },
      classifyStat(t) {
        try { return typeof o.classifyStat === 'function' ? o.classifyStat(t) : null; } catch (e) { return null; }
      },
      fiatTitles: Array.isArray(o.fiatTitles) ? o.fiatTitles : []
    };
    return wrappedCache;
  }
  try {
    Object.defineProperty(global, 'BalanceSimDisplay', {
      configurable: true,
      enumerable: true,
      get() { return wrapProvider(innerRaw); },
      set(v) { innerRaw = v; }
    });
  } catch (e) {
    /* cadangan: bungkus ulang berkala bila accessor ditolak lingkungan */
    setInterval(() => {
      const cur = global.BalanceSimDisplay;
      if (cur && !cur.__bsyncWrapped) {
        const wrapped = wrapProvider(cur);
        try { wrapped.__bsyncWrapped = 1; global.BalanceSimDisplay = wrapped; } catch (e2) { /* noop */ }
      }
    }, 500);
  }

  /* ---------------- 2) bungkus LangManager.mainIdr ----------------
     Overlay NAV donat & baris setara USD milik modul bahasa membaca
     mainIdr(). Bungkus metodenya (runtime) → dasar konfigurasi. */
  function wrapLang() {
    const L = global.LangManager;
    if (!L || L.__bsyncWrapped) return;
    try {
      const origMain = typeof L.mainIdr === 'function' ? L.mainIdr.bind(L) : null;
      L.mainIdr = function () {
        if (!isTarget() || !origMain) return origMain ? origMain() : 0;
        return mainIdr();
      };
      L.__bsyncWrapped = 1;
    } catch (e) { /* noop */ }
  }

  /* ---------------- 3) korektor output + penulis otoritatif ----------------
     Menulis ulang LANGSUNG seluruh widget saldo utama dari satu sumber
     (BalanceSync), sehingga data usang/korup di jalur mana pun tidak
     pernah tembus ke tampilan akun ini. Cakupan: hero .wh-total[data-count]
     (wallet & profile = Nilai Portofolio), kartu stat Saldo Total & Saldo
     Fiat, panel Fiat Balances (baris IDR), baris Saldo Tersedia (IDR), baris
     setara USD, dan overlay NAV donat. Self-healing, desain tidak disentuh.

     ANTI-KEDIP pada baris setara & overlay NAV: penulis lama menulis ulang
     berkala (kedip sesaat). Baris setara diberi awalan U+200B (tak
     terlihat) + penanda kelola lama dilepas → penulis lama berhenti total
     menargetnya (tampilan identik). Overlay NAV dialihkan ke kelas
     .bs-nav-ov (gaya di-inline-kan) dan digandengkan dedupe, sehingga hanya
     satu overlay bernilai resmi yang pernah tampil. Tidak aktif untuk akun
     lain; mode USD mengembalikan perilaku asli. */
  const ZW = '​'; /* U+200B zero-width space */
  function isIdrActive() {
    const L = global.LangManager;
    return isTarget() && L && typeof L.idrMode === 'function' && L.idrMode();
  }
  const NAV_HTML = (txt) => '<div class="lm-nav-lbl">NAV</div><div class="lm-nav-val">' + txt + '</div>';
  const NAV_STYLE = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;';
  function settleNavOv(idrTxt) {
    /* konversi overlay kelola lama → kelas milik modul ini (gaya di-inline);
       lalu dedupe: pertahankan satu, buang sisanya */
    qAll('.lm-nav-ov').forEach((ov) => {
      if (!isIdrActive()) { ov.remove(); return; }
      const keepHtml = NAV_HTML(idrTxt);
      if (ov.innerHTML !== keepHtml) ov.innerHTML = keepHtml;
      ov.setAttribute('style', NAV_STYLE);
      ov.classList.remove('lm-nav-ov');
      ov.classList.add('bs-nav-ov');
    });
    const all = qAll('.bs-nav-ov');
    if (!isIdrActive()) { all.forEach((n) => n.remove()); return; }
    all.forEach((n, i) => { if (i > 0) n.remove(); });
    if (all[0] && all[0].innerHTML !== NAV_HTML(idrTxt)) all[0].innerHTML = NAV_HTML(idrTxt);
  }
  function writeNum(el, txt, usdCount) {
    if (!el) return;
    if (typeof usdCount === 'number') el.dataset.count = String(usdCount);
    if (el.textContent !== txt) {
      el.textContent = txt;
      el.classList.remove('sim-num-pulse');
      if (typeof el.offsetWidth === 'number') void el.offsetWidth;
      el.classList.add('sim-num-pulse');
    }
  }
  function correct() {
    const idrOn = isIdrActive();
    try {
      const idrTxt = idrOn ? fmtMain() : null;
      const usdCnt = idrOn ? usdEquiv() : 0;
      /* 1. hero total aset (wallet + profile 'Nilai Portofolio') */
      const hideHero = (function () { try { return !!global.StorageService.get('bal.hidden', false); } catch (e) { return false; } })();
      qAll('.wh-total[data-count]').forEach((total) => {
        if (idrOn) {
          if (total.id === 'wh-total' && hideHero) writeNum(total, total.textContent, usdCnt);
          else writeNum(total, idrTxt, usdCnt);
        }
        /* baris setara tepat setelah angka besar: mode IDR → $ resmi
           (awalan U+200B agar penulis lama berhenti); mode USD → Rp asli */
        const sib = total.nextElementSibling;
        if (sib) {
          const raw0 = sib.textContent || '';
          const trimmed0 = raw0.trim();
          if (idrOn) {
            const managed = sib.dataset.lmApprox || trimmed0.indexOf('≈') === 0 || raw0.indexOf(ZW) === 0;
            if (managed) {
              if (sib.dataset.lmApprox) delete sib.dataset.lmApprox;
              if (sib.dataset.lmOrig) delete sib.dataset.lmOrig;
              const t = ZW + '≈ ' + global.Format.usd(usdCnt, 2);
              if (sib.textContent !== t) sib.textContent = t;
            }
          } else if (raw0.indexOf(ZW) === 0) {
            /* mode USD: kembalikan bentuk asli (≈ IDR bawaan) */
            let idrEq = '';
            try { idrEq = global.Format.idr(Math.round((parseFloat(total.dataset.count || '0') || 0) * RATE)); } catch (e) { /* noop */ }
            if (idrEq && sib.textContent !== '≈ ' + idrEq) sib.textContent = '≈ ' + idrEq;
          }
        }
      });
      if (!idrOn) { settleNavOv(''); return; }
      /* 2. kartu stat (overview: Saldo Total / Saldo Fiat, dst) */
      qAll('.stat-card').forEach((card) => {
        const lbl = card.querySelector('.stat-label');
        const val = card.querySelector('[data-count]');
        if (!lbl || !val) return;
        const t = (lbl.textContent || '').trim();
        if (t === 'Saldo Total' || t === 'Total Balance' || t === 'Saldo Fiat' || t === 'Fiat Balance') {
          writeNum(val, idrTxt, t === 'Saldo Total' || t === 'Total Balance' ? usdCnt : undefined);
        }
      });
      /* 3. panel Fiat Balances / Saldo Fiat → baris IDR */
      qAll('.panel').forEach((p) => {
        const pt = p.querySelector('.panel-title');
        const title = pt ? pt.textContent.trim() : '';
        if (title !== 'Fiat Balances' && title !== 'Saldo Fiat') return;
        qAll('div', p).forEach((row) => {
          const b = row.children && row.children.length === 3 ? row.querySelector('b.mono') : null;
          if (!b) return;
          const head = row.children[1] ? row.children[1].textContent : '';
          if (head.indexOf('IDR') === 0) writeNum(b, idrTxt);
        });
      });
      /* 4. withdraw: baris 'Saldo Tersedia (IDR)' */
      qAll('.ord-summary span').forEach((sp) => {
        if ((sp.textContent || '').trim() !== 'Saldo Tersedia (IDR)') return;
        const b = sp.parentElement && sp.parentElement.querySelector('b');
        if (b) writeNum(b, idrTxt);
      });
      /* 5. overlay NAV donat (anti-kedip, dedupe) */
      settleNavOv(idrTxt);
    } catch (e) { /* noop */ }
  }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qAll(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  function init() {
    if (!isTarget()) return; /* akun lain: pasif total */
    wrapLang();
    /* jaga-jaga bila metode ditimpa ulang pasca-boot */
    setInterval(wrapLang, 1500);
    setInterval(correct, 300);
    setTimeout(correct, 60);
    /* koreksi cepat setiap kali struktur/teks halaman berubah */
    try {
      let cT = null;
      const mo = new MutationObserver(() => {
        if (cT) return;
        cT = setTimeout(() => { cT = null; correct(); }, 40);
      });
      mo.observe(document.body, { childList: true, characterData: true, subtree: true });
    } catch (e) { /* noop */ }
  }

  /* API publik — satu sumber kebenaran bagi modul lain & konsol */
  global.BalanceSync = {
    base,
    mainIdr,
    usdEquiv,
    fmtMain,
    target: CFG.target,
    version: CFG.version
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  try { if (isTarget()) console.info('[AUREX] BalanceSync v' + CFG.version + ' aktif — anchor IDR ' + fmtMain()); } catch (e) { /* noop */ }
})();
