/* ============================================================
   AUREX — System pages: Status / Support / Help
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const D = () => global.Dom;
  const MD = () => global.MarketData;

  /* ------------------------------ System Status ------------------------------ */
  function status(root, ctx) {
    const services = [
      ['Matching Engine Core', 99.998, '2.1ms'],
      ['Spot Trading Gateway', 100.0, '3.4ms'],
      ['Futures & Derivatives', 99.994, '2.8ms'],
      ['Fiat Banking Rails (IDR)', 99.99, '41s'],
      ['Crypto Deposit Scanner', 99.997, '1 block'],
      ['Withdrawal Pipeline', 99.992, '3.1 min'],
      ['WebSocket Market Data', 100.0, '6ms'],
      ['Custody / Cold Storage Ops', 100.0, '—'],
      ['Mobile API (iOS / Android)', 99.98, '9ms'],
      ['KYC & Compliance Services', 99.95, '240ms']
    ];
    function uptimeBars() {
      const rnd = MD().rng(99);
      return '<div style="display:grid;grid-template-columns:repeat(30,1fr);gap:2.5px">' +
        Array.from({ length: 30 }).map((_, i) => {
          const ok = rnd() > 0.018;
          return '<div style="height:22px;border-radius:3px;background:' + (ok ? 'rgba(22,224,161,.75)' : 'var(--gold)') + ';opacity:' + (0.45 + rnd() * 0.5) + '" data-tip="Day ' + (i + 1) + ': ' + (ok ? 'Operational' : 'Degraded 12m') + '"></div>';
        }).join('') + '</div>';
    }
    root.innerHTML =
      W().pageHead({
        icon: 'server', title: 'System Status', crumb: 'System',
        sub: 'Public infrastructure telemetry · refreshed every 30 seconds',
        actions: '<span class="badge up" style="padding:8px 15px;font-size:12.5px"><span class="status-dot"></span> All Systems Operational</span>'
      }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Uptime 90 days', icon: 'server', raw: 99.996, value: '99.996%', format: 'num', count: false, tone: 'up', delta: '4h 12m cumulative maintenance' }) +
        W().statCard({ label: 'Matching Latency p50', icon: 'bolt', iconTone: 'blue', raw: 2.4, value: '2.4 ms', format: 'dec1', delta: 'p99 7.8ms · co-located Jakarta, SG, HK' }) +
        W().statCard({ label: 'Current TPS', icon: 'pulse', iconTone: 'violet', raw: 4862, value: '4,862', format: 'num', delta: 'Capacity headroom 84%' }) +
        W().statCard({ label: 'Last Incident', icon: 'check', iconTone: 'gold', raw: 46, value: '46 days ago', format: 'num', delta: 'Resolved in 9 minutes · full RCA published' }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      services.map(([name, up, lat]) => W().panel({
        body:
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">' +
          '<div><b style="font-size:13.5px">' + name + '</b>' +
          '<div style="color:var(--text-3);font-size:11px;margin-top:2px">30-day health timeline</div></div>' +
          '<div style="display:flex;gap:9px;align-items:center">' +
          (lat !== '—' ? '<span class="badge neutral">' + lat + '</span>' : '') +
          '<span class="badge up"><span class="status-dot"></span> ' + up.toFixed(3) + '%</span></div></div>' +
          uptimeBars()
      })).join('') + '</div>';
  }

  /* ------------------------------ Support Center ------------------------------ */
  function support(root, ctx) {
    root.innerHTML =
      W().pageHead({ icon: 'headset', title: 'Support Center', crumb: 'System', sub: 'Priority assistance — average first response under 38 seconds for ' + ctx.user.tier }) +
      '<div class="grid-3" data-reveal>' +
      contactCard('headset', 'Live Chat 24/7', 'Median response ' + (ctx.user.role === 'admin' ? '8s' : '38s') + ' · Bahasa & English', 'chat', 'blue') +
      contactCard('crown', 'VIP Concierge Line', 'Direct line to institutional desk & relationship manager', 'vip', 'gold') +
      contactCard('mail', 'Email Desk', 'support@aurex.exchange · SLA ' + (ctx.user.role === 'admin' ? '15 min' : '2 hours'), 'mail', 'violet') +
      '</div>' +
      '<div class="grid-23 mt" data-reveal>' +
      W().panel({
        title: 'Open a Ticket', icon: 'doc', glow: true,
        body:
          '<div class="grid-2">' +
          '<div class="field"><label>Subject</label><div class="control"><input id="sp-sub" placeholder="Ringkasan kendala…"></div></div>' +
          '<div class="field"><label>Category</label><div class="control"><select id="sp-cat">' +
          ['Deposit / Withdrawal', 'Trading & Orders', 'Account Security', 'KYC & Compliance', 'API / Technical', 'OTC Desk', 'Lainnya'].map((o) => '<option>' + o + '</option>').join('') + '</select></div></div>' +
          '</div>' +
          '<div class="field"><label>Description</label><div class="control" style="align-items:flex-start"><textarea id="sp-desc" rows="5" placeholder="Jelaskan detail kendala Anda — sertakan ref/txid bila ada. Tim kami merespons dalam bahasa Indonesia atau Inggris."></textarea></div></div>' +
          '<div class="field"><label>Attachment (optional)</label><div class="control"><input placeholder="screenshot.png / receipt.pdf"><button class="trail-btn">' + D().icon('plus', 16) + '</button></div></div>' +
          '<button class="btn btn-primary btn-lg ripple" id="sp-send">' + D().icon('send', 15) + ' Submit Priority Ticket</button>'
      }) +
      '<div>' + W().panel({
        title: 'Your Tickets', icon: 'list',
        body:
          '<div class="kv"><span class="k"><span class="badge blue" style="margin-right:8px">#AX-88214</span>Futures position display</span><span class="v"><span class="badge up">Resolved</span></span></div>' +
          '<div class="kv"><span class="k"><span class="badge blue" style="margin-right:8px">#AX-87102</span>Fiat deposit inquiry (BCA)</span><span class="v"><span class="badge up">Resolved</span></span></div>' +
          '<div class="kv"><span class="k"><span class="badge blue" style="margin-right:8px">#AX-85420</span>API latency optimization</span><span class="v"><span class="badge up">Resolved</span></span></div>' +
          '<div class="kv"><span class="k"><span class="badge blue" style="margin-right:8px">#AX-84311</span>VIP tier review request</span><span class="v"><span class="badge gold">With RM</span></span></div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Quick Channels', icon: 'globe',
        body:
          '<div class="kv"><span class="k">Telegram — Indonesia</span><span class="v">@AUREX_ID_Official</span></div>' +
          '<div class="kv"><span class="k">X / Twitter</span><span class="v">@AUREXexchange</span></div>' +
          '<div class="kv"><span class="k">Anti-phishing verify</span><span class="v gold">verify.aurex.exchange</span></div>' +
          '<div class="kv"><span class="k">Emergency lockdown</span><span class="v down">freeze@aurex.exchange</span></div>'
      }) + '</div>' +
      '</div></div>';

    function contactCard(ico, title, desc, id, tone) {
      return W().panel({
        body:
          '<div style="text-align:center;padding:8px 0">' +
          '<div class="stat-icon ' + tone + '" style="width:52px;height:52px;margin:0 auto;border-radius:15px">' + D().icon(ico, 23) + '</div>' +
          '<b style="display:block;margin-top:13px;font-size:14.5px">' + title + '</b>' +
          '<div style="color:var(--text-3);font-size:12px;margin:7px 0 14px;min-height:36px">' + desc + '</div>' +
          '<button class="btn btn-ghost btn-sm btn-block ripple" data-contact="' + id + '">' + D().icon('arrowrt', 13) + ' Connect</button></div>'
      });
    }
    root.querySelector('#sp-send').addEventListener('click', function () {
      const sub = root.querySelector('#sp-sub').value.trim();
      if (sub.length < 6) { global.Toast.error('Silakan isi subjek tiket minimal 6 karakter.'); return; }
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> Mengirim…';
      setTimeout(() => {
        this.disabled = false;
        this.innerHTML = D().icon('send', 15) + ' Submit Priority Ticket';
        root.querySelector('#sp-sub').value = '';
        root.querySelector('#sp-desc').value = '';
        global.Toast.success('Tiket #AX-' + Math.floor(88000 + Math.random() * 9000) + ' dibuat. Notifikasi respons dikirim ke ' + ctx.user.email + '.', 'Support');
      }, 1300);
    });
    root.addEventListener('click', (e) => {
      const c = e.target.closest('[data-contact]');
      if (!c) return;
      const id = c.dataset.contact;
      if (id === 'chat') global.Toast.info('Live chat di-conect ke agent on-duty. Posisi antrian: 0 (VIP priority).', 'Live Chat');
      else if (id === 'vip') global.Toast.info('Concierge lining panggilan — relationship manager Anda akan menghubungi dalam 2 menit.', 'VIP Desk');
      else global.Toast.info('Draft email siapkan — respons dalam SLA ' + (ctx.user.role === 'admin' ? '15 menit' : '2 jam') + '.', 'Email');
    });
  }

  /* ------------------------------ Help Center ------------------------------ */
  function help(root, ctx) {
    const faqs = [
      ['Bagaimana cara deposit Rupiah ke AUREX?', 'Buka Wallet → Deposit → pilih bank (BCA, Mandiri, BRI, BNI, dan 20+ lainnya) → transfer ke Virtual Account yang tertera. Sistem mengkredit otomatis dalam ±1 menit, 24/7 termasuk hari libur, tanpa biaya.'],
      ['Berapa lama proses penarikan IDR?', 'Rata-rata 3 menit ke semua bank besar. Penarikan di atas Rp 500JT melewati security review tambahan ±15 menit oleh tim risk operations.'],
      ['Apakah aset saya diasuransikan?', 'Ya. 96.4% aset berada di cold storage multi-sig 7-of-10 dengan cakupan asuransi $400 juta. Proof of Reserves diaudit setiap 12 hari dengan rasio 100.8%.'],
      ['Bagaimana mengaktifkan 2FA?', 'Security Center → Authenticator App → scan QR dengan Google Authenticator/Authy → masukkan kode 6 digit. Kami merekomendasikan menonaktifkan SMS sebagai kanal utama.'],
      ['Apa perbedaan Spot, Margin, dan Futures?', 'Spot adalah jual-beli aset langsung. Margin memakai dana pinjaman hingga 10x dengan collateral spot. Futures adalah kontrak perpetual hingga 125x dengan mekanisme funding setiap 8 jam.'],
      ['Bagaimana cara naik VIP tier?', 'Tier dihitung otomatis dari rolling 30-day volume dan AUM. Menu VIP menampilkan progress realtime — Bronze hingga Black dengan undangan khusus.'],
      ['Apakah AUREX teregulasi di Indonesia?', 'Entitas Indonesia beroperasi di bawah kerangka perizinan perdagangan aset kripto BAPPEBTI dan menjalankan audit kepatuhan berkala, termasuk AML/KYC penuh.'],
      ['Bagaimana menghubungi OTC Desk untuk order besar?', 'Menu OTC tersedia untuk tiket di atas $100K. Klik "Request Private Quote" — desk institusi Asia merespons dalam 15 menit dengan executable quote T+0.']
    ];
    root.innerHTML =
      W().pageHead({ icon: 'help', title: 'Help Center', crumb: 'System', sub: 'Knowledge base · 480+ articles · updated weekly' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Articles', icon: 'doc', raw: 486, value: '486', format: 'num', delta: 'Bahasa Indonesia & English' }) +
        W().statCard({ label: 'Video Tutorials', icon: 'monitor', iconTone: 'blue', raw: 84, value: '84', format: 'num', delta: 'Trading, security, API' }) +
        W().statCard({ label: 'Community', icon: 'people', iconTone: 'violet', raw: 218400, value: '218K', format: 'compact', delta: 'Telegram ID · 94% helpful rating' }) +
        W().statCard({ label: 'Academy Progress', icon: 'medal', iconTone: 'gold', raw: 68, value: '68%', format: 'num', count: false, delta: 'Level: Advanced Derivatives' }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'Frequently Asked', icon: 'help',
        body: faqs.map((f, i) =>
          '<div class="acc-item' + (i === 0 ? ' open' : '') + '"><div class="acc-head">' + f[0] + D().icon('chevright', 15) + '</div>' +
          '<div class="acc-body"><p>' + f[1] + '</p></div></div>'
        ).join('')
      }) + '</div>';
    root.addEventListener('click', (e) => {
      const head = e.target.closest('.acc-head');
      if (head) {
        const item = head.parentElement;
        const was = item.classList.contains('open');
        root.querySelectorAll('.acc-item').forEach((x) => x.classList.remove('open'));
        if (!was) item.classList.add('open');
      }
    });
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, { status, support, help });
})(window);
