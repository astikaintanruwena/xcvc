/* ============================================================
   AUREX — Toast & realtime activity notification system
   ============================================================ */
(function (global) {
  'use strict';

  const ICON_BY_KIND = {
    success: 'check',
    error: 'alert',
    info: 'info',
    warn: 'alert',
    trade: 'exchange',
    deposit: 'deposit',
    withdraw: 'withdraw',
    listing: 'spark',
    vip: 'crown',
    reward: 'gift',
    whale: 'bolt',
    news: 'globe',
    leaderboard: 'trophy'
  };

  function container() {
    let host = document.querySelector('.toast-stack');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-stack';
      document.body.appendChild(host);
    }
    return host;
  }

  function toast(opts) {
    const cfg = typeof opts === 'string' ? { message: opts } : (opts || {});
    const kind = cfg.kind || 'info';
    const D = global.Dom;

    const node = D.el('div', { class: 'toast toast-' + kind, role: 'status' });
    const iconName = ICON_BY_KIND[kind] || 'info';
    node.innerHTML =
      '<div class="toast-icon">' + D.icon(iconName, 17) + '</div>' +
      '<div class="toast-body">' +
        (cfg.title ? '<div class="toast-title">' + D.escapeHtml(cfg.title) + '</div>' : '') +
        '<div class="toast-msg">' + D.escapeHtml(cfg.message || '') + '</div>' +
      '</div>' +
      '<button class="toast-close" aria-label="Dismiss">' + D.icon('close', 14) + '</button>' +
      '<div class="toast-timer"></div>';

    container().prepend(node);

    const ttl = cfg.ttl || 5200;
    const timer = node.querySelector('.toast-timer');
    timer.style.animationDuration = ttl + 'ms';

    let removed = false;
    function dismiss() {
      if (removed) return;
      removed = true;
      node.classList.add('toast-out');
      setTimeout(() => node.remove(), 320);
      if (typeof cfg.onClose === 'function') cfg.onClose();
    }
    node.querySelector('.toast-close').addEventListener('click', dismiss);
    node.addEventListener('click', function (e) {
      if (!e.target.closest('.toast-close') && cfg.action) {
        cfg.action();
        dismiss();
      }
    });
    const auto = setTimeout(dismiss, ttl);
    node.addEventListener('mouseenter', () => { timer.style.animationPlayState = 'paused'; });
    setTimeout(() => node.classList.add('toast-in'), 20);
    return { dismiss };
  }

  const Toast = {
    show: toast,
    success(m, t) { return toast({ kind: 'success', message: m, title: t || 'Success' }); },
    error(m, t) { return toast({ kind: 'error', message: m, title: t || 'Notice' }); },
    info(m, t) { return toast({ kind: 'info', message: m, title: t || 'Information' }); },
    warn(m, t) { return toast({ kind: 'warn', message: m, title: t || 'Warning' }); },
    custom(opts) { return toast(opts); },
    /** Realtime global activity variants */
    live(kind, title, message) {
      return toast({ kind, title, message, ttl: 6400 });
    }
  };

  global.Toast = Toast;
})(window);
