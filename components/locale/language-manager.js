/* ============================================================
   AUREX — Language & Currency Manager (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   • Pengaturan Bahasa (Settings › Regional & Language) benar-benar
     menerjemahkan SELURUH antarmuka ke Bahasa Indonesia: nav, judul,
     tombol, label, status, panel, tabel, toast, dst. (kamus besar
     di assets/lang/id.js) + format tanggal/waktu/angka Indonesia
     (16 Juli 2026 · 13.45 WIB · Rp 89.000.000).
   • Mode mata uang IDR (Bahasa Indonesia / Base Currency IDR):
     SALDO UTAMA ditampilkan Rp 89.000.000 + perubahan ledger pada
     SEMUA widget saldo (Dashboard, Wallet, Trading, Deposit,
     Withdraw, Portfolio, Header/Hero, Account/Profile, Recent
     Activity) — persis sinkron tanpa refresh, via hook opsional
     BalanceSimDisplay yang sudah ditandai di balance-simulation.js.
   • Kembali ke USD / bahasa lain: data saldo berjalan yang telah
     tersimpan TIDAK berubah; tampilan pulih ke basis semula.
   Akun lain: pasif total (tidak menerjemahkan, tidak mengubah saldo).
   Modul dapat dilepas: hapus file + 3 tag + hook BalanceSimDisplay
   (tanpa hook pun semuanya berjalan seperti semula).
   ============================================================ */
