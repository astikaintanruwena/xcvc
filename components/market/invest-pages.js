/* ============================================================
   AUREX — Invest & Intelligence pages
   Launchpad / Staking / Earn / Liquidity / NFT / Explorer /
   Leaderboard / Rewards / Analytics
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const D = () => global.Dom;
  const MD = () => global.MarketData;

  /* ------------------------------ Launchpad ------------------------------ */
  function launchpad(root, ctx) {
    const projects = [
      { name: 'Nusantara Chain', sym: 'NUSA', desc: 'Layer-1 berstandar regulasi untuk settlement Rupiah digital & aset real-world Indonesia.', price: '$0.42', raised: 8_420_000, target: 10_000_000, status: 'Live', grad: 'linear-gradient(135deg,#16e0a1,#0aa678 55%,#043)', perk: 'VIP Diamond · 4x allocation' },
      { name: 'AetherAI Protocol', sym: 'AETH', desc: 'Decentralized compute grid untuk inference model AI generatif — backed by compute RWA.', price: '$1.86', raised: 12_400_000, target: 15_000_000, status: 'Live', grad: 'linear-gradient(135deg,#38bdf8,#2f6bff 60%,#06103a)', perk: 'Early institutional access' },
      { name: 'Meridian Real Estate', sym: 'MRD', desc: 'Tokenized premium property portfolio Jakarta & Bali dengan yield sewa 9.2% APY.', price: '$0.95', raised: 5_910_000, target: 6_000_000, status: 'Upcoming', grad: 'linear-gradient(135deg,#e3c15c,#b8912f 60%,#241a05)', perk: 'Opens in 3d 14h' },
      { name: 'Khatulistiwa Gaming', sym: 'KHTL', desc: 'Ekosistem game Web3 SEA dengan 2.1M MAU dan interoperable asset layer.', price: '$0.18', raised: 3_200_000, target: 8_000_000, status: 'Voting', grad: 'linear-gradient(135deg,#9f8bff,#5f4dd0 60%,#130b33)', perk: 'Community vote to list' }
    ];
    root.innerHTML =
      W().pageHead({ icon: 'rocket', title: 'AUREX Launchpad', crumb: 'Invest', sub: 'Curated institutional token offerings · 100% projects audited since 2017' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Total Raised 2026', icon: 'rocket', raw: 842e6, value: F().compact(842e6, true), format: 'compact$', delta: '<span class="badge up">+64%</span> vs 2025 · 26 offerings' }) +
        W().statCard({ label: 'Avg Day-1 ROI', icon: 'flame', iconTone: 'gold', raw: 284, value: '+284%', format: 'pct', tone: 'up', delta: 'Trailing 12 months · all launches' }) +
        W().statCard({ label: 'Your Allocation', icon: 'crown', iconTone: 'violet', raw: ctx.user.role === 'admin' ? 250000 : 25000, value: F().usd(ctx.user.role === 'admin' ? 250000 : 25000, 0), format: 'usd', delta: '<span class="badge gold">' + ctx.user.tier + '</span> tier entitlement' }) +
        W().statCard({ label: 'Due Diligence', icon: 'shield', raw: 100, value: '100%', format: 'num', delta: 'Audited by CertiK, Trail of Bits & Quantstamp' }) +
      '</div>' +
      '<div class="grid-2 mt" data-reveal>' +
      projects.map((p) => {
        const pct = Math.round((p.raised / p.target) * 100);
        return W().panel({
          cls: 'lp-card',
          body:
            '<div class="lp-banner" style="background:' + p.grad + '"><b>' + p.name + '</b>' +
            '<span class="badge ' + (p.status === 'Live' ? 'up' : p.status === 'Upcoming' ? 'gold' : 'violet') + '" style="position:absolute;top:12px;right:12px;z-index:2">' + p.status + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="badge neutral" style="font-size:11px">$' + p.sym + '</span><b style="color:var(--gold)">' + p.price + '</b></div>' +
            '<p style="color:var(--text-2);font-size:12.5px;margin:10px 0 14px;min-height:56px">' + p.desc + '</p>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-3);margin-bottom:6px"><span>Raised $' + F().compact(p.raised).replace('$', '') + ' / $' + F().compact(p.target).replace('$', '') + 'M target'.replace('M target', ' target') + '</span><b class="up">' + pct + '%</b></div>' +
            '<div class="progress ' + (p.status === 'Upcoming' ? 'gold' : '') + '"><i style="width:' + pct + '%"></i></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px">' +
            '<span class="badge neutral">' + D().icon('spark', 11) + ' ' + p.perk + '</span>' +
            (p.status === 'Live'
              ? '<button class="btn btn-primary btn-sm ripple" data-sub="' + p.name + '">Subscribe</button>'
              : '<button class="btn btn-ghost btn-sm ripple" data-remind="' + p.name + '">' + D().icon('bell', 13) + ' Notify Me</button>') +
            '</div>'
        });
      }).join('') + '</div>';

    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-sub]');
      const r = e.target.closest('[data-remind]');
      if (s) {
        const btn = s;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Committing…';
        setTimeout(() => {
          btn.disabled = false; btn.textContent = 'Subscribe';
          global.Toast.live('trade', 'Subscription Confirmed', 'Alokasi ' + s.dataset.sub + ' berhasil dikomit melalui Launchpad. Token didistribusikan pada TGE.');
        }, 1100);
      }
      if (r) global.Toast.info('Pengingat diaktifkan untuk ' + r.dataset.remind + '.', 'Launchpad');
    });
    global.AurexPages.bindCommon(root);
  }

  /* ------------------------------ Staking ------------------------------ */
  function staking(root, ctx) {
    const products = [
      { sym: 'ETH', apy: 5.8, lock: 'Flexible', tvl: '$1.42B', iconTone: '' },
      { sym: 'SOL', apy: 7.4, lock: 'Flexible', tvl: '$912M', iconTone: 'violet' },
      { sym: 'USDT', apy: 11.2, lock: '30 days', tvl: '$2.84B', iconTone: '' },
      { sym: 'USDC', apy: 10.6, lock: '30 days', tvl: '$1.64B', iconTone: 'blue' },
      { sym: 'TON', apy: 8.9, lock: 'Flexible', tvl: '$311M', iconTone: 'blue' },
      { sym: 'ATOM', apy: 14.8, lock: '21 days', tvl: '$184M', iconTone: 'violet' },
      { sym: 'DOT', apy: 16.4, lock: '28 days', tvl: '$226M', iconTone: '' },
      { sym: 'NEAR', apy: 12.1, lock: 'Flexible', tvl: '$148M', iconTone: 'gold' }
    ];
    const staked = ctx.user.role === 'admin' ? 4_862_000 : 412_800;
    root.innerHTML =
      W().pageHead({ icon: 'sprout', title: 'Staking', crumb: 'Invest', sub: 'Validator-grade on-chain staking · slashing covered by AUREX Insurance' }) +
      '<div class="grid-2" data-reveal>' +
      W().panel({
        title: 'Your Staked Position', icon: 'sprout', glow: true,
        body:
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">' +
          '<div><div class="stat-label">Total Staked</div><div class="wh-total grad-num" style="font-size:32px" data-count="' + staked + '" data-format="usd">' + F().usd(staked, 0) + '</div>' +
          '<div style="color:var(--up);font-weight:700;font-size:13px;margin-top:6px">+' + F().usd(staked * 0.084 / 365 * (ctx.user.role === 'admin' ? 30 : 12), 0) + ' accrued this period</div></div>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<span class="badge up" style="font-size:12px;padding:8px 14px">Avg APY ' + (ctx.user.role === 'admin' ? '8.4%' : '9.1%') + '</span>' +
          '<span class="badge gold" style="font-size:12px;padding:8px 14px">' + ctx.user.tier + ' boost +1.5%</span></div>' +
          '</div>'
      }) +
      W().panel({
        title: 'Daily Reward Stream', icon: 'gift',
        body:
          '<div class="chart-frame"><canvas id="stk-stream" style="height:120px"></canvas></div>' +
          '<div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px;color:var(--text-3)"><span>30-day payout average</span><b style="color:var(--up)">' + F().usd(staked * 0.0011, 0) + ' / day</b></div>'
      }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'Products', icon: 'list', sub: products.length + ' assets accepting delegations',
        body: W().table(
          [{ label: 'Asset' }, { label: 'APY', cls: 'num' }, { label: 'Lock Period', cls: 'center' }, { label: 'Total Staked', cls: 'num' }, { label: 'Your Stake', cls: 'num' }, { label: '', cls: 'num' }],
          products.map((p) => ({
            cells: [
              W().coinCell(p.sym),
              '<b class="up" style="font-size:14px">' + p.apy.toFixed(1) + '%</b>',
              '<span class="badge neutral">' + p.lock + '</span>',
              '<span class="mono">' + p.tvl + '</span>',
              '<span class="mono" style="color:var(--text-2)">' + F().usd(staked / products.length, 0) + '</span>',
              '<button class="btn btn-ghost btn-xs ripple" data-stake="' + p.sym + '">Stake</button>'
            ]
          }))
        )
      }) + '</div>';

    const cv = root.querySelector('#stk-stream');
    if (cv) {
      const rnd = MD().rng(1234);
      const data = []; let v = 100;
      for (let i = 0; i < 30; i++) { v += rnd() * 14; data.push(v); }
      global.Charts.LineChart(cv, data, { color: '#16e0a1', axis: false });
    }
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-stake]');
      if (s) global.Toast.live('reward', 'Delegation Started', 'Stake ' + s.dataset.stake + ' aktif. Reward didistribusikan setiap 24 jam secara otomatis.');
    });
  }

  /* ------------------------------ Earn ------------------------------ */
  function earn(root, ctx) {
    const savings = [
      { sym: 'USDT', type: 'Flexible Savings', apy: 8.4 },
      { sym: 'USDC', type: 'Flexible Savings', apy: 7.9 },
      { sym: 'BTC', type: 'BTC Vault', apy: 4.2 },
      { sym: 'ETH', type: 'ETH Vault', apy: 4.8 },
      { sym: 'USDT', type: 'Structured Dual-Currency', apy: 21.5, risk: 'Structured' },
      { sym: 'ETH', type: 'Rainbow Structured Note', apy: 17.2, risk: 'Structured' },
      { sym: 'BTC', type: 'Shark Fin (Bull)', apy: 14.8, risk: 'Structured' },
      { sym: 'USDT', type: 'AI Quant Strategy Fund', apy: 24.6, risk: 'Fund' }
    ];
    root.innerHTML =
      W().pageHead({ icon: 'vault', title: 'AUREX Earn', crumb: 'Invest', sub: 'Savings, structured products & institutional strategy funds' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Assets Earning', icon: 'vault', iconTone: 'gold', raw: ctx.user.role === 'admin' ? 6.4e6 : 521800, value: F().usd(ctx.user.role === 'admin' ? 6.4e6 : 521800, 0), format: 'usd', delta: '<span class="badge gold">Earn Wallet</span> auto-compounding daily' }) +
        W().statCard({ label: 'Total Interest Earned', icon: 'gift', raw: ctx.user.role === 'admin' ? 486210 : 24816, value: F().usd(ctx.user.role === 'admin' ? 486210 : 24816, 2), format: 'usd2', tone: 'up', delta: 'Lifetime · all products' }) +
        W().statCard({ label: 'Blended APY', icon: 'pulse', iconTone: 'blue', raw: 9.84, value: '9.84%', format: 'pct', tone: 'up', delta: '<span class="badge up">+0.6%</span> VIP rate improvement' }) +
        W().statCard({ label: 'Next Payout', icon: 'calendar', iconTone: 'violet', raw: 7, value: '7h 24m', format: 'num', count: false, delta: 'Daily distribution · 00:00 UTC' }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'Available Products', icon: 'vault',
        body: W().table(
          [{ label: 'Asset' }, { label: 'Product' }, { label: 'APY', cls: 'num' }, { label: 'Duration', cls: 'center' }, { label: 'Risk Level', cls: 'center' }, { label: '', cls: 'num' }],
          savings.map((s, i) => ({
            cells: [
              W().coinCell(s.sym),
              s.type,
              '<b class="up" style="font-size:13.5px">' + s.apy.toFixed(1) + '%</b>',
              '<span class="badge neutral">' + (s.risk === 'Structured' || s.risk === 'Fund' ? '30 days' : 'Flexible') + '</span>',
              s.risk === 'Structured' ? '<span class="badge gold">Principal Protected</span>' : s.risk === 'Fund' ? '<span class="badge violet">Market Risk</span>' : '<span class="badge up">Low</span>',
              '<button class="btn btn-ghost btn-xs ripple" data-sub-earn="' + s.type + '">Subscribe</button>'
            ]
          }))
        )
      }) + '</div>';
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-sub-earn]');
      if (s) global.Toast.live('reward', 'Subscription Active', s.dataset.subEarn + ' aktif. Bunga dihitung harian dan dikreditkan ke Earn Wallet.');
    });
  }

  /* ------------------------------ Liquidity ------------------------------ */
  function liquidity(root, ctx) {
    const pools = [
      { pair: ['BTC', 'USDT'], tvl: 842e6, apy: 18.4, vol: '124M' },
      { pair: ['ETH', 'USDT'], tvl: 611e6, apy: 21.2, vol: '98M' },
      { pair: ['SOL', 'USDT'], tvl: 348e6, apy: 26.8, vol: '62M' },
      { pair: ['USDT', 'USDC'], tvl: 512e6, apy: 9.2, vol: '88M' },
      { pair: ['TON', 'USDT'], tvl: 142e6, apy: 31.4, vol: '21M' },
      { pair: ['SUI', 'USDT'], tvl: 96e6, apy: 34.2, vol: '18M' }
    ];
    root.innerHTML =
      W().pageHead({ icon: 'pool', title: 'Liquidity Yield', crumb: 'Invest', sub: 'Provide concentrated liquidity to AMM pools · earn 80% of trading fees' }) +
      '<div class="grid-3" data-reveal>' +
      pools.map((p) => W().panel({
        cls: 'lp-card',
        body:
          '<div style="display:flex;align-items:center;gap:0;margin-bottom:14px">' +
          '<span style="position:relative;z-index:2">' + W().coinLogo(p.pair[0], 38) + '</span>' +
          '<span style="margin-left:-10px">' + W().coinLogo(p.pair[1], 38) + '</span>' +
          '<div style="margin-left:12px"><b>' + p.pair.join(' / ') + '</b><div style="font-size:11px;color:var(--text-3)">Concentrated v3 · 0.05% fee tier</div></div>' +
          '<span class="badge up" style="margin-left:auto;font-size:12px">' + p.apy.toFixed(1) + '%</span></div>' +
          W().segbar([
            { label: p.pair[0], value: 50, color: '#16e0a1' },
            { label: p.pair[1], value: 50, color: '#38bdf8' }
          ], 7) +
          '<div class="kv" style="margin-top:12px"><span class="k">TVL</span><span class="v">' + F().compact(p.tvl, true) + '</span></div>' +
          '<div class="kv"><span class="k">24h Volume</span><span class="v">$' + p.vol + '</span></div>' +
          '<div class="kv"><span class="k">My Position</span><span class="v up">' + F().usd(ctx.user.role === 'admin' ? p.tvl * 0.0012 : p.tvl * 0.00018, 0) + '</span></div>' +
          '<button class="btn btn-ghost btn-block ripple mt" data-add-lp="' + p.pair.join('/') + '">' + D().icon('plus', 14) + ' Add Liquidity</button>'
      })).join('') + '</div>';
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-add-lp]');
      if (a) global.Toast.info('Posisi likuiditas pada pool ' + a.dataset.addLp + ' akan segera diproses oleh kontrak AMM.', 'Liquidity');
    });
  }

  /* ------------------------------ NFT ------------------------------ */
  function nft(root, ctx) {
    const collections = [
      { name: 'AUREX Genesis Ouroboros', floor: 4.82, vol: '12.4K', items: '2,222', grad: ['#16e0a1', '#0a2540'], sym: 'Æ' },
      { name: 'Jakarta Skyline 2099', floor: 2.14, vol: '8.1K', items: '10,000', grad: ['#38bdf8', '#2f1b6b'], sym: 'JK' },
      { name: 'Borneo Guardians', floor: 1.86, vol: '5.6K', items: '8,888', grad: ['#e3c15c', '#3d2c05'], sym: 'BG' },
      { name: 'Naga Astral Society', floor: 3.42, vol: '4.9K', items: '3,333', grad: ['#9f8bff', '#241052'], sym: 'NG' },
      { name: 'Garuda Prime Squadron', floor: 6.11, vol: '9.8K', items: '1,111', grad: ['#ff8c5a', '#4a0f08'], sym: 'GP' },
      { name: 'Quantum Lotus', floor: 1.24, vol: '3.2K', items: '6,666', grad: ['#4ee2c3', '#0b3329'], sym: 'QL' }
    ];
    root.innerHTML =
      W().pageHead({
        icon: 'gem', title: 'NFT Marketplace', crumb: 'Invest',
        sub: 'Curated collections · Creator royalties 5% · Instant buy via AUREX Pay',
        actions: '<span class="badge gold" style="padding:7px 13px">' + D().icon('crown', 12) + ' Verified Collector Pass Active</span>'
      }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Market Volume 24h', icon: 'gem', raw: 4.82e6, value: F().compact(4.82e6, true), format: 'compact$', delta: '<span class="badge up">+18%</span> across collections' }) +
        W().statCard({ label: 'Your Collection', icon: 'crown', iconTone: 'gold', raw: ctx.user.role === 'admin' ? 214 : 38, value: String(ctx.user.role === 'admin' ? 214 : 38) + ' NFTs', format: 'num', count: false, delta: 'Estimated value ' + F().usd(ctx.user.role === 'admin' ? 486000 : 41200, 0) }) +
        W().statCard({ label: 'Launchpad Drops', icon: 'rocket', iconTone: 'blue', raw: 3, value: '3 live', format: 'num', count: false, delta: 'Next: Naga Astral S2 — 22 Jul' }) +
        W().statCard({ label: 'Top Sale (7d)', icon: 'trophy', iconTone: 'violet', raw: 286710, value: F().usd(286710, 0), format: 'usd', delta: 'Garuda Prime #001 — private sale' }) +
      '</div>' +
      '<div class="mt" data-reveal><div class="nft-grid">' +
      collections.map((c) =>
        '<div class="panel nft-card" data-nft="' + c.name + '">' +
        '<div class="nft-art" style="background:linear-gradient(140deg,' + c.grad[0] + '33,' + c.grad[1] + ')">' +
          '<div class="nft-glow" style="background:radial-gradient(220px 130px at 70% 20%,' + c.grad[0] + '55,transparent 65%)"></div>' +
          '<div class="nft-sym">' + c.sym + '</div>' +
          '<span class="badge gold" style="position:absolute;top:10px;right:10px">' + D().icon('verified', 11) + '</span></div>' +
        '<div class="nft-meta"><div class="n-name">' + c.name + '</div>' +
        '<div class="n-row"><span>Floor</span><b class="up">' + c.floor.toFixed(2) + ' ETH</b></div>' +
        '<div class="n-row"><span>Volume</span><b>' + c.vol + ' ETH</b></div>' +
        '<div class="n-row"><span>Items</span><b>' + c.items + '</b></div></div></div>'
      ).join('') + '</div></div>';
    root.addEventListener('click', (e) => {
      const n = e.target.closest('[data-nft]');
      if (n) global.Toast.info(n.dataset.nft + ' — buka detail koleksi dengan rarity spectrum & trait analytics.', 'NFT');
    });
  }

  /* ------------------------------ Explorer ------------------------------ */
  function explorer(root, ctx) {
    function blocks(n) {
      const out = [];
      const rnd = Math.random;
      const now = Date.now();
      const base = 984_711_452;
      for (let i = 0; i < n; i++) {
        out.push({
          h: base - i,
          hash: '0x' + Array.from({ length: 10 }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('') + '…',
          tx: Math.floor(140 + rnd() * 980),
          size: (0.8 + rnd() * 2.4).toFixed(2),
          fee: (0.00001 + rnd() * 0.0009),
          val: rnd() * 480 + 12,
          at: now - i * 12000 - Math.floor(rnd() * 8000),
          v: 'AUREX Validator ' + (1 + Math.floor(rnd() * 14))
        });
      }
      return out;
    }
    let blockList = blocks(14);
    root.innerHTML =
      W().pageHead({ icon: 'cube', title: 'AUREX Chain Explorer', crumb: 'Intelligence', sub: 'Consortium settlement ledger · 2s finality · 44 institutional validators' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Block Height', icon: 'boxes', raw: 984711452, value: '984,711,452', format: 'num', delta: '<span class="badge up">Live</span> block time 2.0s avg' }) +
        W().statCard({ label: 'Network Hashrate', icon: 'bolt', iconTone: 'blue', raw: 842, value: '842 TH/s', format: 'num', delta: '+3.1% difficulty epoch adjustment' }) +
        W().statCard({ label: 'TPS (24h avg)', icon: 'pulse', iconTone: 'violet', raw: 4862, value: '4,862', format: 'num', delta: 'Peak 31,420 TPS · stress tested' }) +
        W().statCard({ label: 'Active Validators', icon: 'server', iconTone: 'gold', raw: 44, value: '44 / 44', format: 'num', delta: '<span class="badge up">100% uptime</span> stake $14.2B' }) +
      '</div>' +
      '<div class="grid-23 mt" data-reveal>' +
      W().panel({
        title: 'Latest Blocks', icon: 'cube', sub: 'Produced by consortium validator set',
        actions: '<span class="badge blue"><span class="status-dot"></span> Streaming</span>',
        body: '<div id="blk-body">' + W().table(
          [{ label: 'Height' }, { label: 'Block Hash' }, { label: 'Txs', cls: 'num' }, { label: 'Value', cls: 'num' }, { label: 'Size', cls: 'num' }, { label: 'Validator' }, { label: 'Age', cls: 'num' }],
          blockList.slice(0, 12).map((b) => ({
            cells: [
              '<b class="mono" style="color:var(--sky)">' + b.h.toLocaleString() + '</b>',
              '<span class="hash-cell">' + b.hash + '</span>',
              '<span class="mono">' + b.tx + '</span>',
              '<span class="mono">' + b.val.toFixed(1) + ' AX</span>',
              '<span class="mono">' + b.size + ' MB</span>',
              '<span style="color:var(--text-2)">' + b.v + '</span>',
              '<span style="color:var(--text-3)">' + Math.max(1, Math.round((Date.now() - b.at) / 1000)) + 's</span>'
            ]
          }))
        ) + '</div>'
      }) +
      '<div>' +
      W().panel({
        title: 'Network Throughput', icon: 'chart',
        body: '<div class="chart-frame"><canvas id="ex-tps" style="height:150px"></canvas></div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Pending Transactions', icon: 'history', sub: 'Mempool snapshot',
        body:
          '<div class="kv"><span class="k">Queued</span><span class="v">1,284 tx</span></div>' +
          '<div class="kv"><span class="k">Median fee</span><span class="v">0.0004 AX</span></div>' +
          '<div class="kv"><span class="k">Clear within</span><span class="v up">≤ 2 blocks</span></div>' +
          '<div class="kv"><span class="k">Gas used / limit</span><span class="v">18.2M / 45M</span></div>' +
          '<div class="progress" style="margin-top:12px"><i style="width:41%"></i></div>'
      }) + '</div>' +
      '</div></div>';

    const cv = root.querySelector('#ex-tps');
    if (cv) {
      const rnd = MD().rng(88);
      const data = []; let v = 4300;
      for (let i = 0; i < 40; i++) { v += (rnd() - 0.44) * 420; data.push(Math.max(2600, v)); }
      global.Charts.LineChart(cv, data, { color: '#38bdf8', axis: true });
    }
    const timer = setInterval(() => {
      const first = blockList[0];
      blockList.unshift({
        h: first.h + 1,
        hash: '0x' + Array.from({ length: 10 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('') + '…',
        tx: Math.floor(140 + Math.random() * 980),
        size: (0.8 + Math.random() * 2.4).toFixed(2),
        val: Math.random() * 480 + 12,
        at: Date.now(),
        v: 'AUREX Validator ' + (1 + Math.floor(Math.random() * 14))
      });
      blockList.pop();
      const body = root.querySelector('#blk-body');
      if (!body) return;
      body.innerHTML = W().table(
        [{ label: 'Height' }, { label: 'Block Hash' }, { label: 'Txs', cls: 'num' }, { label: 'Value', cls: 'num' }, { label: 'Size', cls: 'num' }, { label: 'Validator' }, { label: 'Age', cls: 'num' }],
        blockList.slice(0, 12).map((b) => ({
          cells: [
            '<b class="mono" style="color:var(--sky)">' + b.h.toLocaleString() + '</b>',
            '<span class="hash-cell">' + b.hash + '</span>',
            '<span class="mono">' + b.tx + '</span>',
            '<span class="mono">' + b.val.toFixed(1) + ' AX</span>',
            '<span class="mono">' + b.size + ' MB</span>',
            '<span style="color:var(--text-2)">' + b.v + '</span>',
            '<span style="color:var(--text-3)">' + Math.max(1, Math.round((Date.now() - b.at) / 1000)) + 's</span>'
          ]
        }))
      );
    }, 4200);
    ctx.onCleanup(() => clearInterval(timer));
  }

  /* ------------------------------ Leaderboard ------------------------------ */
  function leaderboard(root, ctx) {
    const entries = [];
    const all = MD().namesID.concat(MD().namesAsia, MD().namesWorld);
    const rnd = MD().rng(20260716);
    for (let i = 0; i < 20; i++) {
      entries.push({
        name: all[Math.floor(rnd() * all.length)],
        country: MD().country(),
        roi: 480 - i * 19 - rnd() * 14,
        pnl: (948 - i * 41) * 1000 * (1 + rnd() * 0.4),
        win: 92 - i * 1.4 - rnd() * 4,
        tier: i === 0 ? 'VIP Diamond' : i < 4 ? 'VIP Black' : i < 9 ? 'VIP Platinum' : 'VIP Gold'
      });
    }
    /* pin the administrator at #1 for institutional account */
    if (ctx.user.role === 'admin') {
      entries[0] = { name: ctx.user.name, country: 'Indonesia', roi: 486.2, pnl: 948420, win: 94.8, tier: 'VIP Diamond', isYou: true };
    }
    root.innerHTML =
      W().pageHead({ icon: 'trophy', title: 'Trading Leaderboard', crumb: 'Rewards · Season 26/07', sub: 'Ranked by 30-day PnL · $500K prize pool distributed to Top 100' }) +
      '<div class="grid-3" data-reveal>' +
      entries.slice(0, 3).map((e, i) => W().panel({
        cls: i === 0 ? 'glow-edge' : '',
        body:
          '<div style="text-align:center;padding:6px 0">' +
          '<div style="position:relative;display:inline-block">' + D().initialsAvatar(e.name, i === 0 ? 74 : 60) +
          '<span style="position:absolute;bottom:-6px;right:-6px;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-family:var(--font-display);font-size:13px;' +
          (i === 0 ? 'background:linear-gradient(120deg,#f3d98b,#b8912f);color:#1d1605;box-shadow:0 0 18px rgba(227,193,92,.5)' : i === 1 ? 'background:#cfd8ea;color:#333d55' : 'background:#e2a06a;color:#3a2008') + '">' + (i + 1) + '</span></div>' +
          '<div style="margin-top:14px;font-weight:800;font-size:14.5px">' + e.name + ' ' + (e.isYou ? '<span class="badge gold" style="font-size:9.5px">YOU</span>' : '') + '</div>' +
          '<div style="color:var(--text-3);font-size:11px;margin-top:2px">' + e.country + ' · ' + e.tier + '</div>' +
          '<div style="font-family:var(--font-display);font-size:23px;font-weight:800;margin-top:10px" class="up">+' + e.roi.toFixed(1) + '%</div>' +
          '<div style="font-size:11.5px;color:var(--text-2)">PnL ' + F().usd(e.pnl, 0) + ' · Win ' + e.win.toFixed(1) + '%</div></div>'
      })).join('') + '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'Full Rankings', icon: 'trophy',
        body: entries.map((e, i) =>
          '<div class="lb-row ' + (e.isYou ? 'glow' : '') + '" style="' + (e.isYou ? 'background:rgba(227,193,92,.07);border:1px solid rgba(227,193,92,.3)' : '') + '">' +
          '<div class="lb-rank r' + (i + 1) + '">' + (i + 1 <= 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)) + '</div>' +
          '<div style="display:flex;align-items:center;gap:11px">' + D().initialsAvatar(e.name, 34) +
          '<div><b>' + e.name + '</b> ' + (e.isYou ? '<span class="badge gold" style="font-size:9.5px">YOU</span>' : '') + '<div style="font-size:11px;color:var(--text-3)">' + e.country + ' · ' + e.tier + '</div></div></div>' +
          '<div class="lb-roi up">+' + e.roi.toFixed(1) + '%</div>' +
          '<div style="text-align:right;color:var(--text-2);font-size:12px">' + F().usd(e.pnl, 0) + '<div style="font-size:10px;color:var(--text-3)">30d PnL</div></div>' +
          '</div>'
        ).join('')
      }) + '</div>';
    global.AurexPages.bindCommon(root);
  }

  /* ------------------------------ Rewards ------------------------------ */
  function rewards(root, ctx) {
    const streak = ctx.user.role === 'admin' ? 128 : 42;
    const missions = [
      { title: 'Daily Market Pulse', desc: 'Buka Markets page hari ini', reward: '25 XP', done: true },
      { title: 'Trade of the Day', desc: 'Eksekusi min. 1 spot trade (min $50)', reward: '80 XP', done: true, pct: 100 },
      { title: 'Liquidity Champion', desc: 'Pertahankan volume 7 hari $250K', reward: '500 XP + 100 USDT', done: false, pct: 84 },
      { title: 'Ambassador Circle', desc: 'Undang 5 trader terverifikasi', reward: '0.05 BTC', done: false, pct: 60 },
      { title: 'Futures Sensei', desc: 'Net PnL positif 14 hari berturut', reward: '1,200 XP', done: false, pct: 35 },
      { title: 'Institutional Milestone', desc: 'AUM mencapai tier baru', reward: 'VIP Black Nomination', done: ctx.user.role === 'admin', pct: ctx.user.role === 'admin' ? 100 : 48 }
    ];
    const rw = global.DashData.rewards(ctx.user.username, 8);
    root.innerHTML =
      W().pageHead({ icon: 'gift', title: 'Rewards Hub', crumb: 'Rewards', sub: 'Missions, cashback & treasure program — level up your tier every season' }) +
      '<div class="grid-2" data-reveal>' +
      W().panel({
        title: 'Season Progress', icon: 'flame', glow: true,
        body:
          '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">' +
          '<div class="vip-ring" style="width:120px;height:120px"><svg width="120" height="120" viewBox="0 0 120 120">' +
          '<circle cx="60" cy="60" r="52" stroke="rgba(148,163,184,.12)" stroke-width="9" fill="none"/>' +
          '<circle cx="60" cy="60" r="52" stroke="url(#rwG)" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="' + (326.7 * 0.31) + '"/>' +
          '<defs><linearGradient id="rwG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16e0a1"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs></svg>' +
          '<div class="vr-center"><b style="font-size:22px">69%</b><span>Season 26/07</span></div></div>' +
          '<div style="flex:1;min-width:200px">' +
          '<b style="font-size:16px">Level 48 — Elite Trader</b>' +
          '<div style="color:var(--text-3);font-size:12px;margin:4px 0 12px">18,420 / 26,000 XP to Level 49</div>' +
          '<div class="progress"><i style="width:69%"></i></div>' +
          '<div style="display:flex;gap:8px;margin-top:13px;flex-wrap:wrap">' +
          '<span class="badge up"><span class="status-dot"></span> ' + streak + '-day streak</span>' +
          '<span class="badge gold">' + D().icon('crown', 11) + ' ' + ctx.user.tier + '</span></div></div></div>'
      }) +
      W().panel({
        title: 'Daily Check-in Streak', icon: 'bolt',
        body:
          '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;text-align:center">' +
          Array.from({ length: 7 }).map((_, i) => {
            const done = i < 5;
            return '<div style="padding:9px 4px;border-radius:11px;font-size:11px;font-weight:700;' +
              (done ? 'background:rgba(22,224,161,.12);color:var(--up);border:1px solid rgba(22,224,161,.3)' : i === 5 ? 'background:rgba(227,193,92,.1);color:var(--gold);border:1px dashed rgba(227,193,92,.5)' : 'background:rgba(148,163,184,.05);color:var(--text-3);border:1px solid var(--line)') + '">' +
              (done ? '✓' : i + 1) + '<div style="font-size:9px;margin-top:4px;opacity:.8">Day</div></div>';
          }).join('') + '</div>' +
          '<button class="btn btn-gold btn-block ripple mt" id="rw-claim">' + D().icon('gift', 15) + ' Claim Day 6 — 120 XP</button>' +
          '<div style="text-align:center;color:var(--text-3);font-size:11.5px;margin-top:10px">Streak ' + streak + ' hari · top 0.1% seluruh trader AUREX</div>'
      }) +
      '</div>' +
      '<div class="mt" data-reveal>' + W().panel({
        title: 'Active Missions', icon: 'rocket',
        body: missions.map((m) =>
          '<div style="display:flex;gap:14px;align-items:center;padding:13px 4px;border-bottom:1px solid var(--line)">' +
          '<div style="width:38px;height:38px;border-radius:11px;flex:none;display:flex;align-items:center;justify-content:center;' +
          (m.done ? 'background:rgba(22,224,161,.12);color:var(--up)' : 'background:rgba(148,163,184,.08);color:var(--text-3)') + '">' +
          D().icon(m.done ? 'check' : 'bolt', 16) + '</div>' +
          '<div style="flex:1;min-width:180px"><b style="font-size:13.5px">' + m.title + '</b>' +
          '<div style="color:var(--text-3);font-size:11.5px">' + m.desc + '</div>' +
          (m.done ? '' : '<div class="progress" style="margin-top:8px;max-width:280px"><i style="width:' + m.pct + '%"></i></div>') + '</div>' +
          '<span class="badge ' + (m.done ? 'up' : 'neutral') + '">' + (m.done ? 'Claimed · ' + m.reward : m.reward) + '</span></div>'
        ).join('')
      }) + '</div>' +
      '<div class="mt" data-reveal>' + W().panel({
        title: 'Reward History', icon: 'history',
        body: W().table(
          [{ label: 'Time' }, { label: 'Program' }, { label: 'Amount', cls: 'num' }, { label: 'Value', cls: 'num' }],
          rw.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<span style="display:inline-flex;align-items:center;gap:8px">' + D().icon(r.icon, 14) + ' ' + r.label + '</span>',
              '<b class="mono up">' + r.amount + '</b>',
              '<span class="mono">' + F().usd(r.usd, 2) + '</span>'
            ]
          }))
        )
      }) + '</div>';

    root.querySelector('#rw-claim').addEventListener('click', function () {
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> Claiming…';
      setTimeout(() => {
        this.innerHTML = D().icon('check', 15) + ' Claimed — See you tomorrow';
        this.style.background = 'rgba(22,224,161,.15)';
        this.style.color = 'var(--emerald)';
        this.style.border = '1px solid rgba(22,224,161,.4)';
        global.Toast.live('reward', 'Reward Diklaim', '120 XP masuk ke akun Anda. Streak berlanjut ke hari ke-' + (streak + 1) + '.');
      }, 900);
    });
  }

  /* ------------------------------ Analytics ------------------------------ */
  function analytics(root, ctx) {
    root.innerHTML =
      W().pageHead({ icon: 'pulse', title: 'Market Analytics', crumb: 'Intelligence', sub: 'Flow, derivatives positioning & on-chain intelligence · institutional feed' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Exchange Netflow 24h', icon: 'exchange', raw: -286400000, value: '-$286.4M', format: 'num', count: false, tone: 'up', delta: '<span class="badge up">Bullish</span> net outflow — accumulation phase' }) +
        W().statCard({ label: 'Open Interest', icon: 'layers', iconTone: 'blue', raw: 84.2e9, value: F().compact(84.2e9, true), format: 'compact$', delta: '<span class="badge up">+6.8%</span> across perpetuals' }) +
        W().statCard({ label: 'Funding Rate (BTC)', icon: 'gauge', iconTone: 'violet', raw: 0.0091, value: '+0.0091%', format: 'dec1', count: false, tone: 'up', delta: 'Neutral long bias · next settle 04:00 UTC' }) +
        W().statCard({ label: 'Liquidations 24h', icon: 'flame', iconTone: 'gold', raw: 142.6e6, value: F().compact(142.6e6, true), format: 'compact$', delta: '62.4% longs · $38.2M shorts' }) +
      '</div>' +
      '<div class="grid-2 mt" data-reveal>' +
      W().panel({ title: 'Funding Rate History', icon: 'chart', body: '<div class="chart-frame"><canvas id="an-1" style="height:190px"></canvas></div>' }) +
      W().panel({ title: 'Exchange Reserves (BTC)', icon: 'chart', body: '<div class="chart-frame"><canvas id="an-2" style="height:190px"></canvas></div>' }) +
      W().panel({ title: 'Long / Short Ratio', icon: 'pulse', body: '<div class="chart-frame"><canvas id="an-3" style="height:190px"></canvas></div><div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px"><span class="up">Longs 61.4%</span><span class="down">Shorts 38.6%</span></div>' }) +
      W().panel({ title: 'Options Implied Volatility', icon: 'gauge', body: '<div class="chart-frame"><canvas id="an-4" style="height:190px"></canvas></div>' }) +
      '</div>' +
      '<div class="mt" data-reveal>' + W().panel({
        title: 'On-Chain Signals', icon: 'cube',
        body: W().table(
          [{ label: 'Signal' }, { label: 'Asset' }, { label: 'Reading', cls: 'num' }, { label: 'Bias', cls: 'center' }, { label: 'Updated' }],
          [
            ['Whale wallet inflow', 'BTC', '+4,812 BTC', 'up', 'Accumulation'],
            ['Stablecoin supply ratio', 'USDT', '4.82', 'up', 'Dry powder'],
            ['Exchange whale ratio', 'ETH', '0.28', 'up', 'Low sell pressure'],
            ['MVRV Z-Score (30d)', 'BTC', '6.4', 'gold', 'Elevated'],
            ['Dormant circulation', 'ETH', '84K ETH', 'violet', 'Watch'],
            ['SOPR (aSOPR)', 'BTC', '1.042', 'up', 'Profit taking mild'],
            ['Illiquid supply change', 'BTC', '+0.8%', 'up', 'HODL wave rising']
          ].map((s) => ({
            cells: [
              '<b>' + s[0] + '</b>',
              '<span class="badge neutral">' + s[1] + '</span>',
              '<b class="mono">' + s[2] + '</b>',
              '<span class="badge ' + s[3] + '">' + s[4] + '</span>',
              '<span style="color:var(--text-3)">' + (3 + Math.floor(Math.random() * 40)) + 'm ago</span>'
            ]
          }))
        )
      }) + '</div>';

    [['an-1', '#38bdf8'], ['an-2', '#ff5f6d'], ['an-3', '#16e0a1'], ['an-4', '#e3c15c']].forEach(([id, color], idx) => {
      const cv = root.querySelector('#' + id);
      if (!cv) return;
      const rnd = MD().rng(40 + idx * 11);
      const data = []; let v = 50 + rnd() * 20;
      for (let i = 0; i < 42; i++) { v += (rnd() - 0.47) * 8; data.push(Math.max(8, v)); }
      global.Charts.LineChart(cv, data, { color, axis: true });
    });
    global.AurexPages.bindCommon(root);
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, { launchpad, staking, earn, liquidity, nft, explorer, leaderboard, rewards, analytics });
})(window);
