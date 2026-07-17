/* ============================================================
   AUREX — Charting engine (canvas, zero-dependency)
   Candlestick (live), Depth, Donut, Line, Sparkline, Pseudo-QR
   ============================================================ */
(function (global) {
  'use strict';

  const COL = {
    up: '#16e0a1', down: '#ff5f6d',
    grid: 'rgba(148,163,184,.08)', text: '#69748e',
    axis: 'rgba(148,163,184,.25)', accent: '#38bdf8'
  };

  function setupCanvas(canvas) {
    const dpr = Math.max(1, Math.min(2.5, global.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(50, rect.width), h = Math.max(30, rect.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function niceStep(range, targetCount) {
    const raw = range / targetCount;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = norm >= 5 ? 10 : norm >= 2.2 ? 5 : norm >= 1.2 ? 2.5 : norm >= 0.6 ? 1 : 0.5;
    return step * mag;
  }

  function fmtAxis(v) {
    if (v >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
    if (v >= 10) return v.toFixed(2);
    if (v >= 0.01) return v.toFixed(4);
    return v.toFixed(6);
  }

  /* ============================ Candlestick ============================ */
  function CandleChart(canvas, opts) {
    const o = opts || {};
    let data = [];
    let cross = null;
    let destroyed = false;
    const padL = 10, padR = 66, padT = 14, padB = 22;
    const volRatio = 0.16;
    let liveCandleIndex = -1;

    function render() {
      if (!data.length) return;
      const { ctx, w, h } = setupCanvas(canvas);
      ctx.clearRect(0, 0, w, h);

      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const priceH = plotH * (1 - volRatio);
      const volH = plotH * volRatio;

      let min = Infinity, max = -Infinity, maxV = 0;
      data.forEach((k) => {
        if (k.l < min) min = k.l;
        if (k.h > max) max = k.h;
        if (k.v > maxV) maxV = k.v;
      });
      const spread = max - min || 1;
      min -= spread * 0.06; max += spread * 0.06;

      const xOf = (i) => padL + (i + 0.5) * (plotW / data.length);
      const yOf = (p) => padT + (1 - (p - min) / (max - min)) * priceH;
      const bw = Math.max(2, Math.min(12, (plotW / data.length) * 0.62));

      /* horizontal grid + price labels */
      ctx.font = '10px ' + (getComputedStyle(document.body).getPropertyValue('--font-mono') || 'monospace');
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const step = niceStep(max - min, 6);
      for (let p = Math.ceil(min / step) * step; p <= max; p += step) {
        const y = yOf(p);
        ctx.strokeStyle = COL.grid;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR + 6, y); ctx.stroke();
        ctx.fillStyle = COL.text;
        ctx.fillText(fmtAxis(p), w - padR + 10, y);
      }

      /* volume bars (bottom band) */
      data.forEach((k, i) => {
        const vh = (k.v / maxV) * (volH - 4);
        const x = xOf(i);
        ctx.fillStyle = k.c >= k.o ? 'rgba(22,224,161,.22)' : 'rgba(255,95,109,.22)';
        ctx.fillRect(x - bw / 2, padT + priceH + 4 + (volH - 4 - vh), bw, vh);
      });

      /* candles */
      data.forEach((k, i) => {
        const x = xOf(i);
        const bull = k.c >= k.o;
        ctx.strokeStyle = bull ? COL.up : COL.down;
        ctx.lineWidth = Math.max(1, bw * 0.16);
        ctx.beginPath();
        ctx.moveTo(x, yOf(k.h));
        ctx.lineTo(x, yOf(k.l));
        ctx.stroke();
        ctx.fillStyle = bull ? COL.up : COL.down;
        const y1 = yOf(Math.max(k.o, k.c)), y2 = yOf(Math.min(k.o, k.c));
        ctx.fillRect(x - bw / 2, y1, bw, Math.max(1.5, y2 - y1));
        if (i === liveCandleIndex && o.liveGlow !== false) {
          ctx.save();
          ctx.shadowColor = bull ? COL.up : COL.down;
          ctx.shadowBlur = 14;
          ctx.fillRect(x - bw / 2, y1, bw, Math.max(1.5, y2 - y1));
          ctx.restore();
        }
      });

      /* last price line */
      const last = data[data.length - 1].c;
      const ly = yOf(last);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = data[data.length - 1].c >= data[data.length - 1].o ? 'rgba(22,224,161,.55)' : 'rgba(255,95,109,.55)';
      ctx.beginPath(); ctx.moveTo(padL, ly); ctx.lineTo(w - padR + 6, ly); ctx.stroke();
      ctx.setLineDash([]);
      /* price tag */
      const txt = fmtAxis(last);
      const tw = ctx.measureText(txt).width + 10;
      ctx.fillStyle = last >= data[data.length - 1].o ? COL.up : COL.down;
      ctx.beginPath();
      const ry = ly - 8;
      ctx.roundRect(w - padR + 4, ry, padR - 6, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#061019';
      ctx.fillText(txt, w - padR + 9, ly + 0.5);

      /* time labels (start / mid / end) */
      ctx.fillStyle = COL.text;
      ctx.textAlign = 'center';
      const yT = h - 8;
      ctx.fillText('09:00', padL + 14, yT);
      ctx.fillText('13:00', padL + plotW / 2, yT);
      const now = new Date();
      ctx.fillText(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), padL + plotW - 18, yT);

      /* crosshair */
      if (cross) {
        const i = Math.max(0, Math.min(data.length - 1, cross.i));
        const k = data[i];
        const cx = xOf(i);
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(148,180,255,.4)';
        ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + plotH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(padL, cross.y); ctx.lineTo(w - padR + 6, cross.y); ctx.stroke();
        ctx.setLineDash([]);

        /* info box */
        const bull = k.c >= k.o;
        const info = [
          ['O', fmtAxis(k.o)], ['H', fmtAxis(k.h)],
          ['L', fmtAxis(k.l)], ['C', fmtAxis(k.c)],
          ['Vol', Math.round(k.v).toLocaleString('en-US')]
        ];
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = '10.5px ' + (getComputedStyle(document.body).getPropertyValue('--font-mono') || 'monospace');
        let bx = padL + 8;
        info.forEach(([label, val]) => {
          ctx.fillStyle = COL.text;
          ctx.fillText(label + ' ', bx, padT + 4);
          bx += ctx.measureText(label + ' ').width;
          ctx.fillStyle = label === 'C' || label === 'O' ? (bull ? COL.up : COL.down) : '#c7d2e6';
          ctx.fillText(val + '   ', bx, padT + 4);
          bx += ctx.measureText(val + '   ').width;
        });

        /* hovered price on axis */
        const pv = min + (1 - (cross.y - padT) / priceH) * (max - min);
        if (cross.y >= padT && cross.y <= padT + priceH) {
          const pt = fmtAxis(pv);
          ctx.fillStyle = '#1d2a45';
          ctx.beginPath(); ctx.roundRect(w - padR + 4, cross.y - 8, padR - 6, 16, 4); ctx.fill();
          ctx.fillStyle = '#dfe8fb';
          ctx.fillText(pt, w - padR + 9, cross.y + 5.4);
        }
      }
    }

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const plotW = rect.width - padL - padR;
      const i = Math.floor(((x - padL) / plotW) * data.length);
      cross = { i, y };
      render();
    }
    function onLeave() { cross = null; render(); }

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    let ro = null;
    if (global.ResizeObserver) {
      ro = new ResizeObserver(() => { if (!destroyed) render(); });
      ro.observe(canvas);
    }

    return {
      setData(arr) { data = arr.slice(); liveCandleIndex = -1; render(); },
      tick(price, volumeD) {
        if (!data.length) return;
        const last = data[data.length - 1];
        if (liveCandleIndex !== data.length - 1) liveCandleIndex = data.length - 1;
        last.c = price;
        if (price > last.h) last.h = price;
        if (price < last.l) last.l = price;
        last.v += volumeD || 0;
        render();
      },
      render,
      destroy() {
        destroyed = true;
        canvas.removeEventListener('mousemove', onMove);
        canvas.removeEventListener('mouseleave', onLeave);
        if (ro) ro.disconnect();
      }
    };
  }

  /* ============================ Depth chart ============================ */
  function DepthChart(canvas, midPrice, imb) {
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    const pad = 8;
    const plotW = w - pad * 2, plotH = h - pad * 2;
    const mid = w / 2;
    const rnd = global.MarketData ? global.MarketData.rng(4242) : Math.random;

    function side(sign, color, fill) {
      ctx.beginPath();
      ctx.moveTo(mid, pad + plotH);
      let cum = 0;
      const levels = 34;
      for (let i = 0; i <= levels; i++) {
        cum += (rnd() * 0.6 + 0.42) * (1 + (levels - i) * 0.018) * (sign < 0 ? (imb || 1) : 2 - (imb || 1));
        const x = mid + sign * (i / levels) * (plotW / 2);
        const y = pad + plotH - Math.min(1, cum / 26) * plotH;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(mid + sign * plotW / 2, pad + plotH);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, pad, 0, h);
      g.addColorStop(0, fill);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    side(-1, 'rgba(22,224,161,.95)', 'rgba(22,224,161,.2)');
    side(1, 'rgba(255,95,109,.95)', 'rgba(255,95,109,.2)');

    /* mid line + label */
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = COL.axis;
    ctx.beginPath(); ctx.moveTo(mid, pad); ctx.lineTo(mid, pad + plotH); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '10px monospace';
    ctx.fillStyle = COL.text;
    ctx.textAlign = 'center';
    ctx.fillText(fmtAxis(midPrice), mid, h - 2);
  }

  /* ============================ Donut ============================ */
  function DonutChart(canvas, segments, centerLabel, centerValue) {
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) / 2 - 8;
    const rIn = R * 0.68;
    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    let angle = -Math.PI / 2;
    segments.forEach((seg) => {
      const span = (seg.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, angle + 0.02, angle + span - 0.02);
      ctx.arc(cx, cy, rIn, angle + span - 0.02, angle + 0.02, true);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      angle += span;
    });
    if (centerValue) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9edf6';
      ctx.font = '700 ' + Math.round(R * 0.3) + 'px "Space Grotesk", sans-serif';
      ctx.fillText(centerValue, cx, cy + 2);
      ctx.fillStyle = COL.text;
      ctx.font = '10px sans-serif';
      ctx.fillText(centerLabel || '', cx, cy + R * 0.28 + 8);
    }
  }

  /* ============================ Line ============================ */
  function LineChart(canvas, data, opts) {
    const o = opts || {};
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    if (!data || data.length < 2) return;
    const padL = o.axis ? 44 : 6, padR = 8, padT = 8, padB = o.axis ? 20 : 8;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    const min = Math.min.apply(null, data), max = Math.max.apply(null, data);
    const spread = max - min || 1;
    const xOf = (i) => padL + (i / (data.length - 1)) * plotW;
    const yOf = (v) => padT + (1 - (v - min) / spread) * plotH;

    if (o.axis) {
      ctx.font = '9.5px monospace'; ctx.fillStyle = COL.text; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const step = niceStep(spread, 4);
      for (let p = Math.ceil(min / step) * step; p <= max; p += step) {
        const y = yOf(p);
        ctx.strokeStyle = COL.grid;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillText(fmtAxis(p), padL - 6, y);
      }
    }

    const color = o.color || COL.accent;
    /* area */
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(data[0]));
    for (let i = 1; i < data.length; i++) {
      const xPrev = xOf(i - 1), yPrev = yOf(data[i - 1]);
      const xCur = xOf(i), yCur = yOf(data[i]);
      ctx.quadraticCurveTo(xPrev, yPrev, (xPrev + xCur) / 2, (yPrev + yCur) / 2);
    }
    ctx.lineTo(xOf(data.length - 1), yOf(data[data.length - 1]));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineTo(xOf(data.length - 1), padT + plotH);
    ctx.lineTo(xOf(0), padT + plotH);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    const hexGrad = {
      '#38bdf8': 'rgba(56,189,248,.22)', '#16e0a1': 'rgba(22,224,161,.22)',
      '#e3c15c': 'rgba(227,193,92,.22)', '#9f8bff': 'rgba(159,139,255,.22)',
      '#ff5f6d': 'rgba(255,95,109,.22)'
    };
    g.addColorStop(0, hexGrad[color] || color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fill();

    /* glow dot at end */
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(xOf(data.length - 1), yOf(data[data.length - 1]), 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ============================ Sparkline ============================ */
  function drawSparkline(canvas, data, positive) {
    const { ctx, w, h } = setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    if (!data || data.length < 2) return;
    const min = Math.min.apply(null, data), max = Math.max.apply(null, data);
    const spread = max - min || 1;
    const xOf = (i) => 2 + (i / (data.length - 1)) * (w - 4);
    const yOf = (v) => 3 + (1 - (v - min) / spread) * (h - 6);
    const color = positive ? COL.up : COL.down;
    ctx.beginPath();
    data.forEach((v, i) => (i ? ctx.lineTo(xOf(i), yOf(v)) : ctx.moveTo(xOf(0), yOf(v))));
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineTo(xOf(data.length - 1), h);
    ctx.lineTo(xOf(0), h);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, positive ? 'rgba(22,224,161,.25)' : 'rgba(255,95,109,.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fill();
  }

  /* ============================ Pseudo-QR ============================ */
  function drawPseudoQR(canvas, seedStr) {
    let seed = 0;
    const str = seedStr || 'AUREX';
    for (let i = 0; i < str.length; i++) seed = (seed * 31 + str.charCodeAt(i)) >>> 0;
    const rnd = global.MarketData ? global.MarketData.rng(seed) : Math.random;
    const n = 25;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cell = size / n;
    ctx.fillStyle = '#0a0f1c';
    ctx.fillRect(0, 0, size, size);

    function finder(cx, cy) {
      ctx.fillStyle = '#e9edf6';
      ctx.fillRect(cx * cell, cy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#0a0f1c';
      ctx.fillRect((cx + 1) * cell, (cy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#16e0a1';
      ctx.fillRect((cx + 2) * cell, (cy + 2) * cell, 3 * cell, 3 * cell);
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const inFinder = (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
        if (inFinder) continue;
        if (rnd() > 0.52) {
          ctx.fillStyle = rnd() > 0.94 ? '#38bdf8' : '#dbe4f2';
          ctx.fillRect(x * cell + 0.6, y * cell + 0.6, cell - 1.2, cell - 1.2);
        }
      }
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  }

  global.Charts = { CandleChart, DepthChart, DonutChart, LineChart, drawSparkline, drawPseudoQR };
})(window);
