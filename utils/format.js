/* ============================================================
   AUREX — Format utilities
   ============================================================ */
(function (global) {
  'use strict';

  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('en-US');
  const numID = new Intl.NumberFormat('id-ID');

  const Format = {
    usd(value, dec) {
      if (typeof dec === 'number') {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: dec, maximumFractionDigits: dec }).format(value);
      }
      return usd2.format(value);
    },
    usd0(value) { return usd.format(value); },
    idr(value) { return idr.format(value); },
    num(value) { return num.format(value); },
    numID(value) { return numID.format(value); },

    /** Compact: 1.2K / 3.4M / 4.8B / 1.1T */
    compact(value, currency) {
      const abs = Math.abs(value);
      const sign = value < 0 ? '-' : '';
      const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
      for (const [div, suffix] of units) {
        if (abs >= div) {
          const n = abs / div;
          const str = n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2);
          return sign + (currency ? '$' : '') + str + suffix;
        }
      }
      return sign + (currency ? '$' : '') + (abs % 1 ? abs.toFixed(2) : abs.toFixed(0));
    },

    /** Price formatting for crypto: adapts decimals to magnitude */
    price(value) {
      if (value >= 1000) return Format.usd(value, 2);
      if (value >= 1) return Format.usd(value, value >= 100 ? 2 : 3);
      if (value >= 0.01) return '$' + value.toFixed(4);
      if (value >= 0.0001) return '$' + value.toFixed(6);
      return '$' + value.toFixed(8);
    },

    pct(value, sign) {
      const s = value >= 0 ? '+' : '';
      return (sign === false ? '' : s) + value.toFixed(2) + '%';
    },

    timeAgo(ts) {
      const diff = Math.max(1, Math.floor((Date.now() - ts) / 1000));
      if (diff < 60) return diff + 's ago';
      if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
      if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
      if (diff < 86400 * 30) return Math.floor(diff / 86400) + 'd ago';
      const d = new Date(ts);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    },

    dateTime(ts) {
      return new Date(ts).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    },

    date(ts) {
      return new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    },

    time(ts) {
      return new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    },

    maskMiddle(str, keepStart, keepEnd, mask) {
      if (!str) return '';
      const s = String(str);
      if (s.length <= keepStart + keepEnd) return s;
      return s.slice(0, keepStart) + (mask || '••••••') + s.slice(s.length - keepEnd);
    },

    uid(prefix) {
      return (prefix || 'AX') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    },

    txid(chain) {
      const chars = '0123456789abcdef';
      let out = '';
      const len = chain === 'BTC' ? 64 : chain === 'TRX' ? 64 : 64;
      for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * 16)];
      return chain === 'BTC' ? out : '0x' + out;
    },

    signedClass(value) { return value >= 0 ? 'up' : 'down'; }
  };

  global.Format = Format;
})(window);
