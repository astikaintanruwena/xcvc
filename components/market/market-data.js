/* ============================================================
   AUREX — Market data, instruments, networks, directories
   ============================================================ */
(function (global) {
  'use strict';

  /* seeded RNG for stable, realistic-looking datasets */
  let _seed = 0x9E3779B9;
  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  _seed = 20260716;
  const srand = mulberry32(_seed);

  /* [symbol, name, price, chg24h, marketCap, volume24h, color] */
  const COIN_DEFS = [
    ['BTC',  'Bitcoin',     158240.00,  3.24, 3120000000000, 48600000000, '#f7931a'],
    ['ETH',  'Ethereum',      6214.30,  2.87,  748000000000, 26400000000, '#627eea'],
    ['USDT', 'Tether',           1.00,  0.01,  142000000000, 88000000000, '#26a17b'],
    ['BNB',  'BNB',            692.40,  1.42,  101000000000,  2900000000, '#f0b90b'],
    ['SOL',  'Solana',         266.48,  5.61,  126000000000,  7300000000, '#9945ff'],
    ['XRP',  'XRP',              2.86, -1.84,  164000000000,  5800000000, '#25a8e0'],
    ['USDC', 'USD Coin',         1.00,  0.00,   58000000000, 12000000000, '#2775ca'],
    ['DOGE', 'Dogecoin',        0.384,  4.92,   56000000000,  4100000000, '#c2a633'],
    ['ADA',  'Cardano',         1.426, -2.31,   51000000000,  1900000000, '#3468d1'],
    ['TON',  'Toncoin',         7.42,   6.18,   25800000000,   640000000, '#0098ea'],
    ['TRX',  'TRON',            0.312,  0.86,   27000000000,  1100000000, '#eb0029'],
    ['AVAX', 'Avalanche',       54.20, -3.15,   22200000000,   980000000, '#e84142'],
    ['LINK', 'Chainlink',       26.84,  3.72,   16800000000,   880000000, '#2a5ada'],
    ['DOT',  'Polkadot',         9.62, -1.12,   14600000000,   520000000, '#e6007a'],
    ['LTC',  'Litecoin',       142.60,  1.08,   10800000000,   760000000, '#345d9d'],
    ['SHIB', 'Shiba Inu',   0.0000264,  7.44,   15500000000,   880000000, '#ffa409'],
    ['UNI',  'Uniswap',          18.40, 2.61,   11000000000,   420000000, '#ff007a'],
    ['NEAR', 'Near Protocol',     7.92, 4.35,    9600000000,   610000000, '#00ec97'],
    ['XLM',  'Stellar',          0.618, 1.94,    18700000000,   690000000, '#7d94ff'],
    ['ETC',  'Ethereum Classic',  38.40, 0.64,    5700000000,   390000000, '#328332'],
    ['ATOM', 'Cosmos',            8.44, -0.92,    3300000000,   290000000, '#6f7390'],
    ['FIL',  'Filecoin',          6.14, -2.04,    3800000000,   410000000, '#42c1ca'],
    ['APT',  'Aptos',            12.62, 3.38,    6900000000,   540000000, '#66c3c8'],
    ['ARB',  'Arbitrum',          1.184, -1.62,   5300000000,   610000000, '#2d88d0'],
    ['OP',   'Optimism',          2.44,  2.15,    3200000000,   390000000, '#ff0420'],
    ['INJ',  'Injective',        34.20,  5.92,    3400000000,   210000000, '#41b6f0'],
    ['SUI',  'Sui',               4.86,  6.74,   14600000000,  1900000000, '#4da2ff'],
    ['SEI',  'Sei',              0.582,  4.11,    2300000000,   260000000, '#b02b6b'],
    ['TIA',  'Celestia',          7.35, -3.42,    1800000000,   180000000, '#7b2bf9'],
    ['RNDR', 'Render',            9.86,  5.33,    5100000000,   480000000, '#d0342d'],
    ['TAO',  'Bittensor',       486.00,  4.87,    3600000000,   190000000, '#b5c4d4'],
    ['FET',  'Fetch.ai',          1.94,  3.66,    5000000000,   520000000, '#1a2ed0'],
    ['PEPE', 'Pepe',        0.0000214,  9.82,    9000000000,  1600000000, '#3d8130'],
    ['WIF',  'dogwifhat',         2.14, -4.61,    2100000000,   740000000, '#b9498f'],
    ['BONK', 'Bonk',        0.0000382,  6.21,    2900000000,   880000000, '#f2a900'],
    ['AAVE', 'Aave',           342.00,   2.44,    5100000000,   430000000, '#b6509e'],
    ['MKR',  'Maker',          2140.0,   1.28,    2000000000,   140000000, '#1aab9b'],
    ['CRV',  'Curve DAO',         1.12, -0.74,    1450000000,   180000000, '#40649f'],
    ['LDO',  'Lido DAO',          2.32,  3.12,    2100000000,   190000000, '#f69988'],
    ['ENA',  'Ethena',            0.92,  7.96,    2800000000,  1100000000, '#3c5cff'],
    ['JUP',  'Jupiter',           1.38,  4.52,    1900000000,   260000000, '#c7f284'],
    ['ONDO', 'Ondo',              1.64,  5.14,    5100000000,   640000000, '#2674ff']
  ];

  const coins = COIN_DEFS.map((d, i) => ({
    rank: i + 1,
    sym: d[0],
    name: d[1],
    price: d[2],
    chg: d[3],
    mcap: d[4],
    vol: d[5],
    color: d[6],
    high: d[2] * (1 + Math.abs(d[3]) / 95 + 0.012),
    low: d[2] * (1 - Math.abs(d[3]) / 110 - 0.01),
    sparkSeed: 1000 + i * 7919
  }));

  function coinBySym(sym) { return coins.find((c) => c.sym === sym); }

  function sparkline(sym, points) {
    const c = coinBySym(sym);
    const rnd = mulberry32(c ? c.sparkSeed : 7);
    const n = points || 42;
    let v = c ? c.price : 100;
    let drift = c ? c.chg / n / 100 : 0.0005;
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(v);
      v *= 1 + drift + (rnd() - 0.5) * 0.011;
    }
    return out;
  }

  function candles(sym, n, volScale) {
    const c = coinBySym(sym);
    const rnd = mulberry32((c ? c.sparkSeed : 9) * 3 + (n || 0));
    const out = [];
    let close = (c ? c.price : 100) * (c && c.chg >= 0 ? 0.985 : 1.015);
    const count = n || 120;
    const vol = (volScale || 1) * (c && c.price >= 100 ? 1 : 1);
    for (let i = 0; i < count; i++) {
      const open = close;
      const body = (rnd() - 0.47) * 0.0085;
      close = open * (1 + body);
      const high = Math.max(open, close) * (1 + rnd() * 0.0042);
      const low = Math.min(open, close) * (1 - rnd() * 0.0042);
      out.push({
        o: open, h: high, l: low, c: close,
        v: (30 + rnd() * 150) * vol * (0.7 + Math.abs(body) * 90)
      });
    }
    // scale to end near current price
    const target = c ? c.price : close;
    const ratio = target / out[out.length - 1].c;
    out.forEach((k) => { k.o *= ratio; k.h *= ratio; k.l *= ratio; k.c *= ratio; });
    return out;
  }

  /* ---------------- Indonesian banking & payment rails ---------------- */
  const BANKS = [
    { name: 'BCA', full: 'Bank Central Asia', color: '#005baa', tag: 'Instant · 24/7' },
    { name: 'Mandiri', full: 'Bank Mandiri', color: '#003d79', tag: 'Instant · 24/7' },
    { name: 'BRI', full: 'Bank Rakyat Indonesia', color: '#00529c', tag: 'Instant · 24/7' },
    { name: 'BNI', full: 'Bank Negara Indonesia', color: '#f15a23', tag: 'Instant · 24/7' },
    { name: 'CIMB Niaga', full: 'CIMB Niaga', color: '#7b0f2b', tag: 'Instant' },
    { name: 'Permata', full: 'PermataBank', color: '#00865b', tag: 'Instant' },
    { name: 'Danamon', full: 'Bank Danamon', color: '#f37021', tag: 'Same day' },
    { name: 'OCBC NISP', full: 'OCBC Indonesia', color: '#da291c', tag: 'Instant' },
    { name: 'Panin', full: 'PaninBank', color: '#1f4e9c', tag: 'Same day' },
    { name: 'Maybank', full: 'Maybank Indonesia', color: '#ffc907', dark: true, tag: 'Instant' },
    { name: 'BTN', full: 'Bank BTN', color: '#00529b', tag: 'Same day' },
    { name: 'BJB', full: 'Bank BJB', color: '#0066ae', tag: 'Same day' },
    { name: 'BSI', full: 'Bank Syariah Indonesia', color: '#00a651', tag: 'Instant' },
    { name: 'Neo Commerce', full: 'Bank Neo Commerce', color: '#fb1146', tag: 'Instant · Digital' },
    { name: 'SeaBank', full: 'SeaBank Indonesia', color: '#00b8a9', tag: 'Instant · Digital' },
    { name: 'Jago', full: 'Bank Jago', color: '#ff5b24', tag: 'Instant · Digital' },
    { name: 'Line Bank', full: 'Line Bank', color: '#00b900', tag: 'Instant · Digital' },
    { name: 'blu by BCA', full: 'BCA Digital', color: '#58c3e0', tag: 'Instant · Digital' },
    { name: 'Jenius', full: 'Jenius by BTPN', color: '#00c1de', tag: 'Instant · Digital' },
    { name: 'Allo Bank', full: 'Allo Bank', color: '#6f42c1', tag: 'Instant · Digital' }
  ];

  const EWALLETS = [
    { name: 'QRIS', full: 'QRIS · All banks & e-wallets', color: '#e60012', tag: 'Instant · 0.3% min' },
    { name: 'DANA', full: 'DANA', color: '#008be8', tag: 'Instant' },
    { name: 'OVO', full: 'OVO', color: '#4c3494', tag: 'Instant' },
    { name: 'GoPay', full: 'GoPay', color: '#00aed6', tag: 'Instant' },
    { name: 'ShopeePay', full: 'ShopeePay', color: '#ee4d2d', tag: 'Instant' },
    { name: 'LinkAja', full: 'LinkAja', color: '#e82529', tag: 'Instant' },
    { name: 'i.saku', full: 'i.saku', color: '#0aa6e0', tag: 'Instant' },
    { name: 'Sakuku', full: 'Sakuku', color: '#005baa', tag: 'Instant' }
  ];

  const CHAINS = ['Ethereum', 'BSC', 'Tron', 'Solana', 'Polygon', 'Arbitrum', 'Base', 'Bitcoin'];

  /* ---------------- people directories (realtime engine) ---------------- */
  const NAMES_ID = [
    'Rizky Pratama','Putri Ayu Lestari','Dewi Anggraini','Andi Wijaya','Sinta Maharani',
    'Bagas Nugroho','Nabila Salsabila','Yoga Saputra','Laras Puspita','Agus Setiawan',
    'Rina Kartika','Fajar Ramadhan','Intan Permata','Gilang Prakoso','Ayu Paramitha',
    'Bima Aryanto','Ratna Juwita','Hendra Gunawan','Melati Salsabila','Dimas Prasetyo',
    'Sari Wulandari','Eko Purnomo','Vina Oktaviani','Reza Firmansyah','Tiara Ningsih',
    'Arief Budiman','Nuri Rahmawati','Farhan Maulana','Citra Lestari','Rangga Aditya',
    'Wulan Sari','Ilham Ramadhan','Dina Marlina','Yusuf Alamsyah','Nadia Putri',
    'Rendy Kurnia','Fitri Handayani','Oka Mahendra','Tania Savitri','Doni Hidayat',
    'Nisa Rahmadani','Galih Pradana','Mega Utami','Akbar Zulfiqar','Selvi Anjani',
    'Hafiz Abdillah','Kirana Maheswari','Bayu Firmanto','Lidya Santoso','Irfan Hakim'
  ];
  const NAMES_ASIA = [
    'Kenji Nakamura','Yuki Tanaka','Hana Sato','Mei Ling Chen','Zhang Wei','Li Xiu Ying',
    'Aisha Tan','Jisoo Park','Minho Kim','Haruto Ito','Anika Sharma','Arjun Mehta',
    'Priya Nair','Raj Patel','Siti Nurhaliza','Aisyah Binte Rahman','Nguyen Minh Anh',
    'Tran Thi Hoa','Somchai Panya','Nattaya Chai','Chen Jun Hao','Sakura Miyamoto',
    'Daichi Kobayashi','Kim Da-eun','Wong Kar Kit','Tan Hui Min','Ahmad Firdaus',
    'Nurul Aisyah','Budi Santosa','Farah Ibrahim','Arif Zainuddin'
  ];
  const NAMES_WORLD = [
    'Lucas Meyer','Elena Rossi','Marco De Luca','Sofia Andersen','Daniel Novak',
    'Emma Laurent','Oliver Grant','Nadia Petrova','Victor Almeida','Chloe Bennett',
    'Ivan Sokolov','Amara Silva','Felix Wagner','Lena Fischer','Omar Haddad',
    'Gabriel Costa','Isabella Ricci','Noah Williams','Yasin Demir','Freya Lindqvist'
  ];

  const NEWS_POOL = [
    'Bitcoin menembus resistensi kunci — analis institusional proyeksikan lanjutan rally Q3',
    'Volume derivatif mencatat rekor harian baru di sesi Asia',
    'Bank sentral regional umumkan kerangka lisensi aset digital terbaru',
    'Arus masuk ETF spot mencetak inflow bersih $1.8B minggu ini',
    'Ethereum L2 mencapai 92% dari total aktivitas transaksi jaringan',
    'Tokenisasi aset ritel melonjak 214% YoY di pasar Asia Tenggara',
    'Stablecoin settlement melampaui volume kartu kredit global pertama kalinya',
    'Mining difficulty Bitcoin mencapai all-time high di epoch terbaru',
    'Sovereign wealth fund Asia menambah alokasi treasury digital asset',
    'Regulator Indonesia perkuat kerangka perlindungan investor aset kripto'
  ];

  global.MarketData = {
    coins,
    coinBySym,
    sparkline,
    candles,
    banks: BANKS,
    ewallets: EWALLETS,
    chains: CHAINS,
    namesID: NAMES_ID,
    namesAsia: NAMES_ASIA,
    namesWorld: NAMES_WORLD,
    news: NEWS_POOL,
    rng: mulberry32,
    allNames: function () {
      const bag = [];
      for (let i = 0; i < 5; i++) bag.push(NAMES_ID[Math.floor(Math.random() * NAMES_ID.length)]);
      for (let i = 0; i < 3; i++) bag.push(NAMES_ASIA[Math.floor(Math.random() * NAMES_ASIA.length)]);
      bag.push(NAMES_WORLD[Math.floor(Math.random() * NAMES_WORLD.length)]);
      return bag;
    },
    country() {
      const list = ['Indonesia','Indonesia','Indonesia','Indonesia','Malaysia','Singapore','Vietnam','Thailand','Japan','South Korea','India','Philippines','UAE','Germany','Brazil','Netherlands'];
      return list[Math.floor(Math.random() * list.length)];
    }
  };
})(window);
