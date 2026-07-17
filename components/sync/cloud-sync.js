/* ============================================================
   AUREX — Cloud Sync Engine (cloud-sync.js)
   ------------------------------------------------------------
   KONDISI KHUSUS — aktif penuh hanya untuk akun konfigurasi
   (bawaan: username "astikaratukl") DAN hanya setelah
   assets/config/cloud-sync.js diisi kredensial + enabled:true.
   Sebelum diaktifkan: pasif total, perilaku situs persis bawaan.

   Yang dilakukan saat aktif:
   • PERSISTENT DATABASE  — setiap perubahan data akun (ledger
     saldo, riwayat withdraw/deposit, posisi trading, tonton pasar,
     tersambung bank, avatar, bahasa, mata uang, tema, preferensi)
     otomatis disalin ke basis data eksternal (Auto Save, debounce
     600 ms, satu kirim gabungan).
   • AUTO SYNC / REALTIME UPDATE — perangkat lain menarik
     pembaruan tiap pollMs + saat tab kembali terlihat; data yang
     berubah diterapkan lalu halaman menyegarkan diri dengan aman
     (tidak pernah saat pengguna mengetik / ada jendela proses /
     masih ada kiriman tertunda).
   • RESTORE LAST SESSION — perangkat baru: setelah login, seluruh
     kondisi terakhir (saldo, riwayat, pengaturan, halaman terakhir)
     pulih otomatis dari basis data.
   • SESSION MANAGEMENT — sesi login TETAP lokal per perangkat
     (password/token tidak pernah ke cloud); identitas perangkat
     unik dipakai untuk resolusi konflik.
   • CONFLICT RESOLUTION — revisi monotonik per kunci +
     Last-Write-Wins (seri → capaian waktu terbaru → server).
     Perangkat dengan penulisan aktif menaikkan revisinya di atas
     revisi server sebelum mengirim, sehingga konvergen deterministik.
   • Tahan-gagal: server mati / salah kredensial / offline →
     aplikasi jalan normal persis seperti tanpa modul ini; kiriman
     dicoba ulang dengan backoff lembut. Tidak ada yang memblokir.

   Cara kerja (100% additif, runtime saja): membungkus
   StorageService.set/remove — SEMUA modul lama otomatis ikut
   tersinkron tanpa satu baris pun diubah. Baca-aplikasi remote
   memakai referensi asli (jalur terpisah, anti-gema).
   Pelepasan: hapus file ini + file config + 2 tag di
   dashboard/index.html; sistem kembali persis seperti semula.
   ============================================================ */
