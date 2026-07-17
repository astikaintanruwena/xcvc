/* ============================================================
   AUREX — Auth pages shared utilities
   Particles, SSO brand marks, password toggle, button states.
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- SSO brand marks (inline SVG) ---------------- */
  const SSO = {
    google: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.5 5.5 0 01-2.4 3.62v3h3.87c2.27-2.1 3.58-5.18 3.58-8.81z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 014.89 12c0-.79.14-1.56.38-2.28v-3.1H1.29a12 12 0 000 10.76l3.98-3.1z"/><path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 001.29 6.62l3.98 3.1C6.22 6.88 8.87 4.77 12 4.77z"/></svg>',
    apple: '<svg viewBox="0 0 24 24" fill="#e9edf6"><path d="M17.05 12.54c-.03-2.89 2.36-4.28 2.46-4.34-1.34-1.96-3.43-2.23-4.17-2.26-1.77-.18-3.46 1.04-4.36 1.04-.9 0-2.29-1.02-3.77-.99-1.93.03-3.72 1.13-4.71 2.86-2.01 3.48-.51 8.63 1.45 11.46.96 1.39 2.1 2.94 3.6 2.88 1.45-.06 2-.93 3.75-.93s2.25.93 3.79.9c1.56-.03 2.56-1.41 3.51-2.8 1.11-1.61 1.56-3.17 1.59-3.25-.04-.02-3.17-1.22-3.14-4.57zM14.16 4.06c.79-.96 1.33-2.3 1.18-3.63-1.14.05-2.53.76-3.35 1.72-.74.85-1.39 2.22-1.21 3.53 1.28.1 2.58-.65 3.38-1.62z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24"><path fill="#2AABEE" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/><path fill="#fff" d="M17.41 7.21l-2.2 10.4c-.16.73-.6.91-1.21.56l-3.34-2.46-1.61 1.55c-.18.18-.33.33-.67.33l.24-3.39 6.18-5.59c.27-.24-.06-.37-.42-.13l-7.64 4.81-3.29-1.03c-.72-.22-.73-.72.15-1.06l12.86-4.96c.6-.22 1.12.14.95 1.03z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="#e9edf6"><path d="M12 .3a12 12 0 00-3.8 23.4c.6.11.82-.26.82-.58v-2.02c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.23-3.22-.12-.3-.53-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 016 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.49 5.92.43.38.82 1.11.82 2.24v3.32c0 .32.22.7.82.58A12 12 0 0012 .3z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="#16e0a1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16.5v2.5a2 2 0 01-2.2 2A19.5 19.5 0 013 5.2 2 2 0 015 3h2.5a2 2 0 012 1.7c.1.9.3 1.7.6 2.5a2 2 0 01-.5 2.1L8.5 10.4a14.5 14.5 0 005.1 5.1l1.1-1.1a2 2 0 012.1-.5c.8.3 1.6.5 2.5.6a2 2 0 011.8 2z"/></svg>'
  };

  /* ---------------- particle background ---------------- */
  function initParticles(canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    let running = true;
    let parts = [];
    let w = 0, h = 0;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const COUNT = Math.min(90, Math.floor(window.innerWidth / 16));
    const COLORS = ['22,224,161', '56,189,248', '227,193,92', '139,123,255'];
    for (let i = 0; i < COUNT; i++) {
      parts.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.6 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.08 + Math.random() * 0.3),
        a: 0.12 + Math.random() * 0.4,
        tw: Math.random() * Math.PI * 2,
        twS: 0.004 + Math.random() * 0.014,
        c: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      parts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.tw += p.twS;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        const alpha = p.a * (0.6 + 0.4 * Math.sin(p.tw));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.c + ',' + alpha.toFixed(3) + ')';
        ctx.fill();
      });
      /* faint connecting lines for the closest pairs */
      ctx.lineWidth = 0.5;
      for (let i = 0; i < parts.length; i += 4) {
        for (let j = i + 4; j < Math.min(parts.length, i + 28); j += 4) {
          const a = parts[i], b = parts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 120 * 120) {
            ctx.strokeStyle = 'rgba(120,150,210,' + (0.05 * (1 - d2 / 14400)).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    frame();

    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) frame();
    });
    return { stop() { running = false; } };
  }

  /* ---------------- password visibility ---------------- */
  function bindPasswordToggle(scope) {
    (scope || document).querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = btn.parentElement.querySelector('input');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = global.Dom.icon(show ? 'eyeoff' : 'eye', 16);
        input.focus();
      });
    });
  }

  /* ---------------- button loading helper ---------------- */
  function withLoading(btn, label, duration, done) {
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '<span class="spinner"></span> ' + label;
    setTimeout(() => {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      btn.innerHTML = old;
      if (done) done();
    }, duration || 1100);
  }

  /* ---------------- field error helpers ---------------- */
  function setErr(input, msg) {
    const field = input.closest('.field');
    if (!field) return;
    field.classList.remove('error');
    void field.offsetWidth; /* restart shake animation */
    field.classList.add('error');
    const err = field.querySelector('.field-err');
    if (err) err.textContent = msg;
    input.addEventListener('input', () => field.classList.remove('error'), { once: true });
  }
  function clearErr(input) {
    const field = input.closest('.field');
    if (field) field.classList.remove('error');
  }

  /* ---------------- showcase ticker (auth pages) ---------------- */
  function fillShowcaseTicker(el) {
    if (!el || !global.MarketData) return;
    const F = global.Format;
    const items = global.MarketData.coins.slice(0, 14).map((c) =>
      '<span class="tape-item"><b>' + c.sym + '</b><span class="p">' + F.price(c.price) + '</span>' +
      '<span class="c ' + (c.chg >= 0 ? 'up' : 'down') + '">' + F.pct(c.chg) + '</span></span>'
    ).join('');
    el.innerHTML = '<div class="tape-track">' + items + items + '</div>';
  }

  /* ---------------- SSO click behaviour ---------------- */
  function bindSsoGrid(scope) {
    (scope || document).querySelectorAll('.sso-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        withLoading(btn, '', 950, () => {
          global.Toast.error('Autentikasi tidak tersedia untuk akun ini.');
        });
      });
    });
  }

  global.AuthUI = {
    SSO, initParticles, bindPasswordToggle, withLoading,
    setErr, clearErr, fillShowcaseTicker, bindSsoGrid
  };
})(window);

/* shake keyframe injected once */
(function () {
  const st = document.createElement('style');
  st.textContent = '.field.error .control{animation:shakeX .45s ease}@keyframes shakeX{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}';
  document.head.appendChild(st);
})();
