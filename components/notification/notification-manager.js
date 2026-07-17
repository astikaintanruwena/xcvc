/* ============================================================
   AUREX — Notification Governor (pure frontend add-on)
   ------------------------------------------------------------
   Menata frekuensi Toast ambient agar terasa seperti platform
   internasional — tanpa mengubah engine realtime / file inti:
   • Toast ambient (Toast.live) dijadwalkan dengan jeda acak
     2–8 menit, bukan terus-menerus.
   • Notifikasi yang berkaitan dengan TINDAKAN PENGGUNA
     (deposit/withdraw/trading, dst.) selalu lolos — jendela
     aktivitas 6 detik sejak interaksi terakhir, termasuk rangkaian
     beberapa notifikasi yang masih berkaitan.
   • Isi pesan yang persis sama tidak diulang dalam 15 menit.
   • Stack dibatasi maksimal 3 toast aktif — yang tertua
     dipensiunkan agar tidak menutupi layar.
   • Masa boot: maksimal 1 toast live dalam 12 detik pertama
     (sambutan), selebihnya mengikuti jadwal jeda.
   Popup saja yang ditata; Notification Center (lonceng) tetap
   hidup seperti semula. Modul dapat dilepas tanpa dampak.
   ============================================================ */
(function (global) {
  'use strict';

  const GRACE_MS = 12000;          /* masa boot: sambutan boleh lewat */
  const GRACE_MAX = 1;
  const ACTION_WINDOW_MS = 6000;   /* jendela toasts terkait aksi user */
  const AMBIENT_MIN_MS = 120000;   /* jeda minimal antar toast umum: 2 mnt */
  const AMBIENT_MAX_MS = 480000;   /* jeda maksimal: 8 mnt */
  const DEDUPE_MS = 15 * 60000;    /* tidak mengulang pesan sama 15 mnt */
  const MAX_STACK = 3;

  const bootAt = Date.now();
  let graceShown = 0;
  let nextAmbientAt = bootAt + 30000 + Math.random() * 30000; /* ambient perdana 30–60 dtk */
  let lastActionAt = 0;
  let lastMessages = []; /* { msg, at } */
  let shown = 0, suppressed = 0;

  const rndAmbientGap = () => AMBIENT_MIN_MS + Math.random() * (AMBIENT_MAX_MS - AMBIENT_MIN_MS);

  /* catat interaksi pengguna untuk jendela aksi */
  function markAction() { lastActionAt = Date.now(); }
  ['pointerdown', 'keydown'].forEach((ev) => {
    global.addEventListener(ev, markAction, true);
  });
  /* modul lain boleh menandai aksi penting (order, deposit, dst.) */
  global.addEventListener('aurex:useraction', markAction);

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function seenRecently(msg) {
    const now = Date.now();
    lastMessages = lastMessages.filter((m) => now - m.at < DEDUPE_MS);
    return lastMessages.some((m) => m.msg === msg);
  }
  function remember(msg) { lastMessages.push({ msg, at: Date.now() }); }

  function pruneStack() {
    const stack = document.querySelectorAll('.toast-stack .toast');
    if (stack.length > MAX_STACK) {
      for (let i = MAX_STACK; i < stack.length; i++) {
        try {
          stack[i].classList.add('toast-out');
          const n = stack[i];
          setTimeout(() => { if (n.parentElement) n.parentElement.removeChild(n); }, 320);
        } catch (e) { /* noop */ }
      }
    }
  }

  function govern(origLive) {
    return function governedLive(kind, title, message) {
      const now = Date.now();
      const text = norm(title) + ' | ' + norm(message);

      /* 1) dedupe: pesan identik tidak diulang dalam 15 menit */
      if (seenRecently(text)) { suppressed++; return { dismiss() {} }; }

      /* 2) toasts terkait tindakan pengguna selalu lolos */
      if (now - lastActionAt <= ACTION_WINDOW_MS) {
        remember(text); shown++; pruneStack();
        return origLive.call(this, kind, title, message);
      }

      /* 3) masa boot: sambutan perdana diizinkan */
      if (now - bootAt <= GRACE_MS && graceShown < GRACE_MAX) {
        graceShown++;
        remember(text); shown++; pruneStack();
        return origLive.call(this, kind, title, message);
      }

      /* 4) ambient umum: ikuti jadwal jeda acak 2–8 menit */
      if (now >= nextAmbientAt) {
        nextAmbientAt = now + rndAmbientGap();
        remember(text); shown++; pruneStack();
        return origLive.call(this, kind, title, message);
      }

      suppressed++;
      return { dismiss() {} };
    };
  }

  function install() {
    if (!global.Toast || global.__notifGovInstalled) return;
    global.__notifGovInstalled = 1;
    const origToast = global.Toast;
    const origLive = origToast.live.bind(origToast);
    const governed = govern(origLive);
    global.Toast = Object.assign({}, origToast, { live: governed, rawLive: origLive });
    /* jika engine menahan referensi lama (Realtime memakai global.Toast saat panggil),
       maka referensi pada global sudah cukup — semua pemanggil membaca global.Toast */
  }

  global.NotifPolicy = {
    stats() { return { shown, suppressed, graceShown, nextAmbientAt: nextAmbientAt - Date.now() }; },
    forceNextAmbientIn(ms) { nextAmbientAt = Date.now() + (ms || 0); },
    markAction
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})(window);