(function () {
  'use strict';
  const global = window;
  const NS = 'aurex.'; /* selaras namespace StorageService bawaan */

  const DEFAULTS = {
    enabled: false, provider: 'supabase', target: 'astikaratukl',
    supabase: { url: '', anonKey: '', table: 'aurex_store' },
    firebase: { databaseURL: '', secret: '' },
    custom: { pullUrl: '', pushUrl: '', authHeader: '' },
    pollMs: 8000, pushDebounceMs: 600, reloadMinGapMs: 60000,
    routeSync: true, version: 1
  };
  let runtimeCfg = null; /* override lewat CloudSync.configure() */
  function merge2(a, b) {
    const o = {};
    for (const k in a) o[k] = a[k];
    if (b) for (const k2 in b) {
      if (b[k2] && typeof b[k2] === 'object' && !Array.isArray(b[k2]) && typeof o[k2] === 'object') {
        o[k2] = merge2(o[k2], b[k2]);
      } else o[k2] = b[k2];
    }
    return o;
  }
  function cfg() { return runtimeCfg || merge2(DEFAULTS, global.AUREX_CLOUD_SYNC || {}); }

  /* ---------------- identitas ---------------- */
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : '';
    } catch (e) { return ''; }
  }
  function isTarget() { return username() === cfg().target; }
  function active() { return !!(cfg().enabled && isTarget() && started); }

  let device = null;
  function deviceId() {
    if (device) return device;
    try {
      device = localStorage.getItem(NS + 'cloudsync.device');
      if (!device) {
        device = 'dev-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
        localStorage.setItem(NS + 'cloudsync.device', device);
      }
    } catch (e) { device = device || 'dev-ephemeral'; }
    return device;
  }

  /* ---------------- metadata lokal (bukan data pengguna) ---------------- */
  let meta = { rev: {}, lastPullAt: 0, lastPushAt: 0, hydratedAt: 0 };
  function metaKey() { return NS + 'cloudsync.meta.' + username(); }
  function loadMeta() {
    try {
      const raw = localStorage.getItem(metaKey());
      if (raw) meta = merge2(meta, JSON.parse(raw));
    } catch (e) { /* noop */ }
  }
  function saveMeta() {
    try { localStorage.setItem(metaKey(), JSON.stringify(meta)); } catch (e) { /* noop */ }
  }
  loadMeta();

  /* ---------------- daftar kunci yang disinkronkan ---------------- */
  const SHARED_KEYS = ['ui.accent', 'ui.collapsed', 'ui.noAnim', 'bal.hidden', 'notif.pref', 'trade.pair', 'meta.route'];
  const USER_PREFIX = ['simtx.', 'wdsim.records.', 'depsim.records.', 'trsx.', 'sim.banks.',
    'profile.photo.', 'ui.locale.', 'ui.currency.', 'welcomed.'];
  function isSyncKey(k) {
    if (typeof k !== 'string' || !k) return false;
    if (SHARED_KEYS.indexOf(k) !== -1) return true;
    if (k.indexOf('fav.') === 0) return true; /* tonton pasar per koin */
    const u = username();
    for (let i = 0; i < USER_PREFIX.length; i++) {
      if (k === USER_PREFIX[i] + u) return true;
    }
    return false;
  }

  /* ---------------- pembungkus StorageService ---------------- */
  let origSet = null, origGet = null, origRemove = null;
  let wrapped = false;
  let applyingRemote = false;
  const outbox = {}; /* key -> rev yang harus terkirim */
  let lastLocalWriteAt = 0;

  function wrapStorage() {
    if (wrapped) return;
    const SS = global.StorageService;
    if (!SS || typeof SS.set !== 'function') return;
    origSet = SS.set.bind(SS);
    origGet = SS.get.bind(SS);
    origRemove = typeof SS.remove === 'function' ? SS.remove.bind(SS) : null;
    SS.set = function (key, value) {
      const r = origSet(key, value);
      try { afterLocalWrite(key); } catch (e) { /* noop */ }
      return r;
    };
    if (origRemove) {
      SS.remove = function (key) {
        const r = origRemove(key);
        try { if (active() && !applyingRemote && isSyncKey(key)) afterLocalWrite(key); } catch (e) { /* noop */ }
        return r;
      };
    }
    wrapped = true;
  }
  function readRaw(key) { try { return origGet(key, null); } catch (e) { return null; } }
  function bumpRev(key) {
    meta.rev[key] = (meta.rev[key] || 0) + 1;
    saveMeta();
    return meta.rev[key];
  }
  function afterLocalWrite(key) {
    lastLocalWriteAt = Date.now();
    if (!active() || applyingRemote || !isSyncKey(key)) return;
    outbox[key] = bumpRev(key);
    schedulePush();
  }

  /* ---------------- adapter basis data ---------------- */
  function needFetch() {
    if (typeof global.fetch !== 'function') throw new Error('fetch-unavailable');
  }
  function sbAdapter(c) {
    const base = (c.supabase.url || '').replace(/\/+$/, '') + '/rest/v1/' + (c.supabase.table || 'aurex_store');
    const hdr = { apikey: c.supabase.anonKey, Authorization: 'Bearer ' + c.supabase.anonKey, 'Content-Type': 'application/json' };
    return {
      pull(u) {
        needFetch();
        return global.fetch(base + '?username=eq.' + encodeURIComponent(u) + '&select=key,value,rev,updated_at,device', { headers: hdr })
          .then((r) => { if (!r.ok) throw new Error('pull-' + r.status); return r.json(); });
      },
      push(rows) {
        needFetch();
        return global.fetch(base, {
          method: 'POST',
          headers: Object.assign({}, hdr, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify(rows)
        }).then((r) => { if (!r.ok) throw new Error('push-' + r.status); return true; });
      }
    };
  }
  function fbAdapter(c) {
    const base = (c.firebase.databaseURL || '').replace(/\/+$/, '') + '/aurex/' + encodeURIComponent(username());
    const qs = c.firebase.secret ? '?auth=' + encodeURIComponent(c.firebase.secret) : '';
    const hdr = { 'Content-Type': 'application/json' };
    return {
      pull() {
        needFetch();
        return global.fetch(base + '.json' + qs, { headers: hdr })
          .then((r) => { if (!r.ok) throw new Error('pull-' + r.status); return r.json(); })
          .then((o) => {
            if (!o || typeof o !== 'object') return [];
            return Object.keys(o).map((k) => ({ key: k, value: o[k].value, rev: o[k].rev, updated_at: o[k].updated_at, device: o[k].device }));
          });
      },
      push(rows) {
        needFetch();
        const body = {};
        rows.forEach((r) => { body[r.key] = { value: r.value, rev: r.rev, updated_at: r.updated_at, device: r.device }; });
        return global.fetch(base + '.json' + qs, { method: 'PATCH', headers: hdr, body: JSON.stringify(body) })
          .then((r) => { if (!r.ok) throw new Error('push-' + r.status); return true; });
      }
    };
  }
  function customAdapter(c) {
    const hdr = { 'Content-Type': 'application/json' };
    if (c.custom.authHeader) hdr.Authorization = c.custom.authHeader;
    return {
      pull(u) {
        needFetch();
        return global.fetch(c.custom.pullUrl + (c.custom.pullUrl.indexOf('?') === -1 ? '?' : '&') + 'username=' + encodeURIComponent(u), { headers: hdr })
          .then((r) => { if (!r.ok) throw new Error('pull-' + r.status); return r.json(); });
      },
      push(rows) {
        needFetch();
        return global.fetch(c.custom.pushUrl, { method: 'POST', headers: hdr, body: JSON.stringify({ username: username(), rows: rows }) })
          .then((r) => { if (!r.ok) throw new Error('push-' + r.status); return true; });
      }
    };
  }
  function adapter() {
    const c = cfg();
    if (c.provider === 'firebase') return fbAdapter(c);
    if (c.provider === 'custom') return customAdapter(c);
    return sbAdapter(c);
  }
  function providerReady() {
    const c = cfg();
    if (c.provider === 'firebase') return !!c.firebase.databaseURL;
    if (c.provider === 'custom') return !!(c.custom.pullUrl && c.custom.pushUrl);
    return !!(c.supabase.url && c.supabase.anonKey);
  }

  /* ---------------- statistik & penanda ---------------- */
  const stats = { applied: 0, errors: 0, pushes: 0, pulls: 0, connected: false };
  let connectedLogged = false;
  function markConnected() {
    stats.connected = true;
    if (!connectedLogged) {
      connectedLogged = true;
      try { console.info('[AUREX] CloudSync v' + cfg().version + ' aktif — basis data ' + cfg().provider + ' terhubung · perangkat ' + deviceId()); } catch (e) { /* noop */ }
    }
  }

  /* ---------------- PUSH (Auto Save) ---------------- */
  let pushTimer = null, pushing = false, backoff = 0, pendingAgain = false;
  function schedulePush() {
    if (pushTimer) return;
    pushTimer = setTimeout(flushPush, cfg().pushDebounceMs);
  }
  function flushPush() {
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
    if (!active() || !providerReady()) return Promise.resolve(false);
    if (pushing) { pendingAgain = true; return Promise.resolve(false); }
    const keys = Object.keys(outbox);
    if (!keys.length) return Promise.resolve(false);
    pushing = true;
    const now = new Date().toISOString();
    const rows = keys.map((k) => ({
      username: username(), key: k, value: readRaw(k),
      rev: outbox[k], updated_at: now, device: deviceId()
    }));
    return adapter().push(rows).then(() => {
      const sentRev = {};
      rows.forEach((r) => { sentRev[r.key] = r.rev; });
      keys.forEach((k) => { if (outbox[k] === sentRev[k]) delete outbox[k]; });
      meta.lastPushAt = Date.now(); saveMeta();
      stats.pushes++; backoff = 0; markConnected();
      return true;
    }).catch(() => {
      stats.errors++;
      backoff = backoff ? Math.min(backoff * 2, 60000) : 2000;
      pendingAgain = true;
      if (!pushTimer) pushTimer = setTimeout(flushPush, backoff);
      return false;
    }).then((res) => {
      pushing = false;
      if (pendingAgain || Object.keys(outbox).length) {
        pendingAgain = false;
        schedulePush();
      }
      return res;
    });
  }

  /* ---------------- PULL (Auto Sync) + resolusi konflik ---------------- */
  let pulling = false;
  function pull() {
    if (!active() || pulling || !providerReady()) return Promise.resolve(0);
    pulling = true;
    return adapter().pull(username()).then((rows) => {
      stats.pulls++;
      let applied = 0;
      const changed = [];
      (rows || []).forEach((r) => {
        if (!r || typeof r.key !== 'string' || !isSyncKey(r.key)) return;
        const rRev = typeof r.rev === 'number' && isFinite(r.rev) ? r.rev : 0;
        const lRev = meta.rev[r.key] || 0;
        /* tulisan lokal yang sedang antre kirim → naikkan revisinya di atas
           remote (resolusi konflik deterministik: penulis terakhir menang) */
        if (outbox[r.key]) {
          if (rRev >= outbox[r.key]) {
            outbox[r.key] = rRev + 1;
            meta.rev[r.key] = outbox[r.key];
          }
          return; /* biarkan push yang memutuskan isi akhir */
        }
        let take = false;
        if (rRev > lRev) take = true;
        else if (rRev === lRev) {
          const cur = readRaw(r.key);
          if (JSON.stringify(cur) !== JSON.stringify(r.value)) take = true; /* seri → remote */
        }
        if (take) {
          applyingRemote = true;
          try { origSet(r.key, r.value); } finally { applyingRemote = false; }
          meta.rev[r.key] = Math.max(lRev, rRev);
          changed.push(r.key);
          applied++;
        }
      });
      meta.lastPullAt = Date.now(); saveMeta();
      markConnected();
      if (applied) {
        stats.applied += applied;
        onRemoteApplied(changed);
      }
      return applied;
    }).catch(() => { stats.errors++; return 0; })
      .then((n) => { pulling = false; maybeRestoreRoute(); return n; });
  }

  /* ---------------- penerapan hasil sync ke tampilan ---------------- */
  let lastReloadAt = 0;
  let bootAt = 0;
  /* jendela proses/modal selalu anak langsung <body> */
  function overlayOpen() {
    try {
      const kids = document.body ? document.body.children : [];
      for (let i = 0; i < kids.length; i++) {
        const cl = kids[i].className;
        if (typeof cl === 'string' && cl.indexOf('overlay') !== -1) return true;
      }
    } catch (e) { /* noop */ }
    return false;
  }
  function typingNow() {
    try {
      const a = document.activeElement;
      return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable));
    } catch (e) { return false; }
  }
  function safeToReload() {
    if (document.visibilityState !== 'visible') return false;
    if (Object.keys(outbox).length) return false;
    if (overlayOpen() || typingNow()) return false;
    if (Date.now() - lastReloadAt < cfg().reloadMinGapMs) return false;
    if (Date.now() - lastLocalWriteAt < 10000) {
      /* masa boot: penyegaran dini justru paling bersih — izinkan */
      return Date.now() - bootAt < 8000;
    }
    return true;
  }
  function doReload() {
    lastReloadAt = Date.now();
    try { global.location.reload(); } catch (e) { /* lingkungan tanpa navigasi */ }
  }
  let reloadQueued = false;
  function queueReload() {
    if (reloadQueued) return;
    reloadQueued = true;
    const attempt = () => {
      if (!reloadQueued) return;
      if (document.visibilityState !== 'visible') {
        const onVis = () => {
          if (document.visibilityState === 'visible') {
            document.removeEventListener('visibilitychange', onVis);
            setTimeout(attempt, 1000);
          }
        };
        document.addEventListener('visibilitychange', onVis);
        return;
      }
      if (safeToReload()) { reloadQueued = false; doReload(); return; }
      setTimeout(attempt, 5000);
    };
    setTimeout(attempt, 1200);
  }
  function onRemoteApplied(changed) {
    /* kunci non-tampilan (meta.route) tidak butuh penyegaran */
    const visual = changed.filter((k) => k !== 'meta.route');
    if (!visual.length) return;
    queueReload();
  }

  /* ---------------- pemulihan halaman terakhir ---------------- */
  let routeRestored = false;
  function seenFlag() { try { return !!localStorage.getItem(NS + 'cloudsync.seen.' + username()); } catch (e) { return true; } }
  function markSeen() { try { localStorage.setItem(NS + 'cloudsync.seen.' + username(), String(Date.now())); } catch (e) { /* noop */ } }
  function maybeRestoreRoute() {
    if (routeRestored || !cfg().routeSync || seenFlag()) { markSeen(); return; }
    routeRestored = true;
    markSeen();
    try {
      const r = origGet ? origGet('meta.route', null) : null;
      const cur = (global.location.hash || '#/overview');
      if (r && r.route && cur.replace(/^#\//, '') === 'overview' && r.route !== cur) {
        setTimeout(() => { try { global.location.hash = r.route; } catch (e2) { /* noop */ } }, 700);
      }
    } catch (e) { /* noop */ }
  }
  function armRouteSync() {
    let t = null;
    global.addEventListener('hashchange', () => {
      if (!active()) return;
      if (t) clearTimeout(t);
      t = setTimeout(() => {
        try { global.StorageService.set('meta.route', { route: global.location.hash || '#/overview', at: Date.now(), device: deviceId() }); } catch (e) { /* noop */ }
      }, 1500);
    });
  }

  /* ---------------- daur hidup ---------------- */
  let started = false;
  let pollTimer = null;
  function start() {
    if (!cfg().enabled || !isTarget() || started) return active();
    started = true;
    bootAt = Date.now();
    wrapStorage();
    armRouteSync();
    deviceId();
    pull(); /* hidrasi awal + mulai siklus */
    pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') pull();
    }, cfg().pollMs);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pull();
      else flushPush();
    });
    global.addEventListener('pagehide', () => { try { flushPush(); } catch (e) { /* noop */ } });
    setTimeout(flushPush, 400);
    return true;
  }

  global.CloudSync = {
    active,
    enabled() { return !!cfg().enabled; },
    configure(o) { runtimeCfg = merge2(cfg(), o || {}); if (runtimeCfg.enabled) start(); return active(); },
    start,
    pushNow: flushPush,
    pullNow: pull,
    stats() {
      return {
        connected: stats.connected, applied: stats.applied, errors: stats.errors,
        pushes: stats.pushes, pulls: stats.pulls,
        pending: Object.keys(outbox).length,
        lastPullAt: meta.lastPullAt, lastPushAt: meta.lastPushAt,
        provider: cfg().provider, device: deviceId(), wrapped
      };
    },
    isSyncKey
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
