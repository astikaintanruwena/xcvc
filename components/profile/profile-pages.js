/* ============================================================
   AUREX — Account, identity & partner pages
   Profile / Security / Devices / Notifications / Documents /
   KYC / Activity Log / Settings / API / VIP / Affiliate /
   Referral / Reports
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const D = () => global.Dom;
  const MD = () => global.MarketData;

  /* ------------------------------ Profile ------------------------------ */
  function profile(root, ctx) {
    const u = ctx.user;
    const t = global.DashData.totals(u.username);
    root.innerHTML =
      W().pageHead({ icon: 'user', title: 'Account Profile', crumb: 'Account', sub: 'Identity & institutional registration details' }) +
      '<div class="panel glow-edge" data-reveal>' +
        '<div class="profile-hero">' +
          D().initialsAvatar(u.name, 84, 'avatar-xl') +
          '<div class="ph-meta" style="flex:1;min-width:240px">' +
            '<h2>' + u.name + ' ' + D().icon('verified', 20) + '</h2>' +
            '<div style="color:var(--text-3);font-size:12.5px;margin-top:3px">UID ' + u.id + ' · ' + u.country + ' · Member since ' + u.joined + '</div>' +
            '<div class="badges">' +
              '<span class="badge gold">' + D().icon('crown', 11) + ' ' + u.tier + '</span>' +
              '<span class="badge up">' + D().icon('verified', 11) + ' Verified</span>' +
              '<span class="badge blue">' + D().icon('building', 11) + ' ' + u.member + '</span>' +
              (u.role === 'admin' ? '<span class="badge violet">' + D().icon('shield', 11) + ' Administrator</span>' : '') +
              '<span class="badge neutral">' + D().icon('globe', 11) + ' KYC Level 3 — Institutional</span>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:right">' +
            '<div class="stat-label">Portfolio Value</div>' +
            '<div class="wh-total grad-gold-text" style="font-size:30px" data-count="' + t.grand + '" data-format="usd2">' + F().usd(t.grand, 2) + '</div>' +
            '<div style="color:var(--text-3);font-size:11.5px;margin-top:5px">≈ ' + F().idr(Math.round(t.grand * 15850)) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2 mt" data-reveal>' +
      W().panel({
        title: 'Identity Information', icon: 'idcard', sub: 'Displayed masked for your protection',
        body:
          kvRow('Legal Name', u.name, true) +
          kvRow('Account ID', u.id, false) +
          kvRow('Registered Email', u.email, false) +
          kvRow('Mobile Number', u.phone, false) +
          kvRow('Residential Address', u.address, false) +
          kvRow('National ID (KTP)', u.nationalId, false) +
          kvRow('Tax ID (NPWP)', u.taxId, false) +
          kvRow('Primary Settlement Bank', (global.AUREX_PROFILE_OVERRIDES && global.AUREX_PROFILE_OVERRIDES[u.username] ? global.AUREX_PROFILE_OVERRIDES[u.username].bankAccount : '••••') || '••••', false) +
          kvRow('Citizenship', u.country, false) +
          kvRow('Registration', u.joined + ' · Tier ' + u.tierLevel + ' account', false)
      }) +
      '<div>' +
      W().panel({
        title: 'Account Tier', icon: 'crown', iconTone: 'gold',
        body:
          '<div style="text-align:center;padding:8px 0 4px">' +
          '<div style="width:86px;height:86px;margin:0 auto;border-radius:24px;background:linear-gradient(140deg,rgba(227,193,92,.2),rgba(227,193,92,.04));border:1px solid rgba(227,193,92,.4);display:flex;align-items:center;justify-content:center;color:var(--gold);box-shadow:0 0 40px rgba(227,193,92,.15)">' + D().icon('crown', 40) + '</div>' +
          '<div style="font-family:var(--font-display);font-weight:800;font-size:21px;margin-top:13px" class="grad-gold-text">' + u.tier + '</div>' +
          '<div style="color:var(--text-3);font-size:12px;margin-top:4px">' + u.member + ' · Trading privileges Level ' + u.tierLevel + '</div></div>' +
          '<div class="divider"></div>' +
          '<div class="kv"><span class="k">Spot Fee (Maker / Taker)</span><span class="v up">0.008% / 0.012%</span></div>' +
          '<div class="kv"><span class="k">Futures Fee (Maker / Taker)</span><span class="v up">0.002% / 0.004%</span></div>' +
          '<div class="kv"><span class="k">Daily Withdrawal Cap</span><span class="v">Rp 5,000,000,000</span></div>' +
          '<div class="kv"><span class="k">API Rate Limit</span><span class="v">14,000 req/min</span></div>' +
          '<div class="kv"><span class="k">Dedicated Desk</span><span class="v gold">Institutional 24/7</span></div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Account Standing', icon: 'shield',
        body:
          '<div class="kv"><span class="k">KYC Verification</span><span class="v up">' + D().icon('check', 13) + ' Institutional — fully approved</span></div>' +
          '<div class="kv"><span class="k">AML Screening</span><span class="v up">' + D().icon('check', 13) + ' Clear · reviewed ' + F().date(Date.now() - 86400000 * 30) + '</span></div>' +
          '<div class="kv"><span class="k">Jurisdiction</span><span class="v">Indonesia · BAPPEBTI compliant entity</span></div>' +
          '<div class="kv"><span class="k">Restrictions</span><span class="v up">None — full access</span></div>'
      }) + '</div></div></div>';
    function kvRow(k, v, strong) {
      return '<div class="kv"><span class="k">' + k + '</span><span class="v" style="' + (strong ? '' : 'font-family:var(--font-mono);font-size:12px') + '">' + v + '</span></div>';
    }
    global.AurexPages.bindCommon(root);
  }

  /* ------------------------------ Security ------------------------------ */
  function security(root, ctx) {
    const sec = global.StorageService.get('sec', { ga: true, phishing: true, whitelist: true, sms: false, passkey: true });
    function row(ico, tone, title, desc, key, extra) {
      const on = sec[key];
      return '<div style="display:flex;align-items:center;gap:14px;padding:15px 2px;border-bottom:1px solid var(--line)">' +
        '<div class="stat-icon ' + tone + '" style="width:40px;height:40px">' + D().icon(ico, 18) + '</div>' +
        '<div style="flex:1;min-width:180px"><b style="font-size:13.5px;display:flex;align-items:center;gap:8px">' + title +
        (on ? '<span class="badge up">' + D().icon('check', 10) + ' Active' : '<span class="badge neutral">Inactive') + '</span></b>' +
        '<div style="color:var(--text-3);font-size:11.5px;margin-top:2px">' + desc + '</div></div>' +
        '<label class="switch"><input type="checkbox" data-sec="' + key + '" ' + (on ? 'checked' : '') + '><span class="track"></span><span class="knob"></span></label></div>';
    }
    root.innerHTML =
      W().pageHead({ icon: 'shield', title: 'Security Center', crumb: 'Account', sub: 'Zero-compromise protection stack · all controls applied instantly' }) +
      '<div class="grid-2" data-reveal>' +
      W().panel({
        title: 'Authentication Controls', icon: 'fingerprint',
        body:
          row('key', '', 'Authenticator App (TOTP)', 'Google Authenticator / Authy · bound ' + F().date(Date.now() - 86400000 * 320), 'ga') +
          row('fingerprint', 'blue', 'Passkey / Biometric', 'Face ID & Touch ID enrolled for sign-in', 'passkey') +
          row('mail', 'violet', 'Anti-Phishing Code', 'Every genuine AUREX email carries code <b class="mono">AX·' + (ctx.user.role === 'admin' ? 'RUWENA' : 'ARFNDA') + '·26</b>', 'phishing') +
          row('phone', 'gold', 'SMS Verification', 'Optional second channel to ' + ctx.user.phone, 'sms') +
          row('lock', 'blue', 'Withdrawal Whitelist', 'Only pre-approved addresses & accounts allowed', 'whitelist')
      }) +
      '<div>' +
      W().panel({
        title: 'Security Score', icon: 'gauge', glow: true,
        body:
          '<div style="text-align:center;padding:6px 0">' +
          '<div class="vip-ring" style="width:132px;height:132px"><svg width="132" height="132" viewBox="0 0 132 132">' +
          '<circle cx="66" cy="66" r="57" stroke="rgba(148,163,184,.12)" stroke-width="10" fill="none"/>' +
          '<circle cx="66" cy="66" r="57" stroke="url(#secG)" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="358.1" stroke-dashoffset="3.6"/>' +
          '<defs><linearGradient id="secG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16e0a1"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs></svg>' +
          '<div class="vr-center"><b>99</b><span>Excellent</span></div></div>' +
          '<div style="color:var(--text-3);font-size:12px;margin-top:12px">Top 0.2% security posture across AUREX accounts</div></div>' +
          '<div class="kv" style="margin-top:8px"><span class="k">Last Password Change</span><span class="v">' + F().date(Date.now() - 86400000 * 84) + '</span></div>' +
          '<div class="kv"><span class="k">Last Security Audit</span><span class="v up">' + F().date(Date.now() - 86400000 * 6) + ' · clean</span></div>' +
          '<div class="kv"><span class="k">Risk Engine</span><span class="v up">' + D().icon('check', 12) + ' Always-on anomaly detection</span></div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Password', icon: 'lock',
        body:
          '<div class="field"><label>Current Password</label><div class="control"><input type="password" placeholder="••••••••••"></div></div>' +
          '<div class="field"><label>New Password</label><div class="control"><input type="password" id="pw-new" placeholder="Min. 12 characters"></div></div>' +
          '<div class="field"><label>Confirm New Password</label><div class="control"><input type="password" id="pw-conf" placeholder="Repeat new password"></div></div>' +
          '<button class="btn btn-primary btn-block ripple" id="pw-submit">' + D().icon('shield', 14) + ' Update Password</button>'
      }) + '</div></div></div>';

    root.addEventListener('change', (e) => {
      const t = e.target.closest('[data-sec]');
      if (!t) return;
      sec[t.dataset.sec] = t.checked;
      global.StorageService.set('sec', sec);
      global.Toast.info((t.checked ? 'Fitur keamanan diaktifkan.' : 'Fitur keamanan dinonaktifkan.') + ' Perubahan diterapkan ke seluruh sesi.', 'Security');
    });
    root.querySelector('#pw-submit').addEventListener('click', function () {
      const a = root.querySelector('#pw-new').value;
      const b = root.querySelector('#pw-conf').value;
      if (a.length < 12) { global.Toast.error('Password baru minimal 12 karakter.'); return; }
      if (a !== b) { global.Toast.error('Konfirmasi password tidak sama.'); return; }
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> Encrypting…';
      setTimeout(() => {
        this.disabled = false;
        this.innerHTML = D().icon('shield', 14) + ' Update Password';
        global.Toast.success('Password berhasil diperbarui. Sesi lain telah ditandatangani-keluar.', 'Security');
      }, 1100);
    });
  }

  /* ------------------------------ Devices ------------------------------ */
  function devices(root, ctx) {
    let list = global.DashData.logins(ctx.user.username, 8);
    const revoked = global.StorageService.get('dev.revoked', []);
    root.innerHTML =
      W().pageHead({
        icon: 'monitor', title: 'Device Management', crumb: 'Account',
        sub: 'Every signed-in device and recent login session',
        actions: '<button class="btn btn-danger btn-sm ripple" id="dev-revoke-all">' + D().icon('close', 13) + ' Revoke All Others</button>'
      }) +
      '<div class="panel" data-reveal id="dev-panel"></div>';

    function render() {
      root.querySelector('#dev-panel').innerHTML =
        '<div class="dev-row" style="border-bottom:1px solid var(--line-strong)">' +
        '<div class="dev-ic" style="background:rgba(22,224,161,.1);color:var(--emerald)">' + D().icon('monitor', 18) + '</div>' +
        '<div style="flex:1"><b style="display:flex;align-items:center;gap:8px">This Device — ' + (navigator.platform || 'Web Client').split(' ')[0] +
        ' <span class="badge up">' + D().icon('check', 10) + ' Current Session</span></b>' +
        '<div style="color:var(--text-3);font-size:11.5px;margin-top:2px">Jakarta, Indonesia · 103.148.••.•• · ' + F().dateTime(Date.now()) + '</div></div>' +
        '<span class="badge blue">Trusted</span></div>' +
        list.slice(1).map((d, i) => {
          const isRevoked = revoked.includes(i);
          return '<div class="dev-row" style="' + (isRevoked ? 'opacity:.45' : '') + '">' +
          '<div class="dev-ic">' + D().icon(d.icon === 'phone' ? 'phone' : 'monitor', 17) + '</div>' +
          '<div style="flex:1"><b>' + d.device + '</b>' +
          '<div style="color:var(--text-3);font-size:11.5px;margin-top:2px">' + d.location + ' · ' + d.ip + ' · ' + F().dateTime(d.at) + '</div></div>' +
          (isRevoked
            ? '<span class="badge danger">Revoked</span>'
            : '<button class="btn btn-ghost btn-xs" data-revoke="' + i + '">Revoke</button>') + '</div>';
        }).join('');
      root.querySelectorAll('[data-revoke]').forEach((b) => b.addEventListener('click', () => {
        revoked.push(parseInt(b.dataset.revoke, 10));
        global.StorageService.set('dev.revoked', revoked);
        global.Toast.success('Sesi perangkat ditandatangani-keluar secara permanen.', 'Devices');
        render();
      }));
    }
    root.querySelector('#dev-revoke-all').addEventListener('click', function () {
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span>';
      setTimeout(() => {
        for (let i = 0; i < 7; i++) if (!revoked.includes(i)) revoked.push(i);
        global.StorageService.set('dev.revoked', revoked);
        global.Toast.success('Semua sesi lain telah dicabut.', 'Devices');
        render();
        this.disabled = false;
        this.innerHTML = D().icon('close', 13) + ' Revoke All Others';
      }, 900);
    });
    render();
  }

  /* ------------------------------ Notifications ------------------------------ */
  function notifications(root, ctx) {
    const feed = global.Realtime.Feed.items;
    const prefs = global.StorageService.get('notif.pref', { trade: true, deposit: true, withdraw: true, news: true, vip: true, reward: true });
    root.innerHTML =
      W().pageHead({ icon: 'bell', title: 'Notifications', crumb: 'Account', sub: 'Global activity stream & your alert preferences' }) +
      '<div class="grid-23" data-reveal>' +
      W().panel({
        title: 'Live Activity Stream', icon: 'pulse',
        actions: '<button class="btn btn-ghost btn-xs ripple" id="nt-read">Mark all read</button>',
        body: '<div id="nt-feed" style="max-height:560px;overflow-y:auto;margin:0 -8px">' +
          (feed.length ? feed.map((i) =>
            '<div class="pop-item ' + (i.unread ? 'unread' : '') + '">' +
            '<div class="p-ic">' + D().icon(i.icon || 'info', 15) + '</div>' +
            '<div style="flex:1"><div class="p-txt"><b>' + D().escapeHtml(i.title) + '</b>' + D().escapeHtml(i.message) + '</div>' +
            '<div class="p-time">' + F().timeAgo(i.at) + '</div></div></div>'
          ).join('') : W().empty('Waiting for network activity…')) + '</div>'
      }) +
      W().panel({
        title: 'Preferences', icon: 'cog',
        body: Object.keys(prefs).map((k) =>
          '<div class="kv"><span class="k" style="text-transform:capitalize">' + D().icon(k === 'vip' ? 'crown' : k, 13) + ' ' + k + ' alerts</span>' +
          '<label class="switch"><input type="checkbox" data-pref="' + k + '" ' + (prefs[k] ? 'checked' : '') + '><span class="track"></span><span class="knob"></span></label></div>'
        ).join('') +
        '<div class="divider"></div>' +
        '<button class="btn btn-ghost btn-block ripple" id="nt-test">' + D().icon('bolt', 14) + ' Send Test Notification</button>'
      }) + '</div>';

    root.querySelector('#nt-read').addEventListener('click', () => {
      global.Realtime.Feed.markAllRead();
      root.querySelectorAll('.pop-item').forEach((n) => n.classList.remove('unread'));
      global.Toast.success('Semua notifikasi ditandai telah dibaca.');
    });
    root.addEventListener('change', (e) => {
      const p = e.target.closest('[data-pref]');
      if (!p) return;
      prefs[p.dataset.pref] = p.checked;
      global.StorageService.set('notif.pref', prefs);
    });
    root.querySelector('#nt-test').addEventListener('click', () => {
      global.Toast.info('Test notification delivered across this device, mobile app & email.', 'System');
    });
    function onFeed(item) {
      const body = root.querySelector('#nt-feed');
      if (!body) return;
      const empty = body.querySelector('.empty-state');
      if (empty) empty.remove();
      body.insertAdjacentHTML('afterbegin',
        '<div class="pop-item unread">' +
        '<div class="p-ic">' + D().icon(item.icon || 'info', 15) + '</div>' +
        '<div style="flex:1"><div class="p-txt"><b>' + D().escapeHtml(item.title) + '</b>' + D().escapeHtml(item.message) + '</div>' +
        '<div class="p-time">just now</div></div></div>');
    }
    document.addEventListener('aurex:feed', onFeed);
    ctx.onCleanup(() => document.removeEventListener('aurex:feed', onFeed));
  }

  /* ------------------------------ Documents ------------------------------ */
  function documents(root, ctx) {
    const u = ctx.user;
    const docs = [
      { name: 'Identity Card (KTP)', ref: u.nationalId, status: 'Verified', at: Date.now() - 86400000 * 2800, icon: 'idcard' },
      { name: 'Passport', ref: 'B•••••' + u.nationalId.slice(-4).replace(/•/g, '4'), status: 'Verified', at: Date.now() - 86400000 * 2200, icon: 'globe' },
      { name: 'Proof of Address — Utility', ref: 'Jakarta Selatan, ' + F().date(Date.now() - 86400000 * 60), status: 'Verified', at: Date.now() - 86400000 * 60, icon: 'doc' },
      { name: 'Bank Statement (3 months)', ref: (global.AUREX_PROFILE_OVERRIDES[u.username] || {}).bankAccount || '••••', status: 'Verified', at: Date.now() - 86400000 * 44, icon: 'bank' },
      { name: 'Source of Funds Declaration', ref: 'Institutional trading revenue — audited', status: 'Verified', at: Date.now() - 86400000 * 380, icon: 'shield' },
      { name: 'Tax Identification (NPWP)', ref: u.taxId, status: 'Verified', at: Date.now() - 86400000 * 2600, icon: 'doc' }
    ];
    root.innerHTML =
      W().pageHead({
        icon: 'doc', title: 'Documents', crumb: 'Account',
        sub: 'Compliance vault · AES-256 encrypted storage',
        actions: '<button class="btn btn-primary btn-sm ripple" id="doc-upload">' + D().icon('plus', 14) + ' Upload Document</button>'
      }) +
      '<div class="grid-3" data-reveal>' +
      docs.map((d) => W().panel({
        body:
          '<div style="display:flex;align-items:center;gap:13px">' +
          '<div class="stat-icon' + (d.status === 'Verified' ? '' : ' gold') + '" style="width:42px;height:42px">' + D().icon(d.icon, 19) + '</div>' +
          '<div style="flex:1;min-width:0"><b style="font-size:13.5px;display:block">' + d.name + '</b>' +
          '<div class="mono" style="color:var(--text-3);font-size:11px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + d.ref + '</div></div></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">' +
          '<div><span class="badge up">' + D().icon('check', 10) + ' ' + d.status + '</span>' +
          '<div style="color:var(--text-3);font-size:10.5px;margin-top:6px">Reviewed ' + F().date(d.at) + '</div></div>' +
          '<div style="display:flex;gap:6px"><button class="icon-btn" style="width:32px;height:32px" data-tip="View">' + D().icon('eye', 14) + '</button>' +
          '<button class="icon-btn" style="width:32px;height:32px" data-tip="Download PDF">' + D().icon('download', 14) + '</button></div></div>'
      })).join('') + '</div>';
    root.querySelector('#doc-upload').addEventListener('click', () => {
      global.Toast.info('Vault upload terenkripsi end-to-end. Dokumen direview compliance dalam 1×24 jam.', 'Documents');
    });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-tip="Download PDF"]')) global.Toast.success('Dokumen diunduh dengan watermarked audit trail.', 'Documents');
      if (e.target.closest('[data-tip="View"]')) global.Toast.info('Viewer aman — dokumen dibuka ter-mask untuk perlindungan identitas.', 'Documents');
    });
  }

  /* ------------------------------ KYC Status ------------------------------ */
  function kyc(root, ctx) {
    const steps = [
      ['Email & Phone', 'Verified · ' + F().date(Date.now() - 86400000 * 3100)],
      ['Basic Identity', 'Verified · KTP + selfie liveness'],
      ['Address Proof', 'Verified · utility document'],
      ['Financial Profile', 'Verified · source of funds'],
      ['Institutional DD', 'Approved · enhanced due diligence']
    ];
    root.innerHTML =
      W().pageHead({ icon: 'idcard', title: 'Verification Status', crumb: 'Account', sub: 'Multi-tier identity verification pipeline' }) +
      '<div class="grid-23" data-reveal>' +
      W().panel({
        title: 'Verification Journey', icon: 'verified', glow: true,
        body:
          '<div class="step-flow">' +
          steps.map((s, i) =>
            '<div class="step-node done"><div class="sn-dot">' + D().icon('check', 14) + '</div><b>' + s[0] + '</b><small>' + s[1] + '</small></div>'
          ).join('') + '</div>' +
          '<div class="divider"></div>' +
          '<div style="display:flex;align-items:center;gap:14px;padding:8px 4px">' +
          '<div style="width:52px;height:52px;border-radius:15px;background:linear-gradient(140deg,rgba(22,224,161,.16),rgba(22,224,161,.04));border:1px solid rgba(22,224,161,.4);display:flex;align-items:center;justify-content:center;color:var(--emerald)">' + D().icon('verified', 26) + '</div>' +
          '<div><b style="font-size:16px">Level 3 — Institutional Verified</b>' +
          '<div style="color:var(--text-3);font-size:12px;margin-top:2px">Full platform privileges unlocked · unlimited fiat & crypto corridors · reviewed by Compliance Team Asia</div></div></div>'
      }) +
      W().panel({
        title: 'Account Privileges', icon: 'crown', iconTone: 'gold',
        body:
          '<div class="kv"><span class="k">Daily Fiat Withdrawal</span><span class="v">Rp 5,000,000,000</span></div>' +
          '<div class="kv"><span class="k">Daily Crypto Withdrawal</span><span class="v">4,000,000 USDT</span></div>' +
          '<div class="kv"><span class="k">Leverage Access</span><span class="v up">125x Futures · 10x Margin</span></div>' +
          '<div class="kv"><span class="k">OTC Desk</span><span class="v gold">' + D().icon('check', 12) + ' Institutional priority</span></div>' +
          '<div class="kv"><span class="k">Launchpad Entitlement</span><span class="v gold">4x allocation</span></div>' +
          '<div class="kv"><span class="k">API Rate</span><span class="v">14,000 req/min · FIX gateway</span></div>' +
          '<div class="kv"><span class="k">Card Program</span><span class="v">AUREX Black Metal — invited</span></div>'
      }) + '</div>';
  }

  /* ------------------------------ Activity Log ------------------------------ */
  function activity(root, ctx) {
    const rows = global.DashData.logins(ctx.user.username, 18);
    root.innerHTML =
      W().pageHead({ icon: 'fingerprint', title: 'Activity Log', crumb: 'Account', sub: 'Immutable account access journal · synced with risk engine' }) +
      '<div class="panel" data-reveal>' +
      W().table(
        [{ label: 'Timestamp' }, { label: 'Event' }, { label: 'Device' }, { label: 'Location' }, { label: 'IP Address' }, { label: 'Result', cls: 'center' }],
        rows.map((r, i) => ({
          cells: [
            '<span class="mono" style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
            '<span style="display:inline-flex;align-items:center;gap:8px">' + D().icon(i === 0 ? 'check' : 'fingerprint', 13) + ' <b>' + (i === 0 ? 'Session Active' : 'Sign-in') + '</b></span>',
            r.device,
            r.location,
            '<span class="mono" style="font-size:11.5px">' + r.ip + '</span>',
            i === 0 ? '<span class="badge up"><span class="status-dot"></span> Live</span>' : W().txStatus(r.status === 'Success' ? 'Completed' : 'Reviewing')
          ]
        }))
      ) + '</div>';
  }

  /* ------------------------------ Settings ------------------------------ */
  function settings(root, ctx) {
    const accents = [
      ['emerald', 'Emerald', '#16e0a1'], ['blue', 'Electric Blue', '#38bdf8'],
      ['gold', 'Sovereign Gold', '#e3c15c'], ['violet', 'Cyber Violet', '#9f8bff']
    ];
    const cur = global.StorageService.get('ui.accent', 'emerald');
    root.innerHTML =
      W().pageHead({ icon: 'cog', title: 'Settings', crumb: 'Account', sub: 'Workspace personalization — applied instantly across sessions' }) +
      '<div class="grid-2" data-reveal>' +
      W().panel({
        title: 'Interface Accent', icon: 'spark',
        body:
          '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px">' +
          accents.map(([id, label, color]) =>
            '<div class="method-card ' + (cur === id ? 'selected' : '') + '" data-accent="' + id + '">' +
            '<div class="m-logo" style="background:linear-gradient(160deg,' + color + ',' + W().shade(color, -46) + ')">' + D().icon('spark', 16) + '</div>' +
            '<div class="m-name">' + label + '</div><div class="m-sub">Theme accent</div></div>'
          ).join('') + '</div>' +
          '<div class="kv" style="margin-top:14px"><span class="k">Reduce Animations</span>' +
          '<label class="switch"><input type="checkbox" id="set-anim" ' + (global.StorageService.get('ui.noAnim', false) ? 'checked' : '') + '><span class="track"></span><span class="knob"></span></label></div>' +
          '<div class="kv"><span class="k">Compact Sidebar (desktop)</span>' +
          '<label class="switch"><input type="checkbox" id="set-side" ' + (global.StorageService.get('ui.collapsed', false) ? 'checked' : '') + '><span class="track"></span><span class="knob"></span></label></div>'
      }) +
      W().panel({
        title: 'Regional & Language', icon: 'globe',
        body:
          '<div class="field"><label>Display Language</label><div class="control"><select id="set-lang">' +
          ['Bahasa Indonesia', 'English (Global)', 'English (UK)', '日本語', '한국어', '中文 (简体)', '繁體中文', 'ภาษาไทย', 'Tiếng Việt'].map((l) => '<option>' + l + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Base Currency</label><div class="control"><select id="set-cur">' +
          ['USD — US Dollar', 'IDR — Indonesian Rupiah', 'USDT — Tether', 'BTC — Bitcoin'].map((l) => '<option>' + l + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Timezone</label><div class="control"><select>' +
          ['Asia/Jakarta (GMT+7)', 'Asia/Makassar (GMT+8)', 'Asia/Jayapura (GMT+9)', 'Asia/Singapore (GMT+8)', 'Asia/Tokyo (GMT+9)', 'UTC'].map((l) => '<option>' + l + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Session Timeout</label><div class="control"><select>' +
          ['12 hours (recommended)', '24 hours', '7 days — trusted device', '1 hour — high security'].map((l) => '<option>' + l + '</option>').join('') + '</select></div></div>' +
          '<button class="btn btn-primary btn-block ripple" id="set-save">' + D().icon('check', 14) + ' Save Preferences</button>'
      }) + '</div>';

    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-accent]');
      if (a) {
        const id = a.dataset.accent;
        document.documentElement.setAttribute('data-accent', id);
        global.StorageService.set('ui.accent', id);
        root.querySelectorAll('[data-accent]').forEach((x) => x.classList.remove('selected'));
        a.classList.add('selected');
        global.Toast.info('Accent theme updated ke ' + a.querySelector('.m-name').textContent + '.', 'Appearance');
      }
    });
    root.querySelector('#set-anim').addEventListener('change', (e) => {
      global.StorageService.set('ui.noAnim', e.target.checked);
      document.body.classList.toggle('no-anim', e.target.checked);
    });
    root.querySelector('#set-side').addEventListener('change', (e) => {
      global.StorageService.set('ui.collapsed', e.target.checked);
      document.querySelector('.app').classList.toggle('collapsed', e.target.checked);
    });
    root.querySelector('#set-save').addEventListener('click', () => {
      global.Toast.success('Preferensi disimpan dan diterapkan ke seluruh perangkat Anda.', 'Settings');
    });
  }

  /* ------------------------------ API Management ------------------------------ */
  function api(root, ctx) {
    let keys = global.StorageService.get('api.keys', [
      { id: 'ak_live_9H3Kd2', label: 'Institutional Trading Engine', perms: ['Spot', 'Futures', 'Read'], created: Date.now() - 86400000 * 62, ip: '103.148.••.••/24' },
      { id: 'ak_live_4Fn81P', label: 'Analytics Read-Only Feed', perms: ['Read'], created: Date.now() - 86400000 * 240, ip: 'Restricted · office CIDR' },
      { id: 'ak_live_2MzT0q', label: 'FIX Gateway Session', perms: ['Spot', 'Margin', 'Withdraw'], created: Date.now() - 86400000 * 590, ip: '103.148.••.••' }
    ]);

    function render() {
      root.innerHTML =
        W().pageHead({
          icon: 'terminal', title: 'API Management', crumb: 'Intelligence',
          sub: 'REST v3 · WebSocket · FIX 4.4 gateways for institutional integration',
          actions: '<button class="btn btn-primary btn-sm ripple" id="api-create">' + D().icon('plus', 14) + ' Create API Key</button>'
        }) +
        '<div class="stat-grid" data-reveal>' +
          W().statCard({ label: 'API Calls (24h)', icon: 'terminal', raw: 14862480, value: '14,862,480', format: 'num', delta: '<span class="badge up">99.99%</span> success rate · 8ms p50' }) +
          W().statCard({ label: 'Active Keys', icon: 'key', iconTone: 'blue', raw: keys.length, value: String(keys.length), format: 'num', count: false, delta: 'Limit 10 keys per account' }) +
          W().statCard({ label: 'Rate Limit', icon: 'gauge', iconTone: 'gold', raw: 14000, value: '14,000/min', format: 'num', delta: '<span class="badge gold">' + ctx.user.tier + '</span> tier allocation' }) +
          W().statCard({ label: 'WebSocket Channels', icon: 'pulse', iconTone: 'violet', raw: 6, value: '6 streams', format: 'num', count: false, delta: 'Market, User, Funding, Liquidation' }) +
        '</div>' +
        '<div class="mt" data-reveal id="api-keys">' +
        keys.map((k, i) => W().panel({
          body:
            '<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
            '<div class="stat-icon blue" style="width:42px;height:42px">' + D().icon('key', 18) + '</div>' +
            '<div style="flex:1;min-width:240px">' +
            '<b style="font-size:14.5px">' + D().escapeHtml(k.label) + '</b>' +
            '<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">' +
            '<span class="control mono" style="flex:none;padding:6px 12px;font-size:11.5px;cursor:default">' + k.id + '••••••••••••' + '</span>' +
            '<button class="icon-btn" style="width:30px;height:30px" data-copy="' + k.id + '" data-tip="Copy Key ID">' + D().icon('copy', 13) + '</button></div>' +
            '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' +
            k.perms.map((p) => '<span class="badge ' + (p === 'Read' ? 'blue' : p === 'Withdraw' ? 'gold' : 'up') + '">' + p + '</span>').join('') +
            '<span class="badge neutral">' + D().icon('lock', 10) + ' ' + k.ip + '</span></div>' +
            '<div style="color:var(--text-3);font-size:11px;margin-top:9px">Created ' + F().date(k.created) + ' · Last used ' + (i === 0 ? 'just now' : i + 'h ago') + '</div></div>' +
            '<div style="display:flex;gap:8px">' +
            '<button class="btn btn-ghost btn-xs ripple" data-doc="1">Docs</button>' +
            '<button class="btn btn-danger btn-xs ripple" data-del="' + i + '">' + D().icon('close', 12) + ' Revoke</button></div></div>'
        })).join('') + '</div>';

      root.querySelector('#api-create').addEventListener('click', function () {
        const id = 'ak_live_' + Math.random().toString(36).slice(2, 8).replace(/[^a-zA-Z0-9]/g, 'x');
        keys.unshift({ id, label: 'New Integration Key', perms: ['Read'], created: Date.now(), ip: 'Unrestricted — set CIDR' });
        global.StorageService.set('api.keys', keys);
        global.Toast.success('API key baru dibuat. Secret key ditampilkan hanya sekali — simpan dengan aman.', 'API');
        render();
      });
      root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
        keys.splice(parseInt(b.dataset.del, 10), 1);
        global.StorageService.set('api.keys', keys);
        global.Toast.error('API key dicabut. Semua sesi menggunakan key ini dihentikan.', 'API');
        render();
      }));
      root.querySelectorAll('[data-doc]').forEach((b) => b.addEventListener('click', () => {
        global.Toast.info('Dokumentasi: docs.aurex.exchange/api/v3 · REST, WebSocket & FIX reference tersedia offline di vault dokumentasi.', 'Developers');
      }));
      root.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
        try { navigator.clipboard.writeText(b.dataset.copy); } catch (e) {}
        global.Toast.success('Key ID disalin ke clipboard.');
      }));
    }
    render();
  }

  /* ------------------------------ VIP ------------------------------ */
  function vip(root, ctx) {
    const tiers = [
      { name: 'Bronze', req: '$0', fee: '0.10%', wd: 'Rp 200JT', ico: 'medal', col: '#c98d5a' },
      { name: 'Silver', req: '$10K', fee: '0.08%', wd: 'Rp 500JT', ico: 'medal', col: '#cfd8ea' },
      { name: 'Gold', req: '$100K', fee: '0.05%', wd: 'Rp 1M', ico: 'crown', col: '#e3c15c' },
      { name: 'Platinum', req: '$1M', fee: '0.03%', wd: 'Rp 2.5M', ico: 'crown', col: '#9db4ff' },
      { name: 'Diamond', req: '$5M', fee: '0.015%', wd: 'Rp 5M', ico: 'gem', col: '#67e8f9' },
      { name: 'Black', req: '$50M+ Invite', fee: '0.008%', wd: 'Unlimited', ico: 'crown', col: '#9f8bff' }
    ];
    const isDiamond = ctx.user.tierLevel >= 9;
    root.innerHTML =
      W().pageHead({ icon: 'crown', title: 'VIP Program', crumb: 'Rewards', sub: 'Tiered privileges for institutional and high-volume members' }) +
      '<div class="panel glow-edge" data-reveal>' +
      '<div style="display:flex;align-items:center;gap:26px;flex-wrap:wrap">' +
      '<div class="vip-ring"><svg width="148" height="148" viewBox="0 0 148 148">' +
      '<circle cx="74" cy="74" r="64" stroke="rgba(148,163,184,.12)" stroke-width="11" fill="none"/>' +
      '<circle cx="74" cy="74" r="64" stroke="url(#vipG)" stroke-width="11" fill="none" stroke-linecap="round" stroke-dasharray="402.1" stroke-dashoffset="' + (isDiamond ? 402.1 * 0.06 : 402.1 * 0.32) + '"/>' +
      '<defs><linearGradient id="vipG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d98b"/><stop offset=".5" stop-color="#e3c15c"/><stop offset="1" stop-color="#9f8bff"/></linearGradient></defs></svg>' +
      '<div class="vr-center"><b>' + (isDiamond ? '94%' : '68%') + '</b><span>To ' + (isDiamond ? 'Black' : 'Diamond') + '</span></div></div>' +
      '<div style="flex:1;min-width:260px">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="badge gold" style="font-size:13px;padding:8px 16px">' + D().icon('crown', 14) + ' ' + ctx.user.tier + '</span>' +
      '<span class="badge up">' + D().icon('verified', 11) + ' ' + ctx.user.member + '</span></div>' +
      '<div style="color:var(--text-2);font-size:13px;margin-top:12px;line-height:1.7">' +
      'Trailing 30-day volume <b class="mono grad-num" style="font-size:15px">' + F().usd(ctx.user.role === 'admin' ? 148_620_000 : 4_820_000, 0) + '</b> · ' +
      'AUM entitlement <b class="mono grad-num" style="font-size:15px">' + F().usd(ctx.user.role === 'admin' ? 40e6 : 1.1e6, 0) + '</b><br>' +
      '<span style="color:var(--text-3);font-size:12px">' + (isDiamond ? 'Butuh $2.4M volume lagi untuk nominasi VIP Black — undangan tahunan.' : 'Target volume berikutnya untuk Diamond tier.') + '</span></div>' +
      '<div class="progress gold" style="margin-top:12px"><i style="width:' + (isDiamond ? 94 : 68) + '%"></i></div></div></div></div>' +
      '<div class="mt" data-reveal><div class="tier-ladder">' +
      tiers.map((t) => {
        const current = ctx.user.tier === 'VIP ' + t.name;
        return '<div class="tier-card ' + (current ? 'current' : '') + '">' +
        '<div class="t-ic" style="background:' + t.col + '22;color:' + t.col + ';border:1px solid ' + t.col + '44">' + D().icon(t.ico, 19) + '</div>' +
        '<b style="color:' + t.col + '">' + t.name + '</b>' +
        '<small>' + t.req + ' 30d vol</small>' +
        '<div style="font-size:10.5px;color:var(--text-3);margin-top:7px;line-height:1.6">Fee ' + t.fee + '<br>Withdraw ' + t.wd + '/day</div>' +
        (current ? '<div style="margin-top:8px"><span class="badge gold" style="font-size:9.5px">YOUR TIER</span></div>' : '') + '</div>';
      }).join('') + '</div></div>' +
      '<div class="grid-3 mt" data-reveal>' +
      W().panel({ title: 'Diamond Privileges', icon: 'gem', body: vipBenefits(['Institutional maker/taker rebates', 'OTC desk priority (T+0)', 'Dedicated relationship manager', 'Quarterly private market briefing', 'Airdrop multiplier 2.5x', 'Fiat corridor zero fee']) }) +
      W().panel({ title: 'Concierge Services', icon: 'headset', body: vipBenefits(['24/7 priority line < 30s response', 'Lending against portfolio 55% LTV', 'Custody with $400M insurance', 'Family office reporting suite', 'Governance voting weight 10x', 'Event invitations — Davos, Token2049']) }) +
      W().panel({ title: 'Fee Schedule', icon: 'doc', body:
        '<div class="kv"><span class="k">Spot (Maker/Taker)</span><span class="v up">0.008% / 0.012%</span></div>' +
        '<div class="kv"><span class="k">Futures</span><span class="v up">0.002% / 0.004%</span></div>' +
        '<div class="kv"><span class="k">Options</span><span class="v up">0.02% · capped 12.5%</span></div>' +
        '<div class="kv"><span class="k">Withdraw IDR</span><span class="v up">Free up to Rp 500JT/day</span></div>' +
        '<div class="kv"><span class="k">Fiat Deposit</span><span class="v up">Free — all banks</span></div>'
      }) + '</div>';
    function vipBenefits(list) {
      return list.map((b) =>
        '<div style="display:flex;gap:10px;align-items:flex-start;padding:8.5px 0;border-bottom:1px solid var(--line);font-size:12.5px">' +
        '<span style="color:var(--gold);margin-top:1px">' + D().icon('check', 13) + '</span><span style="color:var(--text-2)">' + b + '</span></div>'
      ).join('');
    }
  }

  /* ------------------------------ Affiliate / Referral ------------------------------ */
  function partner(root, ctx, kind) {
    const isAff = kind === 'affiliate';
    const code = ctx.user.role === 'admin' ? 'RUWENA-ELITE' : 'ARFNDA-07';
    const refs = global.DashData.referrals(ctx.user.username, isAff ? 14 : 9);
    const totalComm = refs.reduce((s, r) => s + r.commission, 0);
    const totalVol = refs.reduce((s, r) => s + r.vol, 0);
    root.innerHTML =
      W().pageHead({
        icon: isAff ? 'share' : 'link', title: isAff ? 'Affiliate Program' : 'Referral Program', crumb: 'Rewards',
        sub: isAff ? 'Partner-grade commission engine · up to 45% revenue share' : 'Invite traders — earn 25% of their fees forever'
      }) +
      '<div class="panel glow-edge" data-reveal>' +
      '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:280px">' +
      '<div class="stat-label">Your ' + (isAff ? 'Partner' : 'Referral') + ' Code</div>' +
      '<div class="control mono" style="margin-top:9px;font-size:15px;letter-spacing:.08em;cursor:default"><input readonly value="' + code + '">' +
      '<button class="trail-btn" id="cp-code">' + D().icon('copy', 16) + '</button></div>' +
      '<div class="control mono" style="margin-top:9px;font-size:11.5px;cursor:default"><input readonly value="https://aurex.exchange/r/' + code.toLowerCase() + '">' +
      '<button class="trail-btn" id="cp-link">' + D().icon('copy', 15) + '</button></div></div>' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap">' +
      statBox(isAff ? 'Total Partners' : 'Total Invited', refs.length, 'people') +
      statBox('Network Volume', F().compact(totalVol * (isAff ? 14 : 4), true), 'chart') +
      statBox('Lifetime Earnings', F().usd(totalComm * (isAff ? 14 : 4), 0), 'gift', 'up') +
      '</div></div></div>' +
      (isAff
        ? '<div class="grid-23 mt" data-reveal>' +
          W().panel({
            title: 'Commission Stream', icon: 'chart', sub: 'Accrued daily · settled 00:00 UTC',
            body: '<div class="chart-frame"><canvas id="aff-line" style="height:210px"></canvas></div>'
          }) +
          W().panel({
            title: 'Commission Tiers', icon: 'crown', iconTone: 'gold',
            body:
              '<div class="kv"><span class="k">Associate — 10+ traders</span><span class="v">28%</span></div>' +
              '<div class="kv"><span class="k">Partner — 50+ / $5M vol</span><span class="v up">35%</span></div>' +
              '<div class="kv"><span class="k">Senior Partner — 200+ / $25M</span><span class="v up">40%</span></div>' +
              '<div class="kv"><span class="k">Principal — institutional</span><span class="v gold">45% + bonus pool</span></div>' +
              '<div class="kv"><span class="k">Your tier</span><span class="v gold">' + (ctx.user.role === 'admin' ? 'Principal — 45%' : 'Associate — 28%') + '</span></div>'
          }) + '</div>' : '') +
      '<div class="mt" data-reveal>' + W().panel({
        title: isAff ? 'Partner Network' : 'Invited Traders', icon: 'people',
        body: W().table(
          [{ label: 'Joined' }, { label: 'Trader' }, { label: 'Region' }, { label: 'Tier', cls: 'center' }, { label: '30d Volume', cls: 'num' }, { label: 'Commission', cls: 'num' }, { label: 'Status', cls: 'center' }],
          refs.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().date(r.at) + '</span>',
              '<div style="display:flex;align-items:center;gap:9px">' + D().initialsAvatar(r.name, 28) + '<b>' + r.name + '</b></div>',
              r.country,
              '<span class="badge neutral">' + r.tier + '</span>',
              '<span class="mono">' + F().usd(r.vol, 0) + '</span>',
              '<b class="mono up">' + F().usd(r.commission, 2) + '</b>',
              W().txStatus(r.status)
            ]
          }))
        )
      }) + '</div>';

    function statBox(label, value, ico, tone) {
      return '<div style="min-width:140px;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:rgba(13,19,34,.5)">' +
        '<div style="display:flex;align-items:center;gap:7px;color:var(--text-3);font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em">' + D().icon(ico, 13) + ' ' + label + '</div>' +
        '<div class="' + (tone || '') + '" style="font-family:var(--font-display);font-weight:800;font-size:19px;margin-top:6px">' + value + '</div></div>';
    }
    function copyVal(sel, msg) {
      const el = root.querySelector(sel);
      if (!el) return;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const input = el.parentElement.querySelector('input');
        try { navigator.clipboard.writeText(input.value); } catch (er) {}
        global.Toast.success(msg);
      });
    }
    copyVal('#cp-code', 'Kode ' + (isAff ? 'partner' : 'referral') + ' disalin ke clipboard.');
    copyVal('#cp-link', 'Link undangan disalin ke clipboard.');

    const cv = root.querySelector('#aff-line');
    if (cv) {
      const rnd = MD().rng(55);
      const data = []; let v = 400;
      for (let i = 0; i < 30; i++) { v += rnd() * 260; data.push(v); }
      global.Charts.LineChart(cv, data, { color: '#e3c15c', axis: true });
    }
  }

  /* ------------------------------ Reports ------------------------------ */
  function reports(root, ctx) {
    const t = global.DashData.totals(ctx.user.username);
    const rs = [
      { name: 'Annual Statement 2026 (YTD)', desc: 'Full audited activity statement dengan realized PnL, fee, dan reward', size: '4.2 MB', icon: 'doc', type: 'pnl' },
      { name: 'Tax Realization Report', desc: 'Format siap untuk SPT tahunan — realized gains per pairing IDR', size: '1.8 MB', icon: 'doc', type: 'tax' },
      { name: 'Transaction Audit Trail', desc: 'Immutable ledger semua transaksi 12 bulan dengan tx hash', size: '9.6 MB', icon: 'shield', type: 'audit' },
      { name: 'Compliance Pack (AML/KYC)', desc: 'Bundel dokumen untuk bank atau auditor eksternal', size: '12.4 MB', icon: 'verified', type: 'kyc' },
      { name: 'Monthly PnL — Juli 2026', desc: 'Breakdown harian venue-by-venue & fee tier', size: '920 KB', icon: 'chart', type: 'month' },
      { name: 'Custody & PoR Attestation', desc: 'Merkle-tree inclusion proof saldo Anda di Proof of Reserves', size: '220 KB', icon: 'lock', type: 'por' }
    ];
    root.innerHTML =
      W().pageHead({ icon: 'doc', title: 'Reports & Statements', crumb: 'Intelligence', sub: 'Audited reporting suite — generated on demand, cryptographically watermarked' }) +
      '<div class="grid-23" data-reveal>' +
      W().panel({
        title: 'Net Worth Statement', icon: 'pie', glow: true,
        body:
          '<div class="chart-frame"><canvas id="rp-line" style="height:180px"></canvas></div>' +
          '<div class="grid-3 mt">' +
          rstat('Net Asset Value', F().usd(t.grand, 2), 'up') +
          rstat('Realized PnL (YTD)', F().usd(ctx.user.role === 'admin' ? 8_420_000 : 186_000, 0), 'up') +
          rstat('Fees Paid (YTD)', F().usd(ctx.user.role === 'admin' ? 482_000 : 12_400, 0), 'down') +
          '</div>'
      }) +
      W().panel({
        title: 'Generation Settings', icon: 'cog',
        body:
          '<div class="field"><label>Period</label><div class="control"><select>' + ['Year to Date 2026', 'Juli 2026', 'Q2 2026', 'Full Year 2025', 'Custom Range'].map((o) => '<option>' + o + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Format</label><div class="control"><select>' + ['PDF — formatted statement', 'CSV — raw transactions', 'JSON — machine readable'].map((o) => '<option>' + o + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Include Sections</label><div class="control"><select>' + ['All — trades, transfers, rewards', 'Trading only', 'Transfers only', 'Rewards & staking only'].map((o) => '<option>' + o + '</option>').join('') + '</select></div></div>' +
          '<button class="btn btn-primary btn-block ripple" id="rp-gen">' + D().icon('bolt', 15) + ' Generate Custom Report</button>'
      }) + '</div>' +
      '<div class="mt" data-reveal><div class="grid-3">' +
      rs.map((r) => W().panel({
        body:
          '<div style="display:flex;gap:13px;align-items:center">' +
          '<div class="stat-icon blue" style="width:42px;height:42px">' + D().icon(r.icon, 19) + '</div>' +
          '<div><b style="font-size:13.5px">' + r.name + '</b><div style="color:var(--text-3);font-size:11px;margin-top:2px">' + r.size + ' · PDF</div></div></div>' +
          '<p style="color:var(--text-2);font-size:12px;margin:13px 0;min-height:50px">' + r.desc + '</p>' +
          '<button class="btn btn-ghost btn-sm btn-block ripple" data-report="' + r.name + '">' + D().icon('download', 14) + ' Generate & Download</button>'
      })).join('') + '</div></div>';

    function rstat(l, v, tone) {
      return '<div style="padding:12px;border:1px solid var(--line);border-radius:12px;text-align:center"><div style="font-size:10px;color:var(--text-3);font-weight:700;text-transform:uppercase">' + l + '</div><div class="' + tone + '" style="font-weight:800;font-size:15px;margin-top:4px">' + v + '</div></div>';
    }
    const cv = root.querySelector('#rp-line');
    if (cv) {
      const rnd = MD().rng(2026);
      const data = []; let v = t.grand / 1e6 * 0.82;
      for (let i = 0; i < 26; i++) { v *= 1 + (rnd() - 0.42) * 0.02; data.push(v); }
      global.Charts.LineChart(cv, data, { color: '#9f8bff', axis: true });
    }
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-report]') || e.target.closest('#rp-gen');
      if (!b) return;
      b.disabled = true;
      const old = b.innerHTML;
      b.innerHTML = '<span class="spinner"></span> Generating…';
      setTimeout(() => {
        b.disabled = false;
        b.innerHTML = old;
        global.Toast.success('Laporan digenerate & terkirim ke ' + ctx.user.email + '. File terenkripsi tersedia di vault dokumen.', 'Reports');
      }, 1600);
    });
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, {
    profile, security, devices, notifications, documents, kyc, activity, settings, api, vip, reports,
    affiliate: (root, ctx) => partner(root, ctx, 'affiliate'),
    referral: (root, ctx) => partner(root, ctx, 'referral')
  });
})(window);
