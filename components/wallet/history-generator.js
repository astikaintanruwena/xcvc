/* ============================================================
   AUREX — Historical Activity Generator (pure frontend add-on)
   ------------------------------------------------------------
   KONDISI KHUSUS — hanya username "astikaratukl":
   Membangun dataset riwayat 2017 → sekarang secara deterministik
   (seed per username) sehingga setiap refresh konsisten.
   Murni data — tidak menyentuh DOM, tidak mengubah file lain,
   tidak menulis DashData. Rekening fiat SELALU BCA atas nama
   ASTIKA INTAN RUWENA (•••• ••3974) karena hanya itu yang
   terdaftar pada akun ini.
   ============================================================ */
(function (global) {
  'use strict';

  const DAY = 86400000;
  const OWNER = 'ASTIKA INTAN RUWENA';
  const BANK_MASK = '•••• ••3974';

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* harga historis kasar per tahun (koheren dengan harga live) */
  const PX = {
    BTC: { 2017: 4200, 2018: 6800, 2019: 8200, 2020: 17000, 2021: 48000, 2022: 20000, 2023: 30000, 2024: 72000, 2025: 118000, 2026: 157800 },
    ETH: { 2017: 320, 2018: 480, 2019: 180, 2020: 620, 2021: 3400, 2022: 1300, 2023: 1900, 2024: 3100, 2025: 4200, 2026: 6100 },
    SOL: { 2020: 3.2, 2021: 150, 2022: 35, 2023: 60, 2024: 180, 2025: 220, 2026: 262 },
    XRP: { 2017: 0.22, 2018: 0.40, 2019: 0.30, 2020: 0.45, 2021: 0.90, 2022: 0.50, 2023: 0.70, 2024: 1.30, 2025: 2.40, 2026: 2.80 },
    BNB: { 2018: 9, 2019: 18, 2020: 28, 2021: 420, 2022: 260, 2023: 300, 2024: 560, 2025: 650, 2026: 688 },
    ADA: { 2018: 0.06, 2019: 0.045, 2020: 0.12, 2021: 1.10, 2022: 0.40, 2023: 0.45, 2024: 0.90, 2025: 1.05, 2026: 1.38 },
    DOGE: { 2018: 0.0028, 2019: 0.0024, 2020: 0.004, 2021: 0.22, 2022: 0.08, 2023: 0.09, 2024: 0.19, 2025: 0.31, 2026: 0.37 }
  };
  const ERA = { 2017: 0.05, 2018: 0.07, 2019: 0.10, 2020: 0.18, 2021: 0.42, 2022: 0.30, 2023: 0.45, 2024: 0.70, 2025: 1.00, 2026: 1.10 };

  function pxOf(sym, year) {
    const t = PX[sym];
    if (!t) return 1;
    const years = Object.keys(t).map(Number);
    const past = years.filter((y) => y <= year);
    return t[past.length ? Math.max.apply(null, past) : Math.min.apply(null, years)];
  }

  function build(username) {
    const MD = global.MarketData;
    const F = global.Format;
    const seed0 = hashStr('hsx.' + username);
    const now = Date.now();
    const used = {};
    const out = [];

    /* --- id unik per tanggal --- */
    function uid(prefix, at, rr) {
      const d = new Date(at);
      const ymd = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      let n = Math.floor(100000 + rr() * 900000);
      let id = '';
      do { id = prefix + '-' + ymd + '-' + (n++); } while (used[id]);
      used[id] = 1;
      return id;
    }

    /* --- generator hash blockchain --- */
    function txHash(sym, rr) {
      const hex = '0123456789abcdef';
      const b58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
      const b32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
      let h = '', i;
      if (sym === 'BTC') { h = 'bc1q'; for (i = 0; i < 38; i++) h += b32[Math.floor(rr() * b32.length)]; return h; }
      if (sym === 'XRP') { h = 'r'; for (i = 0; i < 33; i++) h += b58[Math.floor(rr() * b58.length)]; return h; }
      if (sym === 'SOL') { h = ''; for (i = 0; i < 87; i++) h += b58[Math.floor(rr() * b58.length)]; return h; }
      h = '0x'; for (i = 0; i < 40; i++) h += hex[Math.floor(rr() * 16)];
      return h;
    }
    function chainOf(sym) {
      return { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP Ledger', BNB: 'BSC', ADA: 'Cardano', DOGE: 'Dogecoin', USDT: 'Tron', USDC: 'Ethereum' }[sym] || 'Ethereum';
    }

    /* --- waktu acak dalam tahun tertentu --- */
    function inYear(year, rr) {
      const nowD = new Date(now);
      const maxM = year === nowD.getFullYear() ? nowD.getMonth() : 11;
      const m = Math.floor(rr() * (maxM + 1));
      const maxD = (year === nowD.getFullYear() && m === nowD.getMonth()) ? Math.max(1, nowD.getDate() - 1) : 28;
      const day = 1 + Math.floor(rr() * maxD);
      const hh = Math.floor(rr() * 24), mm = Math.floor(rr() * 60), ss = Math.floor(rr() * 60);
      return new Date(year, m, day, hh, mm, ss).getTime();
    }

    function fmtQty(v) {
      if (v >= 1000) return Math.round(v).toLocaleString('en-US');
      if (v >= 10) return v.toFixed(2);
      if (v >= 1) return v.toFixed(3);
      return v.toFixed(v < 0.01 ? 8 : 5);
    }
    const idrAmt = (v) => Math.round(v / 100000) * 100000;
    const esc = (year) => ERA[year] || 1;

    /* ============ ANCHOR EVENTS (beberapa menit/jam lalu) ============ */
    function anchors() {
      const rr = MD.rng(seed0 ^ 0xA11CE);
      const list = [];
      const min = (m) => now - m * 60000;

      list.push({ tab: 'rw', at: min(12 + Math.floor(rr() * 9)), cat: 'Trading Cashback', icon: 'gift', status: 'Completed',
        ref: uid('RW', min(12), rr), amount: '+' + (80 + rr() * 120).toFixed(2) + ' USDT', usd: 96.4,
        note: 'Rebate maker/taker mingguan · Tier VIP Diamond' });

      const pxB = (MD.coinBySym('BTC') || { price: 157800 }).price;
      const qtyB = 0.35 + rr() * 0.4;
      list.push({ tab: 'tr', at: min(34 + Math.floor(rr() * 23)), cat: 'Market Buy', pair: 'BTC/USDT', side: 'Buy',
        status: 'Filled', ref: uid('TRD', min(34), rr), price: F.price(pxB), qty: fmtQty(qtyB), usd: qtyB * pxB,
        fee: qtyB * pxB * 0.00045, note: 'Eksekusi market instan · slippage 0.01%' });

      const depNow = idrAmt(850000000);
      list.push({ tab: 'dep', at: min(118 + Math.floor(rr() * 41)), cat: 'Deposit IDR', method: 'BCA', bank: true,
        status: 'Completed', ref: uid('DP', min(118), rr), amountIdr: depNow, usd: depNow / 15850,
        note: 'Kliring instan · rekening terdaftar' });

      const qtyE = 8 + rr() * 9;
      list.push({ tab: 'dep', at: min(297 + Math.floor(rr() * 66)), cat: 'Crypto — ETH', sym: 'ETH', method: 'Ethereum',
        status: 'Completed', ref: uid('CR', min(297), rr), qty: fmtQty(qtyE),
        tx: txHash('ETH', rr), usd: qtyE * 6100, note: '12 konfirmasi jaringan' });

      list.push({ tab: 'rw', at: min(1413), cat: 'Staking Reward', icon: 'sprout', status: 'Completed',
        ref: uid('RW', min(1413), rr), amount: '+' + (120 + rr() * 60).toFixed(2) + ' USDT', usd: 148.2,
        note: 'Flexible Earn · auto-compound harian' });

      list.push({ tab: 'wd', at: now - DAY - 3600000 * 2 - 600000 * 18, cat: 'Withdraw IDR', method: 'BCA •••• ••3974',
        bank: true, status: 'Pending', ref: uid('WD', now - DAY, rr), amountIdr: 75000000, usd: 75000000 / 15850,
        note: 'Menunggu konfirmasi bank' });

      list.push({ tab: 'dep', at: now - DAY - 3600000 * 4, cat: 'Deposit IDR', method: 'BCA', bank: true,
        status: 'Processing', ref: uid('DP', now - DAY - 3600000 * 4, rr), amountIdr: 1250000000, usd: 1250000000 / 15850,
        note: 'Verifikasi kliring nominal besar (RTGS)' });

      const pxE2 = 6100, qtyE2 = 30 + rr() * 18;
      list.push({ tab: 'tr', at: now - 2 * DAY - 3600000 * 3, cat: 'Limit Sell', pair: 'ETH/USDT', side: 'Sell',
        status: 'Filled', ref: uid('ORD', now - 2 * DAY, rr), price: F.price(pxE2), qty: fmtQty(qtyE2),
        usd: qtyE2 * pxE2, fee: qtyE2 * pxE2 * 0.0003, note: 'Limit tereksekusi penuh' });

      list.push({ tab: 'rw', at: now - 3 * DAY - 3600000 * 5, cat: 'VIP Cashback', icon: 'crown', status: 'Completed',
        ref: uid('RW', now - 3 * DAY, rr), amount: '+' + (900 + rr() * 700).toFixed(2) + ' USDT', usd: 1240,
        note: 'Cashback volume bulanan VIP Diamond' });

      const qtyB2 = 0.6 + rr() * 0.5;
      list.push({ tab: 'wd', at: now - 5 * DAY - 3600000 * 7, cat: 'Crypto — BTC', sym: 'BTC', method: 'Bitcoin',
        status: 'Completed', ref: uid('WD', now - 5 * DAY, rr), qty: fmtQty(qtyB2),
        tx: txHash('BTC', rr), usd: qtyB2 * 157800, note: 'Cold wallet consolidation · whitelisted address' });

      list.push({ tab: 'sec', at: now - 6 * DAY - 3600000 * 6, cat: 'Security Verification', icon: 'fingerprint',
        status: 'Completed', ref: uid('SEC', now - 6 * DAY, rr), note: 'Verifikasi berkala perangkat & kredensial · lulus' });

      const qtyS = 180 + rr() * 220;
      list.push({ tab: 'tr', at: now - 9 * DAY - 3600000 * 4, cat: 'Market Sell', pair: 'SOL/USDT', side: 'Sell',
        status: 'Filled', ref: uid('TRD', now - 9 * DAY, rr), price: F.price(262), qty: fmtQty(qtyS),
        usd: qtyS * 262, fee: qtyS * 262 * 0.0005, note: 'Eksekusi market instan' });

      return list;
    }

    /* ============ DEPOSITS ============ */
    function deposits() {
      const rr = MD.rng(seed0 ^ 0xD390);
      const list = [];
      const makeFiat = (at, y) => {
        let amt = idrAmt(2500000 + rr() * 12500000);
        if (esc(y) >= 0.42 && rr() < 0.22) amt = idrAmt(amt * (8 + rr() * 60));
        return { tab: 'dep', at, cat: 'Deposit IDR', method: 'BCA', bank: true, status: 'Completed',
          ref: uid('DP', at, rr), amountIdr: amt, usd: amt / 15850, note: 'Kliring instan · rekening terdaftar' };
      };
      const makeSettlement = (at, y) => {
        const amt = idrAmt((15000000 + rr() * 90000000) * (esc(y) + 0.1));
        return { tab: 'dep', at, cat: 'Bank Settlement', method: 'BCA', bank: true, status: 'Completed',
          ref: uid('STL', at, rr), amountIdr: amt, usd: amt / 15850, note: 'Settlement desk institusional · T+0' };
      };
      const makeTransferIn = (at, y) => {
        const usd = Math.round((5000 + rr() * 900000) * (esc(y) + 0.05));
        return { tab: 'dep', at, cat: 'Transfer In', internal: true, method: 'Funding → Spot', status: 'Completed',
          ref: uid('TRF', at, rr), usd, qtyText: fmtQty(usd) + ' USDT', note: 'Rebalancing antar wallet internal' };
      };
      const makeCrypto = (at, y) => {
        const syms = ['USDT', 'BTC', 'ETH', 'SOL', 'XRP'];
        const sym = syms[Math.floor(rr() * (y >= 2020 ? 5 : 3))];
        const px = pxOf(sym, y);
        let qty = (400 + rr() * 60000 * (esc(y) + 0.03)) / (sym === 'USDT' ? 1 : px);
        qty = Math.max(sym === 'BTC' ? 0.005 : 0.5, qty);
        return { tab: 'dep', at, cat: 'Crypto — ' + sym, sym, method: chainOf(sym), status: 'Completed',
          ref: uid('CR', at, rr), qty: fmtQty(qty), tx: txHash(sym, rr), usd: qty * px,
          note: (3 + Math.floor(rr() * 30)) + ' konfirmasi jaringan' };
      };
      const plan = [[2026, 5], [2025, 6], [2024, 5], [2023, 4], [2022, 4], [2021, 5], [2020, 3], [2019, 3], [2018, 3], [2017, 2]];
      plan.forEach(([y, n]) => {
        for (let i = 0; i < n; i++) {
          const at = inYear(y, rr);
          const pick = rr();
          list.push(pick < 0.56 ? makeFiat(at, y)
            : pick < 0.68 ? makeSettlement(at, y)
            : pick < 0.78 ? makeTransferIn(at, y)
            : makeCrypto(at, y));
        }
      });
      /* jaminan minimum deterministik per jenis */
      const minOf = [['Deposit IDR', 16, makeFiat], ['Bank Settlement', 3, makeSettlement], ['Transfer In', 3, makeTransferIn]];
      minOf.forEach(([cat, need, maker]) => {
        let have = list.filter((e) => e.cat === cat).length;
        while (have < need) {
          const y = 2018 + Math.floor(rr() * 9);
          list.push(maker(inYear(y, rr), y));
          have++;
        }
      });
      while (list.filter((e) => e.sym).length < 6) {
        const y = 2019 + Math.floor(rr() * 8);
        list.push(makeCrypto(inYear(y, rr), y));
      }
      /* satu deposit gagal (reversed) — sesekali saja */
      const atFail = inYear(2020, rr);
      list.push({ tab: 'dep', at: atFail, cat: 'Deposit IDR', method: 'BCA', bank: true, status: 'Failed',
        ref: uid('DP', atFail, rr), amountIdr: 25000000, usd: 25000000 / 15850,
        note: 'Gagal — nama pengirim tidak cocok · dana dikembalikan bank' });
      return list;
    }

    /* ============ WITHDRAWALS ============ */
    function withdrawals() {
      const rr = MD.rng(seed0 ^ 0xD1D0);
      const list = [];
      const makeFiat = (at, y) => {
        let amt = idrAmt(2000000 + rr() * 9800000);
        if (esc(y) >= 0.42 && rr() < 0.2) amt = idrAmt(amt * (6 + rr() * 35));
        return { tab: 'wd', at, cat: 'Withdraw IDR', method: 'BCA •••• ••3974', bank: true, status: 'Completed',
          ref: uid('WD', at, rr), amountIdr: amt, usd: amt / 15850, note: 'Dikirim ke rekening terdaftar · ±3–5 menit' };
      };
      const makeTransferOut = (at, y) => {
        const usd = Math.round((3000 + rr() * 700000) * (esc(y) + 0.05));
        return { tab: 'wd', at, cat: 'Transfer Out', internal: true, method: 'Spot → Funding', status: 'Completed',
          ref: uid('TRF', at, rr), usd, qtyText: fmtQty(usd) + ' USDT', note: 'Alokasi ke funding desk' };
      };
      const makeCrypto = (at, y) => {
        const syms = ['BTC', 'ETH', 'USDT', 'SOL'];
        const sym = syms[Math.floor(rr() * (y >= 2020 ? 4 : 2))];
        const px = pxOf(sym, y);
        const qty = Math.max(sym === 'BTC' ? 0.006 : 0.8, (300 + rr() * 50000 * (esc(y) + 0.03)) / (sym === 'USDT' ? 1 : px));
        return { tab: 'wd', at, cat: 'Crypto — ' + sym, sym, method: chainOf(sym), status: 'Completed',
          ref: uid('WD', at, rr), qty: fmtQty(qty), tx: txHash(sym, rr), usd: qty * px,
          note: 'Whitelisted vault address · signed' };
      };
      const plan = [[2026, 5], [2025, 5], [2024, 4], [2023, 4], [2022, 3], [2021, 4], [2020, 3], [2019, 3], [2018, 2], [2017, 2]];
      plan.forEach(([y, n]) => {
        for (let i = 0; i < n; i++) {
          const at = inYear(y, rr);
          const pick = rr();
          list.push(pick < 0.64 ? makeFiat(at, y) : pick < 0.78 ? makeTransferOut(at, y) : makeCrypto(at, y));
        }
      });
      const minOf = [['Withdraw IDR', 14, makeFiat], ['Transfer Out', 3, makeTransferOut]];
      minOf.forEach(([cat, need, maker]) => {
        let have = list.filter((e) => e.cat === cat).length;
        while (have < need) {
          const y = 2018 + Math.floor(rr() * 9);
          list.push(maker(inYear(y, rr), y));
          have++;
        }
      });
      while (list.filter((e) => e.sym).length < 5) {
        const y = 2019 + Math.floor(rr() * 8);
        list.push(makeCrypto(inYear(y, rr), y));
      }
      /* satu withdraw gagal lampau — bank timeout */
      const atFail = inYear(2023, rr);
      list.push({ tab: 'wd', at: atFail, cat: 'Withdraw IDR', method: 'BCA •••• ••3974', bank: true, status: 'Failed',
        ref: uid('WD', atFail, rr), amountIdr: 48000000, usd: 48000000 / 15850,
        note: 'Gagal — timeout jaringan bank · nominal kembali ke saldo' });
      return list;
    }

    /* ============ TRADES ============ */
    function trades() {
      const rr = MD.rng(seed0 ^ 0x7AAD);
      const list = [];
      const plan = [[2026, 6], [2025, 8], [2024, 7], [2023, 6], [2022, 6], [2021, 8], [2020, 5], [2019, 5], [2018, 5], [2017, 3]];
      plan.forEach(([y, n]) => {
        for (let i = 0; i < n; i++) {
          const at = inYear(y, rr);
          const pool = ['BTC', 'ETH', 'XRP']
            .concat(y >= 2018 ? ['BNB', 'ADA', 'DOGE'] : [])
            .concat(y >= 2020 ? ['SOL'] : [])
            .concat(y >= 2021 ? ['BTC', 'ETH'] : []);
          const sym = pool[Math.floor(rr() * pool.length)];
          const px = pxOf(sym, y) * (1 + (rr() - 0.5) * 0.03);
          const side = rr() > 0.5 ? 'Buy' : 'Sell';
          const kindPick = rr();
          let usd = (800 + rr() * 42000) * Math.sqrt(esc(y));
          if (rr() < 0.09) usd *= 20 + rr() * 25; /* blok besar institusional */
          const qty = usd / px;

          if (kindPick < 0.58) { /* market / spot order */
            list.push({ tab: 'tr', at, cat: rr() < 0.5 ? 'Market ' + side : 'Spot Order', pair: sym + '/USDT', side,
              status: 'Filled', ref: uid('TRD', at, rr), price: F.price(px), qty: fmtQty(qty), usd,
              fee: usd * (0.0002 + rr() * 0.0006), note: 'Eksekusi ' + (side === 'Buy' ? 'beli' : 'jual') + ' · matching engine' });
          } else if (kindPick < 0.8) { /* limit order */
            const cancelled = rr() < 0.08;
            list.push({ tab: 'tr', at, cat: 'Limit ' + side, pair: sym + '/USDT', side,
              status: cancelled ? 'Cancelled' : 'Filled', ref: uid('ORD', at, rr), price: F.price(px), qty: fmtQty(qty), usd,
              fee: cancelled ? 0 : usd * 0.0003,
              note: cancelled ? 'Dibatalkan pengguna sebelum tereksekusi' : 'Limit tereksekusi penuh · GTC' });
          } else { /* convert */
            const paths = [['USDT', 'BTC'], ['BTC', 'USDT'], ['ETH', 'SOL']];
            const cv = paths[Math.floor(rr() * (y >= 2020 ? 3 : 2))];
            const fromPx = cv[0] === 'USDT' ? 1 : pxOf(cv[0], y);
            const toPx = cv[1] === 'USDT' ? 1 : pxOf(cv[1], y);
            const qtyFrom = usd / fromPx;
            const qtyTo = qtyFrom * fromPx / toPx;
            list.push({ tab: 'tr', at, cat: 'Convert', pair: cv[0] + ' → ' + cv[1], side: 'Buy', convert: true,
              status: 'Filled', ref: uid('CV', at, rr), price: F.price(toPx), qty: fmtQty(qtyTo), usd,
              fee: 0, qtyFrom: fmtQty(qtyFrom) + ' ' + cv[0], qtyTo: fmtQty(qtyTo) + ' ' + cv[1],
              note: 'Konversi instan · rate terkunci 8 detik · bebas fee' });
          }
        }
      });
      /* satu partial filled + satu failed lampau */
      const atP = inYear(2025, rr);
      const pxP = pxOf('BTC', 2025);
      const usdP = 96000 + rr() * 300000;
      list.push({ tab: 'tr', at: atP, cat: 'Market Buy', pair: 'BTC/USDT', side: 'Buy',
        status: 'Partial Filled', ref: uid('TRD', atP, rr), price: F.price(pxP),
        qty: fmtQty((usdP / pxP) * 0.7) + ' / ' + fmtQty(usdP / pxP), usd: usdP, fee: usdP * 0.0004,
        note: '70% tereksekusi · sisa order terbuka di book' });
      const atF = inYear(2021, rr);
      list.push({ tab: 'tr', at: atF, cat: 'Market Sell', pair: 'DOGE/USDT', side: 'Sell',
        status: 'Failed', ref: uid('TRD', atF, rr), price: F.price(pxOf('DOGE', 2021)),
        qty: fmtQty(124500), usd: 124500 * pxOf('DOGE', 2021), fee: 0,
        note: 'Gagal — volatilitas ekstrem · order ditolak risk engine' });
      return list;
    }

    /* ============ REWARDS ============ */
    function rewards() {
      const rr = MD.rng(seed0 ^ 0x9E04);
      const list = [];
      const kinds = [
        ['VIP Cashback', 'crown'], ['Trading Cashback', 'gift'], ['Staking Reward', 'sprout'],
        ['Airdrop Reward', 'spark'], ['Institutional Bonus', 'building']
      ];
      const notes = {
        'VIP Cashback': 'Cashback volume bulanan · tier VIP Diamond',
        'Trading Cashback': 'Rebate maker/taker mingguan',
        'Staking Reward': 'Flexible Earn · distribusi hasil staking',
        'Airdrop Reward': 'Alokasi airdrop program loyalitas',
        'Institutional Bonus': 'Bonus settlement desk institusional'
      };
      const plan = [[2026, 3], [2025, 4], [2024, 3], [2023, 3], [2022, 2], [2021, 4], [2020, 2], [2019, 2], [2018, 1]];
      plan.forEach(([y, n]) => {
        for (let i = 0; i < n; i++) {
          const at = inYear(y, rr);
          let k = kinds[Math.floor(rr() * kinds.length)];
          if (k[0] === 'Institutional Bonus' && y < 2021) k = kinds[Math.floor(rr() * 4)];
          const syms = ['USDT', 'USDT', 'BTC', 'ETH', 'SOL'];
          const sym = y < 2020 ? ['USDT', 'BTC', 'ETH'][Math.floor(rr() * 3)] : syms[Math.floor(rr() * syms.length)];
          const usd = (25 + rr() * 26000) * Math.sqrt(esc(y)) + (k[0] === 'VIP Cashback' ? 400 : 0);
          const q = sym === 'USDT' ? usd : usd / pxOf(sym, y);
          list.push({ tab: 'rw', at, cat: k[0], icon: k[1], status: 'Completed',
            ref: uid('RW', at, rr), amount: '+' + (sym === 'USDT' ? q.toFixed(2) : fmtQty(q)) + ' ' + sym,
            usd, note: notes[k[0]] });
        }
      });
      /* jamin variasi jenis reward */
      const needCats = { 'VIP Cashback': 2, 'Staking Reward': 2, 'Airdrop Reward': 1 };
      Object.keys(needCats).forEach((cat) => {
        while (list.filter((e) => e.cat === cat).length < needCats[cat]) {
          const y = 2021 + Math.floor(rr() * 6);
          const at = inYear(y, rr);
          const usd = (200 + rr() * 18000) * Math.sqrt(esc(y));
          const k = kinds.find((x) => x[0] === cat);
          list.push({ tab: 'rw', at, cat, icon: k[1], status: 'Completed',
            ref: uid('RW', at, rr), amount: '+' + usd.toFixed(2) + ' USDT', usd, note: notes[cat] });
        }
      });
      return list;
    }

    /* ============ REFERRALS ============ */
    function referrals() {
      const rr = MD.rng(seed0 ^ 0x9EF1);
      const list = [];
      const names = MD.namesID.concat(MD.namesAsia, MD.namesWorld);
      const plan = [[2026, 2], [2025, 2], [2024, 2], [2023, 2], [2022, 1], [2021, 2], [2020, 1], [2019, 1]];
      plan.forEach(([y, n]) => {
        for (let i = 0; i < n; i++) {
          const at = inYear(y, rr);
          const name = names[Math.floor(rr() * names.length)];
          const vol = (5000 + rr() * 1900000) * (esc(y) + 0.08);
          list.push({ tab: 'rf', at, cat: 'Referral Reward', name, status: rr() < 0.92 ? 'Completed' : 'Pending',
            country: MD.country(), tier: rr() > 0.6 ? 'Tier 2' : 'Tier 1',
            vol, commission: vol * (0.0008 + rr() * 0.0018),
            ref: uid('RF', at, rr), note: 'Komisi program referal institusional' });
        }
      });
      return list;
    }

    /* ============ SECURITY / ACCOUNT (untuk activity feed) ============ */
    function security() {
      const rr = MD.rng(seed0 ^ 0x5EC6);
      const rows = [
        [2017, 'KYC Approved', 'idcard', 'Verifikasi identitas disetujui · KYC Level 1'],
        [2018, 'Device Verification', 'monitor', 'MacBook Pro — Chrome · Jakarta, Indonesia'],
        [2018, 'Security Verification', 'fingerprint', '2FA authenticator diaktifkan'],
        [2019, 'Device Verification', 'phone', 'iPhone XS — AUREX App · Jakarta'],
        [2020, 'Wallet Verification', 'vault', 'Whitelist alamat cold wallet dikonfirmasi'],
        [2021, 'KYC Approved', 'building', 'Institutional Verification disetujui · KYC Level 3'],
        [2022, 'Device Verification', 'monitor', 'Windows 11 Workstation — Edge · Bandung'],
        [2023, 'Security Verification', 'shield', 'Review keamanan tahunan · lulus'],
        [2024, 'Device Verification', 'phone', 'iPhone 15 Pro Max — AUREX App · Jakarta'],
        [2024, 'Wallet Verification', 'vault', 'Rotasi multi-sig vault · 7-of-10'],
        [2025, 'Device Verification', 'monitor', 'MacBook Pro 16" — Chrome · Jakarta'],
        [2025, 'Security Verification', 'fingerprint', 'Pembaruan kredensial 2FA · lulus']
      ];
      return rows.map((r) => {
        const at = inYear(r[0], rr);
        return { tab: 'sec', at, cat: r[1], icon: r[2], status: 'Completed',
          ref: uid('SEC', at, rr), note: r[3] };
      });
    }

    const all = anchors().concat(deposits(), withdrawals(), trades(), rewards(), referrals(), security());
    all.sort((a, b) => b.at - a.at);
    all.forEach((e, i) => { e.idx = i; e.owner = OWNER; e.bankMask = BANK_MASK; });
    return all;
  }

  global.HistGen = { build };
})(window);
