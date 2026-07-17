/* ============================================================
   AUREX — Form validators (shared rules for auth & in-app forms)
   ============================================================ */
(function (global) {
  'use strict';

  const Validators = {
    username(v) {
      const s = String(v || '').trim();
      if (s.length < 4) return 'Minimal 4 karakter.';
      if (!/^[a-zA-Z0-9._-]+$/.test(s)) return 'Hanya huruf, angka, titik, dash, underscore.';
      return null;
    },
    email(v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim())
        ? null
        : 'Masukkan alamat email yang valid.';
    },
    phoneID(v) {
      return /^\+?[\d\s-]{9,17}$/.test(String(v || '').trim())
        ? null
        : 'Nomor telepon tidak valid — gunakan format internasional.';
    },
    passwordStrength(v) {
      const s = String(v || '');
      let score = 0;
      if (s.length >= 12) score++;
      if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
      if (/\d/.test(s)) score++;
      if (/[^A-Za-z0-9]/.test(s) && s.length >= 14) score++;
      return score; /* 0..4 */
    },
    amount(v, min, max) {
      const n = parseFloat(String(v || '').replace(/[^0-9.]/g, ''));
      if (!(n > 0)) return 'Masukkan jumlah yang valid.';
      if (typeof min === 'number' && n < min) return 'Minimal ' + min.toLocaleString('id-ID') + '.';
      if (typeof max === 'number' && n > max) return 'Maksimal ' + max.toLocaleString('id-ID') + '.';
      return null;
    },
    required(v, label) {
      return String(v || '').trim() ? null : (label || 'Field ini') + ' wajib diisi.';
    }
  };

  global.Validators = Validators;
})(window);
