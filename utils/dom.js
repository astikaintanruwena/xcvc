/* ============================================================
   AUREX — DOM micro-interaction utilities
   Ripple, animated counters, skeleton helpers, reveals.
   ============================================================ */
(function (global) {
  'use strict';

  const Dom = {
    /** query helpers */
    qs(sel, root) { return (root || document).querySelector(sel); },
    qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },

    /** create element */
    el(tag, attrs, html) {
      const node = document.createElement(tag);
      if (attrs) {
        Object.entries(attrs).forEach(([k, v]) => {
          if (k === 'class') node.className = v;
          else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => (node.dataset[dk] = dv));
          else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
          else node.setAttribute(k, v);
        });
      }
      if (html !== undefined) node.innerHTML = html;
      return node;
    },

    icon(name, size, cls) {
      const pack = global.Icons || {};
      const body = pack[name] || pack.dot || '';
      const s = size || 18;
      return '<svg class="ic ' + (cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
    },

    /** Global ripple handler — call once per document */
    bindRipples() {
      document.addEventListener('pointerdown', (e) => {
        const host = e.target.closest('.btn, .ripple, [data-ripple]');
        if (!host || host.disabled) return;
        const rect = host.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 2.2;
        const span = Dom.el('span', { class: 'ripple-ink' });
        span.style.width = span.style.height = size + 'px';
        span.style.left = e.clientX - rect.left - size / 2 + 'px';
        span.style.top = e.clientY - rect.top - size / 2 + 'px';
        host.appendChild(span);
        setTimeout(() => span.remove(), 700);
      });
    },

    /** Count-up animation for [data-count] */
    countUp(root) {
      Dom.qsa('[data-count]', root).forEach((node) => {
        if (node.dataset.counted) return;
        node.dataset.counted = '1';
        const target = parseFloat(node.dataset.count);
        const dur = parseInt(node.dataset.duration || '900', 10);
        const fmt = node.dataset.format || 'num';
        const start = performance.now();
        function frame(now) {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 4);
          const cur = target * eased;
          node.textContent = Dom.formatWith(fmt, cur);
          if (p < 1) requestAnimationFrame(frame);
          else node.textContent = Dom.formatWith(fmt, target);
        }
        requestAnimationFrame(frame);
      });
    },

    formatWith(fmt, value) {
      const F = global.Format;
      switch (fmt) {
        case 'usd': return F.usd0(Math.round(value));
        case 'usd2': return F.usd(value);
        case 'compact$': return F.compact(value, true);
        case 'compact': return F.compact(value);
        case 'idr': return F.idr(Math.round(value));
        case 'pct': return value.toFixed(2) + '%';
        case 'pct3': return value.toFixed(3) + '%';
        case 'dec1': return value.toFixed(1);
        case 'dec2': return value.toFixed(2);
        default: return F.num(Math.round(value));
      }
    },

    /** Staggered reveal for children of [data-reveal] */
    reveal(root) {
      const nodes = Dom.qsa('[data-reveal] > *', root);
      nodes.forEach((n, i) => {
        n.style.animationDelay = Math.min(i * 45, 600) + 'ms';
        n.classList.add('reveal-child');
      });
    },

    /** Skeleton block html */
    skeleton(layout) {
      if (layout === 'stats') {
        return '<div class="stat-grid">' + (Dom.el ? '' : '') +
          Array.from({ length: 4 }).map(() =>
            '<div class="panel skeleton-panel"><div class="sk sk-line w40"></div><div class="sk sk-line w70 lg"></div><div class="sk sk-line w55"></div></div>'
          ).join('') + '</div>';
      }
      if (layout === 'table') {
        let rows = '';
        for (let i = 0; i < 8; i++) {
          rows += '<div class="sk-row"><div class="sk sk-dot"></div><div class="sk sk-line w30"></div><div class="sk sk-line w20"></div><div class="sk sk-line w20"></div><div class="sk sk-line w10"></div></div>';
        }
        return '<div class="panel skeleton-panel pad">' + '<div class="sk sk-line w25 lg" style="margin-bottom:18px"></div>' + rows + '</div>';
      }
      return '<div class="sk-grid">' +
        '<div class="panel skeleton-panel pad"><div class="sk sk-line w40 lg"></div><div class="sk sk-line w80"></div><div class="sk sk-line w60"></div><div class="sk sk-line w70"></div></div>' +
        '<div class="panel skeleton-panel pad"><div class="sk sk-line w30 lg"></div><div class="sk sk-line w90"></div><div class="sk sk-line w50"></div><div class="sk sk-line w65"></div></div>' +
        '</div>';
    },

    badge(text, kind) {
      return '<span class="badge ' + (kind || 'neutral') + '">' + text + '</span>';
    },

    initialsAvatar(name, size, cls) {
      const initials = (name || 'A X').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      let hash = 0;
      for (let i = 0; i < (name || '').length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 360;
      const h1 = hash, h2 = (hash + 60) % 360;
      return '<div class="avatar ' + (cls || '') + '" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px;background:linear-gradient(135deg,hsl(' + h1 + ',62%,42%),hsl(' + h2 + ',72%,30%))">' + initials + '</div>';
    },

    escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
  };

  global.Dom = Dom;
})(window);
