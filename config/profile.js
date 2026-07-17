/* ============================================================
   AUREX — Local profile overrides (safe configuration file)
   ------------------------------------------------------------
   Sensitive fields (address, national ID, tax ID, bank account,
   phone, email) are shown MASKED on screen. To configure the
   masked representation, edit the values below — this file is
   local-only and is read before Authentication Service boots.
   ============================================================ */
(function (global) {
  'use strict';

  global.AUREX_PROFILE_OVERRIDES = {
    astikaratukl: {
      email: 'a•••••••a@aurex.exchange',
      phone: '+62 ••• •••• 2190',
      address: 'Jl. ••••••••• No. ••, Kebayoran Baru, Jakarta Selatan 12•••',
      nationalId: '••••••••••••2190',
      taxId: '••.•••.•••.•-•••.•19',
      bankAccount: 'BCA •••• ••2190',
      residence: 'Jakarta, Indonesia'
    },
    enoarfnda007: {
      email: 'e••••••7@aurex.exchange',
      phone: '+62 ••• •••• 7743',
      address: 'Jl. ••••••• No. ••, Coblong, Bandung 40•••',
      nationalId: '••••••••••••7743',
      taxId: '••.•••.•••.•-•••.•43',
      bankAccount: 'Mandiri •••• ••7743',
      residence: 'Bandung, Indonesia'
    }
  };
})(window);
