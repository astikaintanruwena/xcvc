# AUREX — Institutional Digital Asset Exchange

Platform blockchain digital asset exchange kelas enterprise (2026 design language) —
dark luxury, cyber glassmorphism, aurora gradients, dan realtime global activity engine.
**100% client-side**: tanpa backend, tanpa Firebase, tanpa database online, tanpa API eksternal.

## Menjalankan

Buka `index.html` langsung di browser, atau:

```bash
python3 -m http.server 8080
# → http://localhost:8080
```

Root otomatis mengarah ke `login/` (atau `dashboard/` bila session masih aktif).

## Akses

Platform bersifat **private**. Authentication Service hanya mengenali dua akun
(kredensial diberikan ke pemilik platform; di dalam kode hanya tersimpan **SHA-256 digest** —
password tidak pernah muncul di HTML/JS).

- Akun admin (institusional) → profil **ASTIKA INTAN RUWENA** — VIP Diamond, Verified,
  Institutional Member, portfolio institusional bernilai puluhan juta USD (USD + IDR + 18 aset,
  6 sub-wallet, ratusan riwayat transaksi).
- Akun kedua → verified member (VIP Gold) dengan dataset proporsional.

Kredensial salah → pesan opaque: *“Username atau password tidak sesuai. Silakan periksa
kembali kredensial Anda.”* (tidak pernah memberi tahu username/password mana yang salah).

## Cakupan

- **Auth**: Login (SSO: Google / Apple / Telegram / GitHub / Phone), Register dengan
  visual CAPTCHA + validasi modern + staged verification, Forgot Password,
  Remember Me, session token bertanda tangan (SHA-256) + LocalStorage.
- **42 halaman dashboard** — Overview, Markets, Trading/Spot/Futures/Margin (chart candlestick
  live engine sendiri bergaya TradingView + depth + order book + buy/sell panel), OTC, P2P,
  Launchpad, Staking, Earn, Liquidity, NFT, Explorer, Wallet (6 sub-wallets), Deposit
  (20 bank Indonesia + QRIS + 8 e-wallet + crypto QR), Withdraw (wizard 4 langkah + 2FA),
  Transfer, History (export CSV fungsional), Orders, Rewards, Affiliate, Referral, VIP,
  Leaderboard, Portfolio, Analytics, API keys, Security, Devices, Notifications, Reports,
  Profile, Documents, KYC, Activity Log, Settings (accent theme ganti langsung),
  System Status, Support, Help Center.
- **Realtime engine**: toast aktivitas global tiap beberapa detik — trade, deposit,
  withdraw, listing, VIP upgrade, reward claim, whale alert, market news, leaderboard
  update — dengan nama mayoritas Indonesia & Asia, diselingi global.
- **Animasi**: skeleton loading, route progress bar, ripple, count-up, staggered reveal,
  floating cards, aurora, particle background, animated grid, glass edge motion.

## Struktur

```
index.html                  gate → login / dashboard
auth/                       dokumentasi layer autentikasi
login/ register/ forgot-password/   halaman auth
dashboard/                  workspace SPA (hash router)
services/   hash · auth · session · storage
components/ auth forms layout sidebar header widgets trading wallet
            notification chart market profile
utils/      format · dom · captcha
config/     profile overrides (data sensitif masked)
assets/     icon system + brand
styles/     base · auth · dashboard
```

> Charting menggunakan engine canvas internal (candlestick live, depth, donut, line,
> sparkline) yang menyerupai TradingView — sepenuhnya offline tanpa dependensi CDN,
> sehingga platform bekerja identik baik online maupun pada `file://`.
