/* ============================================================
   AUREX — Perata Baris Riwayat Transaksi (history-row-fixer.js)
   ------------------------------------------------------------
   Masalah: baris yang disisipkan modul saldo (tr[data-simtx]) di
   halaman Riwayat Transaksi dirender sebagai rangkaian elemen
   inline LANGSUNG di dalam <tr> (tanpa <td>), sementara tabel
   memiliki 6+ kolom ber-<th>. Hasilnya kolom tidak segaris dan
   isi baris melipat berantakan — terlihat setiap kali pengguna
   melakukan transaksi baru.

   Perbaikan (100% additif, runtime): normalizer membungkus setiap
   potongan inline (elemen / teks telanjang seperti "BCA •••• ••3974"
   atau "Bank Transfer") menjadi sel <td> yang sah, mengikuti urutan
   kolom tabel. Struktur baris lama tidak diubah isinya — hanya
   diberi kerangka sel yang benar. Desain & data tidak disentuh.

   Aktif hanya untuk akun sasaran; bila file ini dihapus, perilaku
   kembali seperti semula (tanpa sisa apa pun).
   ============================================================ */
(function () {
  'use strict';
  const global = window;
  const TARGET = 'astikaratukl';
  function username() {
    try {
      const s = global.SessionService && global.SessionService.current();
      return s ? s.username : null;
    } catch (e) { return null; }
  }
  function isTarget() { return username() === TARGET; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function qa(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  /* bungkus anak inline <tr> menjadi sel <td> sah, mempertahankan urutan */
  function normalizeRow(tr) {
    if (!tr || tr.dataset.simAlign === '1') return false;
    const nodes = [].slice.call(tr.childNodes);
    if (!nodes.length) return false;
    const alreadyValid = nodes.every((n) =>
      (n.nodeType === 1 && (n.tagName === 'TD' || n.tagName === 'TH')) ||
      (n.nodeType === 3 && !n.textContent.trim()));
    if (alreadyValid) { tr.dataset.simAlign = '1'; return false; }
    const cells = [];
    nodes.forEach((n) => {
      if (n.nodeType === 3) {
        if (n.textContent.trim()) cells.push(esc(n.textContent));
      } else if (n.nodeType === 1) {
        cells.push(n.outerHTML);
      }
    });
    if (!cells.length) return false;
    tr.innerHTML = cells.map((c) => '<td>' + c + '</td>').join('');
    tr.dataset.simAlign = '1';
    return true;
  }

  function sweep() {
    if (!isTarget()) return;
    const tbody = document.querySelector('#hist-body .tbl tbody');
    if (!tbody) return;
    qa('tr[data-simtx]', tbody).forEach(normalizeRow);
  }

  function init() {
    if (!isTarget()) return; /* akun lain: pasif total */
    sweep();
    let t = null;
    try {
      const mo = new MutationObserver(() => {
        if (t) return;
        t = setTimeout(() => { t = null; sweep(); }, 40);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* noop */ }
    setInterval(sweep, 450); /* cadangan ringan */
  }

  global.HistoryRowFixer = { normalizeRow, sweep };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