(function (global) {
  'use strict';

  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TARGET = 'astikaratukl';
  const IDR_BASE = 89000000;
  const RATE = 15850;

  let DICT = {}, M_S = {}, M_L = {}, D_L = {};
  let tracked = new Map();   /* node → teks asli (text nodes) */
  let trackedPh = new Map(); /* input → placeholder asli */
  let approx = [];           /* baris ≈ yang kami kelola */
  let observer = null;
  let schedT = null;
  let active = false;        /* translator ON (locale id) */

  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function isTarget() { return username() === TARGET; }
  function locale() {
    if (!isTarget()) return 'en';
    try { return global.StorageService.get('ui.locale.' + TARGET, 'en'); } catch (e) { return 'en'; }
  }
  function currency() {
    if (!isTarget()) return 'USD';
    try { return global.StorageService.get('ui.currency.' + TARGET, 'USD'); } catch (e) { return 'USD'; }
  }
  function idrMode() {
    return isTarget() && (locale() === 'id' || currency() === 'IDR');
  }
  function mainIdr() {
    try { return IDR_BASE + global.BalanceSim.idrDelta(); } catch (e) { return IDR_BASE; }
  }

  /* ---------------- kamus & pola ---------------- */
  function loadDict() {
    try {
      const p = global.AUREX_LOCALE_ID || {};
      DICT = p.DICT || {}; M_S = p.MONTHS_SHORT || {}; M_L = p.MONTHS_LONG || {}; D_L = p.DAYS_LONG || {};
    } catch (e) { /* kamus tidak ada → modul diam */ }
  }

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  let dictKeys = [];
  function prepareKeys() {
    /* kunci terpanjang lebih dulu agar frasa panjang menang */
    dictKeys = Object.keys(DICT).sort((a, b) => b.length - a.length);
  }

  function translateDate(s) {
    /* 'Thursday, 16 July 2026' → 'Kamis, 16 Juli 2026' */
    let m = s.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (m) {
      const mon = M_L[m[3]] || m[3];
      if (D_L[m[1]] && mon) return D_L[m[1]] + ', ' + m[2] + ' ' + mon + ' ' + m[4];
    }
    /* '16 Jul 2026, 08:15' → '16 Juli 2026, 08.15 WIB' */
    m = s.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4}),\s+(\d{1,2}):(\d{2})/);
    if (m) {
      const mon = M_S[m[2]] || m[2];
      return s.replace(m[0], m[1] + ' ' + mon + ' ' + m[3] + ', ' + m[4].padStart(2, '0') + '.' + m[5] + ' WIB');
    }
    /* '16 July 2026' → '16 Juli 2026' */
    m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (m && M_L[m[2]]) return m[1] + ' ' + M_L[m[2]] + ' ' + m[3];
    return s;
  }

  function translateText(raw) {
    if (!raw) return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim();
    if (!core) return raw;
    const dated = translateDate(core);
    if (dated !== core) return lead + dated + trail;
    const hit = DICT[core];
    if (hit) return lead + hit + trail;
    return raw;
  }

  /* ---------------- terjemahan DOM ---------------- */
  function skipAncestor(node) {
    let p = node.parentElement;
    while (p) {
      const t = p.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'CANVAS' || t === 'TEXTAREA' || t === 'CODE' || t === 'PRE') return true;
      if (p.classList && (p.classList.contains('mono') || p.classList.contains('lm-nav-ov'))) return true;
      p = p.parentElement;
    }
    return false;
  }

  function translateNode(node) {
    if (node.nodeType !== 3) return;
    if (skipAncestor(node)) return;
    const raw = node.nodeValue;
    if (!raw || !/[A-Za-z]/.test(raw)) return;
    if (!tracked.has(node)) tracked.set(node, raw);
    const nxt = translateText(raw);
    if (nxt !== raw) node.nodeValue = nxt;
  }

  function translatePlaceholders(root) {
    qa('input[placeholder]', root).forEach((el) => {
      const raw = el.getAttribute('placeholder');
      if (!raw) return;
      if (!trackedPh.has(el)) trackedPh.set(el, raw);
      const nxt = translateText(raw);
      if (nxt !== raw) el.setAttribute('placeholder', nxt);
    });
  }

  function walkTranslate(root) {
    if (!root) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = tw.nextNode())) nodes.push(n);
    nodes.forEach(translateNode);
    translatePlaceholders(root);
    pruneTracked();
  }

  function pruneTracked() {
    if (tracked.size > 4000) {
      tracked.forEach((v, k) => { if (!k.isConnected) tracked.delete(k); });
    }
    if (trackedPh.size > 400) {
      trackedPh.forEach((v, k) => { if (!k.isConnected) trackedPh.delete(k); });
    }
  }

  function restoreAll() {
    tracked.forEach((orig, node) => {
      try { if (node.isConnected) node.nodeValue = orig; } catch (e) { /* noop */ }
    });
    tracked.clear();
    trackedPh.forEach((orig, el) => {
      try { if (el.isConnected) el.setAttribute('placeholder', orig); } catch (e) { /* noop */ }
    });
    trackedPh.clear();
    approx = [];
    qAll('.lm-approx', (n) => n.remove());
    qAll('.lm-nav-ov', (n) => n.remove());
  }
  function qAll(sel, fn) { qa(sel).forEach(fn); }

  /* ---------------- widget saldo IDR tambahan ---------------- */
  function patchApproxLines() {
    if (!idrMode()) return;
    const usdEq = global.Format.usd(mainIdr() / RATE, 2);
    qa('.wh-total[data-count]').forEach((total) => {
      /* baris ≈ setelah angka besar (hero profile & wallet non-#wh-total) */
      let sib = total.nextElementSibling;
      if (sib && sib.textContent && sib.textContent.trim().indexOf('≈') === 0 && !sib.dataset.lmApprox) {
        sib.dataset.lmApprox = '1';
        sib.dataset.lmOrig = sib.textContent;
      }
      if (sib && sib.dataset.lmApprox) {
        const nv = '≈ ' + usdEq;
        if (sib.textContent !== nv) sib.textContent = nv;
      }
    });
  }

  function patchDonutOverlay() {
    const cv = q('#pf-donut');
    if (!cv) return;
    const wrap = cv.parentElement;
    if (!wrap) return;
    if (!idrMode()) { qAll('.lm-nav-ov', (n) => { if (wrap.contains(n)) n.remove(); }); return; }
    wrap.style.position = 'relative';
    let ov = q('.lm-nav-ov', wrap);
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'lm-nav-ov';
      wrap.appendChild(ov);
    }
    const html = '<div class="lm-nav-lbl">NAV</div><div class="lm-nav-val">' + global.Format.idr(Math.round(mainIdr())) + '</div>';
    if (ov.innerHTML !== html) ov.innerHTML = html;
  }

  function patchIdrWidgets() {
    patchApproxLines();
    patchDonutOverlay();
  }

  /* ---------------- hook BalanceSimDisplay ---------------- */
  function installBalanceHook() {
    global.BalanceSimDisplay = {
      idrOverride() { return idrMode() ? { base: IDR_BASE } : null; },
      classifyStat(t) {
        if (t === 'Saldo Total') return 'usd';
        if (t === 'Saldo Fiat') return 'idr';
        return null;
      },
      fiatTitles: ['Saldo Fiat']
    };
    if (global.BalanceSim && global.BalanceSim.refresh) {
      try { global.BalanceSim.refresh(); } catch (e) { /* noop */ }
    }
  }

  /* ---------------- apply / switch ---------------- */
  function refreshPage() {
    /* minta router merender ulang halaman aktif via event hashchange
       (tanpa mengubah hash/routing apa pun) */
    try { window.dispatchEvent(new Event('hashchange')); } catch (e) { /* noop */ }
  }

  function applyNow() {
    if (!isTarget()) return;
    if (locale() === 'id' && !active) {
      active = true;
      walkTranslate(q('#sidebar'));
      walkTranslate(q('.topbar, .header, header'));
      walkTranslate(document.body);
      startObserver();
    } else if (locale() !== 'id' && active) {
      active = false;
      stopObserver();
      restoreAll();
    }
    installBalanceHook();
    patchIdrWidgets();
  }

  function setLocale(l, opts) {
    if (!isTarget()) return;
    opts = opts || {};
    const cur = locale();
    if (l !== 'id') l = 'en';
    if (cur === l) return;
    try { global.StorageService.set('ui.locale.' + TARGET, l); } catch (e) { /* noop */ }
    if (l === 'id') {
      active = false;
      applyNow();
    } else {
      applyNow();
    }
    if (!opts.silent) {
      refreshPage();
      setTimeout(applyNow, 420);
    }
  }
  function setCurrency(c) {
    if (!isTarget()) return;
    c = c === 'IDR' ? 'IDR' : 'USD';
    try { global.StorageService.set('ui.currency.' + TARGET, c); } catch (e) { /* noop */ }
    applyNow();
    refreshPage();
  }

  /* ---------------- observer ---------------- */
  function scheduleTranslate() {
    if (!active) { scheduleExtras(); return; }
    if (schedT) return;
    schedT = setTimeout(() => {
      schedT = null;
      if (!active) return;
      walkTranslate(q('#content'));
      walkTranslate(q('.toast-stack'));
      qa('.deps-overlay, .trsx-overlay, .wds-overlay, .pop').forEach((n) => walkTranslate(n));
      scheduleExtras();
    }, 70);
  }
  let extT = null;
  function scheduleExtras() {
    if (extT) return;
    extT = setTimeout(() => {
      extT = null;
      if (isTarget()) patchIdrWidgets();
    }, 160);
  }
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mut) => {
      let hit = false;
      for (const m of mut) { if (m.addedNodes && m.addedNodes.length) { hit = true; break; } }
      if (hit) scheduleTranslate();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; }
  }

  /* ---------------- wiring Settings ---------------- */
  function syncSettingsUI() {
    const langSel = q('#set-lang');
    if (langSel) {
      langSel.value = locale() === 'id' ? 'Bahasa Indonesia' : 'English (Global)';
    }
    const curSel = q('#set-cur');
    if (curSel) {
      curSel.value = currency() === 'IDR' ? 'IDR — Indonesian Rupiah' : 'USD — US Dollar';
    }
  }
  function hookSettings() {
    document.addEventListener('change', (e) => {
      if (!isTarget()) return;
      if (e.target && e.target.id === 'set-lang') {
        const v = e.target.value;
        if (v === 'Bahasa Indonesia') setLocale('id');
        else setLocale('en');
      }
      if (e.target && e.target.id === 'set-cur') {
        if (/^IDR/.test(e.target.value)) setCurrency('IDR');
        else setCurrency('USD');
      }
    });
    document.addEventListener('click', (e) => {
      if (!isTarget()) return;
      if (e.target && e.target.closest && e.target.closest('#set-save')) {
        syncSettingsUI();
        global.Toast[locale() === 'id' ? 'success' : 'success'](
          locale() === 'id' ? 'Preferensi disimpan — Bahasa & mata uang diterapkan.' : 'Preferences saved and applied across your devices.',
          locale() === 'id' ? 'Pengaturan' : 'Settings');
      }
    }, true);
  }

  /* ---------------- init ---------------- */
  let moT = null;
  function init() {
    loadDict();
    prepareKeys();
    if (!global.SessionService || !global.StorageService) return;
    if (!isTarget()) return; /* akun lain: pasif total */
    if (global.__langBooted) return;
    global.__langBooted = 1;
    hookSettings();
    /* sinkron setelan saat halaman Settings dirender */
    const content = q('#content');
    if (content) {
      const mo2 = new MutationObserver(() => {
        if (moT) return;
        moT = setTimeout(() => { moT = null; syncSettingsUI(); }, 90);
      });
      mo2.observe(content, { childList: true, subtree: true });
    }
    applyNow();
    /* jalankan ulang terjemahan terjadwal ringan untuk konten dinamis */
    setInterval(() => { if (active || idrMode()) scheduleTranslate(); }, 1200);
  }

  global.LangManager = {
    locale, currency, isId() { return locale() === 'id'; }, idrMode, mainIdr,
    setLocale, setCurrency,
    translate(raw) { return translateText(String(raw)); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
