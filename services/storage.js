/* ============================================================
   AUREX — StorageService
   Namespaced local storage with graceful in-memory fallback
   (keeps the platform functional even when localStorage is
   unavailable, e.g. sandboxed iframes / private contexts).
   ============================================================ */
(function (global) {
  'use strict';

  const NS = 'aurex.';
  const memoryStore = Object.create(null);

  const persistent = (function () {
    try {
      const probe = NS + '__probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  })();

  const StorageService = {
    persistent,

    get(key, fallback) {
      try {
        const raw = persistent ? localStorage.getItem(NS + key) : memoryStore[key] ?? null;
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },

    set(key, value) {
      try {
        const raw = JSON.stringify(value);
        if (persistent) localStorage.setItem(NS + key, raw);
        else memoryStore[key] = raw;
        memoryStore[key] = raw;
        return true;
      } catch (err) {
        memoryStore[key] = JSON.stringify(value);
        return false;
      }
    },

    remove(key) {
      try {
        if (persistent) localStorage.removeItem(NS + key);
      } catch (err) { /* noop */ }
      delete memoryStore[key];
    },

    clear() {
      try {
        if (persistent) {
          Object.keys(localStorage)
            .filter((k) => k.indexOf(NS) === 0)
            .forEach((k) => localStorage.removeItem(k));
        }
      } catch (err) { /* noop */ }
      Object.keys(memoryStore).forEach((k) => delete memoryStore[k]);
    }
  };

  global.StorageService = StorageService;
})(window);
