/* ============================================================
   AUREX — Widget builders (stat cards, tables, coin cells, etc.)
   ============================================================ */
(function (global) {
  'use strict';

  const W = {};
  const D = () => global.Dom;
  const F = () => global.Format;

  W.coinLogo = function (sym, size) {
    const c = global.MarketData.coinBySym(sym);
    const bg = c ? c.color : '#5b6b8c';
    const letter = sym.length > 4 ? sym.slice(0, 4) : sym;
    return '<div class="coin-logo" style="width:' + (size || 30) + 'px;height:' + (size || 30) + 'px;font-size:' + ((size || 30) > 34 ? 12 : 10.5) + 'px;background:linear-gradient(160deg,' + bg + ',' + shade(bg, -32) + ')">' + letter + '</div>';
  };

  function shade(hex, pct) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + pct));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + pct));
    const b = Math.min(255, Math.max(0, (n & 255) + pct));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }
  W.shade = shade;

  W.coinCell = function (sym, opts) {
    const o = opts || {};
    const c = global.MarketData.coinBySym(sym) || { name: sym };
    return '<div class="coin-cell">' + W.coinLogo(sym, o.size || 30) +
      '<div><div class="coin-name">' + sym + (o.pair ? '<span style="color:var(--text-3)">/USDT</span>' : '') + '</div>' +
      '<div class="coin-sub">' + c.name + '</div></div></div>';
  };

  W.pct = function (v, plain) {
    const cls = v >= 0 ? 'up' : 'down';
    const sign = v >= 0 ? '+' : '';
    if (plain) return '<span class="' + cls + '">' + sign + v.toFixed(2) + '%</span>';
    return '<span class="badge ' + cls + '">' + sign + v.toFixed(2) + '%</span>';
  };

  W.statCard = function (o) {
    return '<div class="panel stat-card" ' + (o.reveal !== false ? '' : '') + '>' +
      '<div class="stat-top"><span class="stat-label">' + o.label + '</span>' +
      (o.icon ? '<span class="stat-icon ' + (o.iconTone || '') + '">' + D().icon(o.icon, 18) + '</span>' : '') + '</div>' +
      '<div class="stat-value ' + (o.tone || '') + '" ' +
        (o.count !== false
          ? 'data-count="' + o.raw + '" data-format="' + (o.format || 'num') + '" data-duration="' + (o.duration || 900) + '"'
          : '') + '>' + o.value + '</div>' +
      (o.delta !== undefined
        ? '<div class="stat-delta">' + o.delta + '</div>'
        : '<div class="stat-delta">' + (o.hint || '') + '</div>') +
      '</div>';
  };

  W.sparkCanvas = function (sym, w, h, chg) {
    const id = 'spk-' + sym + '-' + Math.random().toString(36).slice(2, 8);
    const data = JSON.stringify(global.MarketData.sparkline(sym, 36)).replace(/"/g, '&quot;');
    setTimeout(() => {
      const cv = document.getElementById(id);
      if (cv) global.Charts.drawSparkline(cv, JSON.parse(data.replace(/&quot;/g, '"')), (chg || 0) >= 0);
    }, 30);
    return '<canvas id="' + id + '" style="width:' + (w || 96) + 'px;height:' + (h || 30) + 'px;display:block"></canvas>';
  };

  W.table = function (columns, rows, opts) {
    const o = opts || {};
    let html = '<div class="tbl-wrap"' + (o.maxH ? ' style="max-height:' + o.maxH + 'px;overflow-y:auto"' : '') + '><table class="tbl"><thead><tr>';
    columns.forEach((c) => {
      html += '<th class="' + (c.cls || '') + '">' + c.label + '</th>';
    });
    html += '</tr></thead><tbody>';
    rows.forEach((r) => {
      html += '<tr' + (r.click ? ' data-click="' + r.click + '" style="cursor:pointer"' : '') + (r.hl ? ' class="row-hl"' : '') + '>';
      r.cells.forEach((cell, i) => {
        html += '<td class="' + (columns[i].cls || '') + '">' + cell + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    return html;
  };

  W.empty = function (msg, icon) {
    return '<div class="empty-state">' + D().icon(icon || 'boxes', 34) + '<div>' + msg + '</div></div>';
  };

  W.panel = function (o) {
    return '<section class="panel ' + (o.cls || '') + ' ' + (o.glow ? 'glow-edge' : '') + '">' +
      (o.title
        ? '<div class="panel-head"><div><h3 class="panel-title">' + (o.icon ? D().icon(o.icon, 16) : '') + o.title + '</h3>' +
          (o.sub ? '<div class="panel-sub">' + o.sub + '</div>' : '') + '</div>' +
          (o.actions ? '<div class="panel-actions">' + o.actions + '</div>' : '') + '</div>'
        : '') +
      o.body + '</section>';
  };

  W.segbar = function (segments, height) {
    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    return '<div style="display:flex;height:' + (height || 9) + 'px;border-radius:8px;overflow:hidden;gap:2px">' +
      segments.map((s) =>
        '<div style="width:' + (s.value / total * 100).toFixed(2) + '%;background:' + s.color + ';border-radius:4px" data-tip="' + s.label + ' · ' + (s.value / total * 100).toFixed(1) + '%"></div>'
      ).join('') + '</div>';
  };

  W.legend = function (segments) {
    return '<div style="display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:12px">' +
      segments.map((s) =>
        '<span style="display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:var(--text-2)">' +
        '<i style="width:9px;height:9px;border-radius:3px;background:' + s.color + '"></i>' + s.label + '</span>'
      ).join('') + '</div>';
  };

  W.methodCard = function (m, group, selected) {
    return '<div class="method-card ' + (selected ? 'selected' : '') + '" data-method="' + m.name + '" data-group="' + group + '">' +
      '<div class="m-logo" style="background:linear-gradient(160deg,' + m.color + ',' + W.shade(m.color, -40) + ');color:' + (m.dark ? '#141414' : '#fff') + '">' +
      m.name.replace(' by BCA', '').slice(0, 2).toUpperCase() + '</div>' +
      '<div class="m-name">' + m.name + '</div>' +
      '<div class="m-sub">' + m.full + '</div>' +
      '<div class="m-fee"><span class="badge neutral">' + m.tag + '</span></div></div>';
  };

  W.bankInitials = function (name) { return name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(); };

  W.pageHead = function (o) {
    return '<div class="page-head"><div>' +
      '<div class="crumb">' + D().icon(o.icon || 'grid', 13) + ' AUREX ' + (o.crumb ? ' / ' + o.crumb : '') + '</div>' +
      '<h1>' + o.title + '</h1>' +
      (o.sub ? '<div class="p-sub">' + o.sub + '</div>' : '') +
      '</div>' + (o.actions ? '<div class="panel-actions" style="gap:10px">' + o.actions + '</div>' : '') + '</div>';
  };

  W.txStatus = function (s) {
    const map = {
      Completed: 'success', Confirmed: 'success', Credited: 'success',
      Processing: 'blue', Pending: 'blue', Reviewing: 'violet',
      Failed: 'danger', Rejected: 'danger', Cancelled: 'neutral',
      Open: 'blue', Filled: 'success', Partial: 'violet'
    };
    return '<span class="badge ' + (map[s] || 'neutral') + '">' + s + '</span>';
  };

  W.buySell = function (side) {
    return side === 'Buy'
      ? '<span class="badge up">Buy</span>'
      : '<span class="badge down">Sell</span>';
  };

  global.Widgets = W;
})(window);
