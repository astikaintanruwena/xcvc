/* ============================================================
   AUREX — Realtime engine
   Live price ticks + simulated global activity stream
   (trades, deposits, withdrawals, listings, VIP, rewards,
   whale alerts, news, leaderboard) with regional name mix.
   ============================================================ */
(function (global) {
  'use strict';

  const MD = () => global.MarketData;

  /* ------------------------- price engine ------------------------- */
  const priceListeners = [];
  let priceTimer = null;

  function tickPrices() {
    const coins = MD().coins;
    const picks = 6 + Math.floor(Math.random() * 6);
    for (let i = 0; i < picks; i++) {
      const c = coins[Math.floor(Math.random() * coins.length)];
      if (c.sym === 'USDT' || c.sym === 'USDC') continue;
      const move = (Math.random() - 0.485) * 0.0042;
      const old = c.price;
      c.price = c.price * (1 + move);
      c.chg = c.chg + move * 100 * 0.55;
      if (c.price > c.high) c.high = c.price;
      if (c.price < c.low) c.low = c.price;
      paintLive(c, c.price > old ? 'up' : 'down');
    }
    priceListeners.forEach((fn) => { try { fn(coins); } catch (e) {} });
  }

  /* repaint any live-bound DOM nodes */
  function paintLive(c, dir) {
    document.querySelectorAll('[data-live-price="' + c.sym + '"]').forEach((n) => {
      n.textContent = global.Format.price(c.price);
      n.classList.remove('tick-up', 'tick-down');
      void n.offsetWidth;
      n.classList.add(dir === 'up' ? 'tick-up' : 'tick-down');
    });
    document.querySelectorAll('[data-live-chg="' + c.sym + '"]').forEach((n) => {
      n.textContent = (c.chg >= 0 ? '+' : '') + c.chg.toFixed(2) + '%';
      n.classList.toggle('up', c.chg >= 0);
      n.classList.toggle('down', c.chg < 0);
    });
  }

  const Engine = {
    subscribe(fn) { priceListeners.push(fn); return () => { const i = priceListeners.indexOf(fn); if (i > -1) priceListeners.splice(i, 1); }; },
    start() { if (!priceTimer) priceTimer = setInterval(tickPrices, 1400); },
    stop() { clearInterval(priceTimer); priceTimer = null; },
    tickPrices
  };

  /* --------------------- notification center store --------------------- */
  const Feed = {
    items: [],
    unread: 0,
    listeners: [],
    push(item) {
      const entry = Object.assign({ id: Date.now() + Math.random(), at: Date.now(), unread: true }, item);
      Feed.items.unshift(entry);
      if (Feed.items.length > 90) Feed.items.pop();
      Feed.unread++;
      Feed.listeners.forEach((fn) => { try { fn(entry); } catch (e) {} });
      document.dispatchEvent(new CustomEvent('aurex:feed', { detail: entry }));
    },
    markAllRead() {
      Feed.unread = 0;
      Feed.items.forEach((i) => (i.unread = false));
      document.dispatchEvent(new CustomEvent('aurex:feedread'));
    },
    on(fn) { Feed.listeners.push(fn); }
  };

  /* ----------------------- activity generator ----------------------- */
  function rndPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function rndCoin() {
    const c = MD().coins[Math.floor(Math.random() * MD().coins.length)];
    return c || MD().coins[0];
  }
  function amountUsd(min, max) { return min + Math.random() * (max - min); }

  const GENERATORS = [
    function trade() {
      const c = rndCoin();
      const qty = (amountUsd(1200, 48000) / c.price);
      return {
        kind: 'trade', icon: 'exchange', title: 'Spot Trade Executed',
        message: rndPick(MD().allNames()) + ' ' + (Math.random() > 0.5 ? 'membeli' : 'menjual') + ' ' +
          (qty < 0.01 ? qty.toFixed(5) : qty.toFixed(3)) + ' ' + c.sym + ' @ ' + global.Format.price(c.price)
      };
    },
    function futures() {
      const c = rndCoin();
      const notional = amountUsd(25000, 850000);
      return {
        kind: 'trade', icon: 'pulse', title: 'Futures Position ' + (Math.random() > 0.5 ? 'Opened' : 'Closed'),
        message: rndPick(MD().allNames()) + ' · ' + c.sym + 'USDT Perp · ' + global.Format.compact(notional, true) + ' · ' + (Math.random() > 0.5 ? 'Long' : 'Short') + ' ' + rndPick(['5x','10x','20x','25x','50x'])
      };
    },
    function deposit() {
      const bank = rndPick(MD().banks);
      const amt = amountUsd(25_000_000, 4_800_000_000);
      return {
        kind: 'deposit', icon: 'deposit', title: 'IDR Deposit Diterima',
        message: rndPick(MD().allNames()) + ' deposit ' + global.Format.idr(Math.round(amt)) + ' via ' + bank.name + ' · ' + rndPick(MD().allNames()).split(' ')[0] + '***'
      };
    },
    function depositCrypto() {
      const c = rndPick(['USDT', 'BTC', 'ETH', 'SOL']);
      const cc = MD().coinBySym(c);
      const qty = amountUsd(0.4, 900) / (cc ? cc.price / 1000 : 1);
      return {
        kind: 'deposit', icon: 'bolt', title: 'Crypto Deposit Confirmed',
        message: rndPick(MD().allNames()) + ' menerima ' + (c === 'USDT' ? qty.toFixed(0) : qty.toFixed(4)) + ' ' + c + ' · jaringan ' + rndPick(MD().chains)
      };
    },
    function withdraw() {
      const bank = rndPick(MD().banks);
      const amt = amountUsd(15_000_000, 2_900_000_000);
      return {
        kind: 'withdraw', icon: 'withdraw', title: 'Penarikan Berhasil',
        message: rndPick(MD().allNames()) + ' withdraw ' + global.Format.idr(Math.round(amt)) + ' ke ' + bank.name + ' · ±' + (1 + Math.floor(Math.random() * 7)) + ' menit'
      };
    },
    function listing() {
      const c = rndCoin();
      return {
        kind: 'listing', icon: 'spark', title: 'New Pair Listed',
        message: c.sym + '/USDT kini tersedia di Spot & Futures · Liquidity program aktif 30 hari'
      };
    },
    function vip() {
      return {
        kind: 'vip', icon: 'crown', title: 'VIP Tier Upgrade',
        message: rndPick(MD().allNames()) + ' naik ke ' + rndPick(['VIP Gold', 'VIP Platinum', 'VIP Diamond', 'VIP Black']) + ' · ' + MD().country()
      };
    },
    function reward() {
      return {
        kind: 'reward', icon: 'gift', title: 'Reward Diklaim',
        message: rndPick(MD().allNames()) + ' klaim ' + rndPick(['staking reward', 'trading cashback', 'mystery box', 'airdrop season 4']) + ' senilai ' + global.Format.usd(amountUsd(40, 6200), 0)
      };
    },
    function whale() {
      const c = rndCoin();
      const qty = amountUsd(8, 4000);
      return {
        kind: 'whale', icon: 'bolt', title: 'Large Transaction Detected',
        message: (c.sym === 'BTC' ? qty.toFixed(2) : (qty * 40).toFixed(0)) + ' ' + c.sym + ' (' + global.Format.compact((c.sym === 'BTC' ? qty : qty * 40) * c.price, true) + ') ' +
          rndPick(['dipindah ke cold wallet', 'dari OTC desk', 'masuk ke exchange', 'keluar dari exchange'])
      };
    },
    function news() {
      return { kind: 'news', icon: 'globe', title: 'Market Insight', message: rndPick(MD().news) };
    },
    function leaderboard() {
      return {
        kind: 'leaderboard', icon: 'trophy', title: 'Leaderboard Update',
        message: rndPick(MD().allNames()) + ' masuk ' + rndPick(['Top 10', 'Top 25', 'Top 3']) + ' weekly PnL · ROI +' + (18 + Math.random() * 240).toFixed(1) + '%'
      };
    }
  ];

  const WEIGHTS = [22, 14, 15, 9, 12, 3, 4, 8, 5, 5, 3];

  function pickGenerator() {
    const total = WEIGHTS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < GENERATORS.length; i++) {
      r -= WEIGHTS[i];
      if (r <= 0) return GENERATORS[i];
    }
    return GENERATORS[0];
  }

  let activityTimer = null;
  let booted = false;

  function emitActivity() {
    const gen = pickGenerator();
    const item = gen();
    Feed.push(item);
    if (global.Toast && booted) {
      global.Toast.live(item.kind, item.title, item.message);
    }
    /* schedule next with organic jitter */
    activityTimer = setTimeout(emitActivity, 3800 + Math.random() * 5200);
  }

  const Realtime = {
    Engine, Feed,
    /** kick everything off once dashboard shell exists */
    boot() {
      Engine.start();
      if (!activityTimer) {
        /* warm-up burst so the feed is alive immediately */
        for (let i = 0; i < 6; i++) Feed.push(pickGenerator()());
        setTimeout(() => { booted = true; }, 2600);
        activityTimer = setTimeout(emitActivity, 5200);
      }
    }
  };

  global.Realtime = Realtime;
})(window);
