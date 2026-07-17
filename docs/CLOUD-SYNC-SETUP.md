# AUREX — Panduan Aktivasi Cloud Sync (Basis Data Eksternal)

Modul **Cloud Sync** menyimpan seluruh data akun utama (`astikaratukl`) ke
basis data eksternal dan menyinkronkannya ke semua perangkat secara otomatis:

> Saldo · Portofolio · Riwayat transaksi · Deposit · Withdraw · Watchlist ·
> Posisi trading · Pengaturan akun · Bahasa · Tema · Avatar · Preferensi —
> Auto Save setiap ada perubahan + Auto Sync antar perangkat.

**Status bawaan: NONAKTIF.** Platform berjalan persis seperti sebelumnya
sampai Anda menyelesaikan langkah di bawah (± 5–10 menit, gratis).

---

## Opsi A — Supabase (disarankan)

### 1. Buat project
1. Buka https://supabase.com → **Start your project** → buat akun (gratis).
2. **New project** → isi nama bebas (mis. `aurex`) + password database
   (simpan; tidak dipakai modul) → region terdekat (**Singapore**) → Create.
3. Tunggu ± 2 menit sampai project aktif.

### 2. Buat tabel penyimpanan
1. Di dashboard Supabase (panel kiri): **SQL Editor** → **New query**.
2. Tempel SQL berikut lalu **Run**:

```sql
create table if not exists public.aurex_store (
  username   text        not null,
  key        text        not null,
  value      jsonb,
  rev        bigint      not null default 0,
  updated_at timestamptz not null default now(),
  device     text,
  primary key (username, key)
);

alter table public.aurex_store enable row level security;

create policy "aurex public read"  on public.aurex_store
  for select using (true);
create policy "aurex public write" on public.aurex_store
  for insert with check (true);
create policy "aurex public upd"   on public.aurex_store
  for update using (true);
```

### 3. Ambil kredensial
1. **Project Settings** (ikon roda gigi) → **API**.
2. Salin:
   - **Project URL** → contoh `https://abcdefgh.supabase.co`
   - **anon public** key (panjang, diawali `eyJ...`)

### 4. Isi konfigurasi
Edit file `assets/config/cloud-sync.js`:

```js
enabled: true,
provider: 'supabase',
supabase: {
  url: 'https://abcdefgh.supabase.co',   // ← Project URL Anda
  anonKey: 'eyJhbGciOi...',              // ← anon public key Anda
  table: 'aurex_store'
},
```

### 5. Terbitkan ulang situs
- **GitHub Pages:** commit & push file yang berubah.
- **Hosting zip:** buat ulang zip seperti biasa, upload menimpa versi lama.

### 6. Verifikasi
1. Buka situs → login seperti biasa.
2. Tekan **F12** → Console. Harus muncul:
   `[AUREX] CloudSync v1 aktif — basis data supabase terhubung · perangkat dev-...`
3. Di dashboard Supabase → **Table Editor** → `aurex_store` akan terisi
   baris-baris kunci data (ledger, riwayat, pengaturan, dst).
4. Tes antar perangkat: lakukan deposit di laptop → buka situs di HP
   (login akun sama) → saldo, riwayat, dan status **sama persis**.

---

## Opsi B — Firebase Realtime Database

1. https://console.firebase.google.com → **Add project** (gratis, tanpa
   Google Analytics juga bisa).
2. **Build → Realtime Database → Create Database** → lokasi Singapore
   (`asia-southeast1`) → **Start in locked mode** dulu.
3. Tab **Rules** → untuk pemakaian pribadi, izinkan akses:
   ```json
   {
     "rules": {
       "aurex": { ".read": true, ".write": true }
     }
   }
   ```
   → **Publish**.
4. Salin **Database URL** (contoh
   `https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app`).
5. Isi `assets/config/cloud-sync.js`:
   ```js
   enabled: true,
   provider: 'firebase',
   firebase: { databaseURL: 'https://...firebasedatabase.app', secret: '' }
   ```

---

## Opsi C — Backend REST sendiri (VPS / serverless / Appwrite)

Sediakan dua endpoint:

```
GET  {pullUrl}?username=<u>
     → 200 JSON: [{ "key": "...", "value": <json>, "rev": <int>,
                    "updated_at": "<ISO>", "device": "..." }]

POST {pushUrl}
     body: { "username": "<u>",
             "rows": [{ "key": "...", "value": <json>, "rev": <int>,
                        "updated_at": "<ISO>", "device": "..." }] }
     → 200 (apa pun) bila tersimpan
```

Lalu isi `provider:'custom'` + `custom.pullUrl/pushUrl` (+ `authHeader`
opsional). Pastikan **CORS** mengizinkan origin situs Anda.

---

## Cara kerja sinkronisasi (ringkas)

| Konsep | Perilaku |
|---|---|
| Auto Save | Setiap perubahan data akun → terkirim otomatis (gabungan tiap 0,6 dtk). |
| Auto Sync | Perangkat lain menarik pembaruan tiap 8 detik + saat tab kembali terlihat. |
| Realtime Update | Perubahan dari perangkat lain diterapkan; halaman menyegarkan diri **hanya saat aman** (tidak sedang mengetik, tidak ada proses berjalan, tanpa kiriman tertunda). |
| Restore Last Session | Perangkat baru: login → seluruh kondisi terakhir pulih, termasuk halaman yang terakhir dibuka. |
| Session Management | Login tetap lokal per perangkat (password/token tidak pernah ke cloud). |
| Conflict Resolution | Revisi per kunci + Last-Write-Wins; penulis terakhir selalu menang secara deterministik. |
| Tahan-gagal | Server offline/salah kredensial → aplikasi tetap normal; kiriman dicoba ulang otomatis. |

## Mematikan / melepas

- Sementara: set `enabled:false` di `assets/config/cloud-sync.js`.
- Permanen: hapus 2 file (`assets/config/cloud-sync.js`,
  `components/sync/cloud-sync.js`) + 2 tag script di `dashboard/index.html`.
  Situs kembali persis seperti sebelum modul ini ada.

## Catatan keamanan

- **Password tidak pernah disinkronkan** — autentikasi 100% lokal (SHA-256).
- Anon key Supabase / rules Firebase di atas berarti siapa pun yang tahu URL
  proyek dapat membaca/menulis tabel. Cukup untuk penggunaan pribadi; untuk
  pengerasan, ganti policy dengan autentikasi Supabase/Firebase Auth dan
  hubungkan lewat endpoint `custom` Anda sendiri.
