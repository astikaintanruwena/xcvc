/* ============================================================
   AUREX — Visual CAPTCHA (canvas-based, local only)
   ============================================================ */
(function (global) {
  'use strict';

  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  const Captcha = {
    generate(length) {
      let code = '';
      for (let i = 0; i < (length || 5); i++) {
        code += CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      return code;
    },

    draw(canvas, code) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width, h = canvas.height;

      // Background — deep midnight with aurora tint
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0a1222');
      bg.addColorStop(0.55, '#0d1730');
      bg.addColorStop(1, '#0a1a2c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Noise dots
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = 'rgba(' + (Math.random() > 0.5 ? '56,189,248' : '22,224,161') + ',' + (0.05 + Math.random() * 0.18) + ')';
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interference curves
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(' + (Math.random() > 0.5 ? '227,193,92' : '56,189,248') + ',' + (0.14 + Math.random() * 0.2) + ')';
        ctx.lineWidth = 1 + Math.random();
        ctx.beginPath();
        const y = Math.random() * h;
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 12) {
          ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * (4 + Math.random() * 8));
        }
        ctx.stroke();
      }

      // Characters
      const step = w / (code.length + 1);
      const colors = ['#e3c15c', '#16e0a1', '#38bdf8', '#9db4ff', '#f0f4fb'];
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        const fs = 22 + Math.random() * 8;
        ctx.font = '700 ' + fs + 'px "Space Grotesk", "Segoe UI", monospace, sans-serif';
        ctx.translate(step * (i + 1), h / 2 + (Math.random() * 10 - 5));
        ctx.rotate((Math.random() * 44 - 22) * Math.PI / 180);
        ctx.fillStyle = colors[i % colors.length];
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 6;
        ctx.fillText(code[i], -fs / 3, fs / 3);
        ctx.restore();
      }

      // Strike line
      ctx.strokeStyle = 'rgba(231,236,245,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(6, h * (0.35 + Math.random() * 0.3));
      ctx.lineTo(w - 6, h * (0.35 + Math.random() * 0.3));
      ctx.stroke();
    },

    verify(input, code) {
      return String(input || '').trim().toUpperCase() === String(code || '').toUpperCase();
    }
  };

  global.Captcha = Captcha;
})(window);
