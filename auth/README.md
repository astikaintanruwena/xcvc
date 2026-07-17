# AUREX — Authentication Layer

Seluruh autentikasi AUREX berjalan **sepenuhnya lokal** di browser.
Tanpa backend, tanpa Firebase, tanpa database online, tanpa API eksternal.

## Arsitektur

| Lapisan | File | Tanggung jawab |
|---|---|---|
| Credential digests | `services/hash.js` | SHA-256 murni-JS (offline, aman untuk `file://`) |
| Account registry | `services/auth.js` | Authentication Service — verifikasi kredensial via digest. Password tidak pernah disimpan atau ditulis di HTML. |
| Profile overrides | `config/profile.js` | Data sensitif (alamat, identitas, rekening) dikonfigurasi terpisah dan ditampilkan **masked**. |
| Session tokens | `services/session.js` | Token stateless bertanda tangan (HMAC-style SHA-256) + persistensi `localStorage` dengan fallback in-memory. |
| Storage | `services/storage.js` | Namespaced `localStorage` wrapper, tahan sandbox iframe. |
| Pages | `login/`, `register/`, `forgot-password/` | UI premium + controller di `components/auth/` |

## Session flow

1. Login memverifikasi username + password terhadap digest lokal.
2. Jika valid, `SessionService.create()` menerbitkan token `payload.signature`
   (payload base64url JSON: `{u, iat, exp, r}`).
3. Token diberikan ke dashboard via query `?t=…`, diverifikasi ulang
   secara kriptografis, lalu dipersist (12 jam / 7 hari bila "Remember me").
4. Tanpa session valid, `dashboard/` selalu kembali ke `login/`.
5. `Sign Out` menghapus session dan mengembalikan ke halaman login.

Pesan kegagalan bersifat **opaque** — tidak pernah mengungkap apakah
username atau password yang salah.
