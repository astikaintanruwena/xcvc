/* ============================================================
   AUREX — Account datasets
   Institutional portfolio for the administrator plus a second
   verified account. Deterministic (seeded) generation keeps
   every page refresh consistent.
   ============================================================ */
(function (global) {
  'use strict';

  const MD = () => global.MarketData;

  /* ---------------- holdings by account ---------------- */
  const HOLDINGS = {
    astikaratukl: [
      ['BTC', 84.32], ['ETH', 1238.50], ['USDT', 6842110], ['USDC', 1250000],
      ['SOL', 9240], ['BNB', 4120], ['XRP', 320000], ['ADA', 248000],
      ['TON', 84200], ['LINK', 42100], ['DOT', 68400], ['NEAR', 88200],
      ['SUI', 210000], ['FET', 318000], ['TAO', 642], ['RNDR', 96500],
      ['PEPE', 48100000000], ['DOGE', 1840000]
    ],
    enoarfnda007: [
      ['BTC', 2.4186], ['ETH', 18.62], ['USDT', 68420.55], ['SOL', 246.8],
      ['BNB', 64.2], ['XRP', 12800], ['LINK', 1840], ['SUI', 9200],
      ['FET', 14200], ['PEPE', 880000000], ['DOGE', 96000], ['TON', 4200]
    ]
  };

  const FIAT = {
    astikaratukl: { USD: 4862480.25, IDR: 148524880000 },
    enoarfnda007: { USD: 186420.80, IDR: 4287660000 }
  };

  const WALLET_SPLIT = [
    { key: 'spot', label: 'Spot Wallet', icon: 'wallet', pct: 0.26, tone: '' },
    { key: 'funding', label: 'Funding Wallet', icon: 'bank', pct: 0.04, tone: 'blue' },
    { key: 'margin', label: 'Margin Wallet', icon: 'exchange', pct: 0.08, tone: 'violet' },
    { key: 'futures', label: 'Futures Wallet', icon: 'pulse', pct: 0.12, tone: '' },
    { key: 'earn', label: 'Earn Wallet', icon: 'sprout', pct: 0.16, tone: 'gold' },
    { key: 'cold', label: 'Cold Wallet', icon: 'lock', pct: 0.34, tone: 'blue' }
  ];

  function price(sym) {
    const c = MD().coinBySym(sym);
    return c ? c.price : 1;
  }

  function holdings(username) {
    return (HOLDINGS[username] || HOLDINGS.enoarfnda007).map(([sym, qty]) => {
      const px = price(sym);
      return {
        sym, qty, price: px,
        usd: qty * px,
        chg: MD().coinBySym(sym) ? MD().coinBySym(sym).chg : 0
      };
    }).sort((a, b) => b.usd - a.usd);
  }

  function totals(username) {
    const list = holdings(username);
    const cryptoUsd = list.reduce((s, h) => s + h.usd, 0);
    const fiat = FIAT[username] || FIAT.enoarfnda007;
    return {
      list,
      cryptoUsd,
      fiat,
      grand: cryptoUsd + fiat.USD + fiat.IDR / 15850
    };
  }

  function wallets(username) {
    const t = totals(username);
    return WALLET_SPLIT.map((w) => ({
      key: w.key, label: w.label, icon: w.icon, tone: w.tone, pct: w.pct,
      usd: t.grand * w.pct,
      idr: t.grand * w.pct * 15850
    }));
  }

  /* ---------------- seeded history generators ---------------- */
  function seedFor(username, salt) {
    let h = salt || 0;
    for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) >>> 0;
    return h;
  }

  const adminScale = (u) => (u === 'astikaratukl' ? 1 : 0.045);

  function genDeposits(username, n) {
    const rnd = MD().rng(seedFor(username, 101));
    const out = [];
    const scale = adminScale(username);
    const now = Date.now();
    for (let i = 0; i < n; i++) {
      const fiat = rnd() > 0.38;
      const at = now - Math.floor(rnd() * 150 * 86400000);
      if (fiat) {
        const bank = MD().banks[Math.floor(rnd() * MD().banks.length)];
        const amt = Math.round((25e6 + rnd() * (scale * 22e9 + 240e6)) / 100000) * 100000;
        out.push({
          at, type: 'Fiat — IDR', method: bank.name,
          amount: global.Format.idr(amt), usd: amt / 15850,
          ref: 'DP' + Math.floor(1e9 + rnd() * 9e9),
          status: rnd() > 0.08 ? 'Completed' : 'Processing', kind: 'deposit'
        });
      } else {
        const sym = ['USDT', 'BTC', 'ETH', 'SOL', 'USDC'][Math.floor(rnd() * 5)];
        const qty = roundQty(rnd, sym, scale);
        out.push({
          at, type: 'Crypto — ' + sym, method: MD().chains[Math.floor(rnd() * MD().chains.length)],
          amount: qty + ' ' + sym, usd: parseFloat(qty) * price(sym),
          ref: global.Format.maskMiddle(global.Format.txid('ETH'), 10, 8),
          status: rnd() > 0.06 ? 'Credited' : 'Confirming', kind: 'deposit'
        });
      }
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function roundQty(rnd, sym, scale) {
    const ranges = { BTC: [0.05, 9.2], ETH: [0.8, 120], SOL: [12, 2600], USDT: [4000, 4800000], USDC: [4000, 1800000] };
    const r = ranges[sym] || [1, 100];
    const v = (r[0] + rnd() * r[1] * (scale * 18 + 0.6));
    return v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(v < 1 ? 5 : 2);
  }

  function genWithdrawals(username, n) {
    const rnd = MD().rng(seedFor(username, 202));
    const scale = adminScale(username);
    const now = Date.now();
    const out = [];
    for (let i = 0; i < n; i++) {
      const fiat = rnd() > 0.42;
      const at = now - Math.floor(rnd() * 130 * 86400000);
      if (fiat) {
        const bank = MD().banks[Math.floor(rnd() * MD().banks.length)];
        const amt = Math.round((20e6 + rnd() * (scale * 14e9 + 180e6)) / 100000) * 100000;
        out.push({
          at, type: 'Fiat — IDR', method: bank.name,
          amount: global.Format.idr(amt), usd: amt / 15850,
          ref: 'WD' + Math.floor(1e9 + rnd() * 9e9),
          status: rnd() > 0.1 ? 'Completed' : rnd() > 0.4 ? 'Processing' : 'Reviewing', kind: 'withdraw'
        });
      } else {
        const sym = ['USDT', 'BTC', 'ETH'][Math.floor(rnd() * 3)];
        const qty = roundQty(rnd, sym, scale);
        out.push({
          at, type: 'Crypto — ' + sym, method: MD().chains[Math.floor(rnd() * MD().chains.length)],
          amount: qty + ' ' + sym, usd: parseFloat(qty) * price(sym),
          ref: global.Format.maskMiddle(global.Format.txid('ETH'), 10, 8),
          status: rnd() > 0.1 ? 'Completed' : 'Processing', kind: 'withdraw'
        });
      }
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function genTrades(username, n) {
    const rnd = MD().rng(seedFor(username, 303));
    const scale = adminScale(username);
    const coins = MD().coins.filter((c) => !['USDT', 'USDC'].includes(c.sym));
    const now = Date.now();
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = coins[Math.floor(rnd() * coins.length)];
      const side = rnd() > 0.5 ? 'Buy' : 'Sell';
      const px = c.price * (1 + (rnd() - 0.5) * 0.07);
      const usd = (2000 + rnd() * 90000 * (scale * 60 + 1));
      const qty = usd / px;
      const at = now - Math.floor(rnd() * 90 * 86400000);
      out.push({
        at, pair: c.sym + '/USDT', side,
        price: global.Format.price(px),
        qty: qty < 0.01 ? qty.toFixed(5) : qty < 10 ? qty.toFixed(3) : qty.toFixed(2),
        usd, fee: usd * (0.0002 + rnd() * 0.0006),
        status: rnd() > 0.04 ? 'Filled' : 'Cancelled', kind: 'trade'
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function genOpenOrders(username) {
    const rnd = MD().rng(seedFor(username, 404));
    const pairs = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'XRP/USDT', 'TON/USDT', 'LINK/USDT', 'SUI/USDT', 'OP/USDT'];
    const out = [];
    pairs.forEach((pair, i) => {
      if (rnd() > 0.72) return;
      const sym = pair.split('/')[0];
      const cur = price(sym);
      const side = rnd() > 0.5 ? 'Buy' : 'Sell';
      const px = side === 'Buy' ? cur * (1 - (0.004 + rnd() * 0.05)) : cur * (1 + (0.004 + rnd() * 0.05));
      out.push({
        id: 'ORD' + Math.floor(1e8 + rnd() * 9e8),
        pair, side, type: rnd() > 0.22 ? 'Limit' : 'Stop-Limit',
        price: global.Format.price(px),
        qty: ((600 + rnd() * 48000 * (adminScale(username) * 40 + 1)) / px).toFixed(px > 100 ? 3 : 1),
        filled: Math.floor(rnd() * 38),
        at: Date.now() - Math.floor(rnd() * 86400000 * 4),
        kind: 'open-order'
      });
    });
    return out;
  }

  function genRewards(username, n) {
    const rnd = MD().rng(seedFor(username, 505));
    const scale = adminScale(username);
    const kinds = [
      ['Trading Fee Cashback', 'gift'], ['Staking Reward', 'sprout'], ['Liquidity Farming', 'pool'],
      ['Launchpad Allocation Bonus', 'rocket'], ['Referral Commission', 'share'], ['VIP Milestone Reward', 'crown'],
      ['Airdrop Season Allocation', 'spark'], ['Savings Interest', 'vault']
    ];
    const now = Date.now();
    const out = [];
    for (let i = 0; i < n; i++) {
      const k = kinds[Math.floor(rnd() * kinds.length)];
      const sym = ['USDT', 'BTC', 'ETH', 'SOL'][Math.floor(rnd() * 4)];
      const usd = 20 + rnd() * 42000 * (scale * 40 + 1);
      out.push({
        at: now - Math.floor(rnd() * 120 * 86400000),
        kind: 'reward', label: k[0], icon: k[1],
        amount: (usd / price(sym)).toFixed(sym === 'USDT' ? 2 : sym === 'BTC' ? 6 : 4) + ' ' + sym,
        usd
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function genReferrals(username, n) {
    const rnd = MD().rng(seedFor(username, 606));
    const scale = adminScale(username);
    const out = [];
    const now = Date.now();
    const all = MD().namesID.concat(MD().namesAsia, MD().namesWorld);
    for (let i = 0; i < n; i++) {
      const name = all[Math.floor(rnd() * all.length)];
      const vol = (5000 + rnd() * 1900000 * (scale * 40 + 1));
      out.push({
        at: now - Math.floor(rnd() * 400 * 86400000),
        name,
        country: MD().country(),
        tier: rnd() > 0.6 ? 'Tier 2' : 'Tier 1',
        vol, commission: vol * (0.0008 + rnd() * 0.0018),
        status: rnd() > 0.08 ? 'Completed' : 'Pending', kind: 'referral'
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function genLoginActivity(username, n) {
    const rnd = MD().rng(seedFor(username, 707));
    const devices = [
      ['MacBook Pro 16" — Chrome', 'Jakarta, Indonesia', 'monitor'],
      ['iPhone 15 Pro Max — AUREX App', 'Jakarta, Indonesia', 'phone'],
      ['Windows 11 Workstation — Edge', 'Bandung, Indonesia', 'monitor'],
      ['iPad Pro — Safari', 'Singapore', 'monitor'],
      ['MacBook Air — Chrome', 'Kuala Lumpur, Malaysia', 'monitor'],
      ['Desktop Terminal — Firefox', 'Jakarta, Indonesia', 'monitor']
    ];
    const now = Date.now();
    const out = [];
    for (let i = 0; i < n; i++) {
      const d = devices[Math.floor(rnd() * devices.length)];
      out.push({
        at: now - Math.floor(rnd() * 45 * 86400000),
        device: d[0], location: d[1], icon: d[2],
        ip: '103.' + Math.floor(rnd() * 240) + '.' + Math.floor(rnd() * 200) + '.•••',
        status: rnd() > 0.06 ? 'Success' : '2FA Challenge', kind: 'login'
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function dailyPnl(username, days) {
    const rnd = MD().rng(seedFor(username, 808));
    const scale = adminScale(username);
    const out = [];
    let v = 0;
    for (let i = 0; i < (days || 30); i++) {
      v += (rnd() - 0.44) * 9.5;
      out.push(Math.max(-60, Math.min(90, v * (0.8 + scale * 3.5))) * 1000);
    }
    return out;
  }

  global.DashData = {
    holdings, totals, wallets,
    deposits: genDeposits, withdrawals: genWithdrawals,
    trades: genTrades, openOrders: genOpenOrders,
    rewards: genRewards, referrals: genReferrals,
    logins: genLoginActivity, dailyPnl,
    adminScale
  };
})(window);
