/* ============================================================
   AUREX — Dashboard boot & hash router
   Session-gated entry point. All pages render through here
   with skeleton loading, route progress and cleanup hooks.
   ============================================================ */
(function (global) {
  'use strict';

  const D = () => global.Dom;

  let currentUser = null;
  let content = null;
  let cleanupFns = [];
  let bootedOnce = false;

  function boot() {
    if (bootedOnce) return;
    bootedOnce = true;
    /* --- session gate --- */
    const session = global.SessionService.current();
    if (!session) {
      sendToLogin();
      return;
    }
    const account = global.AuthService.find(session.username);
    if (!account) {
      global.SessionService.destroy();
      sendToLogin();
      return;
    }
    currentUser = global.AuthService.publicProfile(account);
    global.AUREX = { user: currentUser };

    /* --- restore UI prefs --- */
    document.documentElement.setAttribute('data-accent', global.StorageService.get('ui.accent', currentUser.accent === 'gold' ? 'gold' : 'emerald'));
    document.body.classList.toggle('no-anim', global.StorageService.get('ui.noAnim', false));

    /* --- shell --- */
    const shell = global.Shell.build({ user: currentUser });
    content = shell.content;
    global.Shell.buildTape();

    /* --- realtime --- */
    global.Realtime.boot();
    let tapeTick = 0;
    global.Realtime.Engine.subscribe(() => {
      if (++tapeTick % 2 === 0) global.Shell.refreshTape();
    });

    /* --- delegated trade-row navigation --- */
    content.addEventListener('click', (e) => {
      const tr = e.target.closest('[data-click^="trade:"]');
      if (tr && !e.target.closest('button')) {
        global.StorageService.set('trade.pair', tr.dataset.click.split(':')[1]);
        location.hash = '#/trading';
      }
    });

    /* --- router --- */
    window.addEventListener('hashchange', route);
    if (!location.hash || location.hash.length < 3) {
      history.replaceState(null, '', '#/overview');
    }
    route();

    /* welcome note (once per session) */
    setTimeout(() => {
      if (!global.StorageService.get('welcomed.' + currentUser.username, false)) {
        global.StorageService.set('welcomed.' + currentUser.username, true);
        global.Toast.live(currentUser.role === 'admin' ? 'vip' : 'info', 'Welcome back, ' + currentUser.name.split(' ')[0],
          'Sesi aman terverifikasi · ' + currentUser.tier + ' · All systems operational · Latency 4ms');
      }
    }, 1400);
    unlocked = true;
  }

  function sendToLogin() {
    location.replace(new URL('../login/index.html', location.href).href);
  }

  /* ------------------------------ router ------------------------------ */
  function route() {
    const id = (location.hash || '#/overview').replace(/^#\//, '').split('?')[0] || 'overview';
    const pages = global.AurexPages || {};
    const renderer = pages[id] || pages.overview;

    /* cleanup previous page */
    cleanupFns.forEach((fn) => { try { fn(); } catch (e) {} });
    cleanupFns = [];

    /* progress bar */
    let bar = document.querySelector('.route-progress');
    if (!bar) {
      bar = D().el('div', { class: 'route-progress' });
      document.body.appendChild(bar);
    }
    bar.style.opacity = '1';
    bar.style.width = '8%';
    requestAnimationFrame(() => { bar.style.width = '62%'; });

    /* active nav */
    document.querySelectorAll('.nav-item').forEach((n) => {
      n.classList.toggle('active', n.dataset.page === id);
    });
    /* group expansion (nav groups always visible in this design) */

    /* skeleton */
    content.classList.remove('page-in');
    content.innerHTML = D().skeleton('full');
    content.scrollTop = 0;
    global.AUREX_PAGE = id;

    const ctx = {
      user: currentUser,
      page: id,
      onCleanup(fn) { cleanupFns.push(fn); }
    };

    const delay = 280 + Math.random() * 260;
    setTimeout(() => {
      try {
        renderer(content, ctx);
      } catch (err) {
        content.innerHTML = '<div class="panel" style="padding:40px;text-align:center;color:var(--text-3)">' +
          '<h3 style="margin-bottom:8px;color:var(--text)">Section failed to render</h3>' + String(err.message || err) + '</div>';
        if (global.console) console.error(err);
      }
      content.classList.add('page-in');
      D().countUp(content);
      D().reveal(content);
      bar.style.width = '100%';
      setTimeout(() => { bar.style.opacity = '0'; }, 380);
    }, delay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
