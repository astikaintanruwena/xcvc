/* ============================================================
   AUREX — Wallet suite
   Wallet / Assets / Deposit / Withdraw / Transfer / History /
   Orders / Open Orders / Portfolio
   ============================================================ */
(function (global) {
  'use strict';

  const W = () => global.Widgets;
  const F = () => global.Format;
  const D = () => global.Dom;
  const MD = () => global.MarketData;

  const walletTab = (current) =>
    '<div class="wtab">' +
    ['wallet|Wallet Overview', 'assets|Assets', 'history|History', 'orders|Orders', 'open-orders|Open Orders']
      .map((s) => {
        const [id, label] = s.split('|');
        return '<span class="chip ' + (id === current ? 'active' : '') + '" data-go="' + id + '">' + label + '</span>';
      }).join('') + '</div>';

  function heroBalance(ctx, actId) {
    const t = global.DashData.totals(ctx.user.username);
    return '<section class="panel wallet-hero glow-edge" data-reveal><div class="wh-bg"></div>' +
      '<div style="position:relative;display:flex;gap:26px;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
      '<div>' +
        '<div style="display:flex;align-items:center;gap:10px;color:var(--text-3);font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase">' +
          'Estimated Total Balance <button class="trail-btn" style="background:none;border:none;color:var(--text-3);cursor:pointer" id="wh-eye">' + D().icon('eye', 15) + '</button></div>' +
        '<div class="wh-total" id="wh-total" data-count="' + t.grand + '" data-format="usd2">' + F().usd(t.grand, 2) + '</div>' +
        '<div style="display:flex;gap:16px;margin-top:8px;flex-wrap:wrap;color:var(--text-2);font-size:12.5px">' +
          '<span>≈ ' + F().idr(Math.round(t.grand * 15850)) + '</span>' +
          '<span class="badge up">+2.84% 24h</span>' +
          '<span class="badge gold">' + D().icon('crown', 11) + ' ' + ctx.user.tier + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="wh-actions">' +
        '<button class="btn btn-primary ripple" data-go="deposit">' + D().icon('deposit', 15) + ' Deposit</button>' +
        '<button class="btn btn-ghost ripple" data-go="withdraw">' + D().icon('withdraw', 15) + ' Withdraw</button>' +
        '<button class="btn btn-ghost ripple" data-go="transfer">' + D().icon('swap', 15) + ' Transfer</button>' +
        '<button class="btn btn-ghost ripple" data-go="history">' + D().icon('history', 15) + ' History</button>' +
      '</div>' +
      '</div></section>';
  }

  /* ------------------------------ Wallet ------------------------------ */
  function wallet(root, ctx) {
    const wallets = global.DashData.wallets(ctx.user.username);
    const hold = global.DashData.holdings(ctx.user.username);
    const fiat = global.DashData.totals(ctx.user.username).fiat;

    root.innerHTML =
      W().pageHead({ icon: 'wallet', title: 'Wallet', crumb: 'Finance', sub: 'Consolidated multi-wallet infrastructure · cold storage covered by $400M insurance fund' }) +
      walletTab('wallet') +
      heroBalance(ctx) +

      '<div class="grid-3 mt" data-reveal>' +
        wallets.map((w) =>
          '<div class="panel stat-card ripple" data-go="' + (w.key === 'earn' ? 'earn' : 'assets') + '" style="cursor:pointer">' +
            '<div class="stat-top"><span class="stat-label">' + w.label + '</span>' +
            '<span class="stat-icon ' + w.tone + '">' + D().icon(w.icon, 17) + '</span></div>' +
            '<div class="stat-value" data-count="' + w.usd + '" data-format="usd2">' + F().usd(w.usd, 2) + '</div>' +
            '<div class="stat-delta">' + (w.pct * 100).toFixed(0) + '% of portfolio · ' + (w.key === 'cold' ? '<span class="badge blue">Multi-sig</span>' : w.key === 'earn' ? '<span class="badge gold">Earning</span>' : '<span class="badge neutral">Active</span>') + '</div>' +
            '<div class="progress" style="margin-top:12px"><i style="width:' + (w.pct * 100) + '%"></i></div>' +
          '</div>'
        ).join('') +
      '</div>' +

      '<div class="grid-23 mt" data-reveal>' +
        W().panel({
          title: 'Asset Balances', icon: 'boxes', sub: hold.length + ' digital assets · live valuation',
          actions: '<button class="btn btn-ghost btn-xs ripple" data-go="assets">Details ' + D().icon('arrowrt', 12) + '</button>',
          body: W().table(
            [{ label: 'Asset' }, { label: 'Balance', cls: 'num' }, { label: 'Value', cls: 'num' }, { label: '24h', cls: 'num' }, { label: '', cls: 'num' }],
            hold.slice(0, 9).map((h) => ({
              cells: [
                W().coinCell(h.sym),
                '<span class="mono">' + fmtQty(h.qty) + '</span>',
                '<b class="mono">' + F().usd(h.usd, 2) + '</b>',
                '<span data-live-chg="' + h.sym + '" class="' + (h.chg >= 0 ? 'up' : 'down') + '">' + F().pct(h.chg) + '</span>',
                '<button class="btn btn-ghost btn-xs" data-trade-go="' + h.sym + '">Trade</button>'
              ]
            }))
          )
        }) +
        '<div>' +
          W().panel({
            title: 'Fiat Balances', icon: 'bank', iconTone: 'gold',
            body:
              fiRow('USD', 'US Dollar', fiat.USD, '$', '#26a17b') +
              fiRow('IDR', 'Indonesian Rupiah', fiat.IDR, 'Rp', '#e3c15c', true) +
              '<div class="divider"></div>' +
              '<button class="btn btn-gold btn-block ripple" data-go="deposit">' + D().icon('deposit', 14) + ' Add Fiat Funds</button>'
          }) +
          '<div class="mt">' + W().panel({
            title: 'Security Posture', icon: 'shield',
            body:
              secRow('Cold Storage Coverage', '96.4% assets', 'up') +
              secRow('Multi-signature Vaults', '7-of-10', 'up') +
              secRow('Insurance Fund', '$400,000,000', 'gold') +
              secRow('Proof of Reserves', '100.8% ratio', 'up') +
              secRow('Last Audit (Merkle)', F().date(Date.now() - 86400000 * 12), 'neutral')
          }) + '</div>'
        '</div>' +
      '</div>';

    wire(root, ctx);
  }

  function fiRow(sym, name, bal, sign, color, isIdr) {
    return '<div style="display:flex;align-items:center;gap:12px;padding:11px 0">' +
      '<div class="coin-logo" style="width:34px;height:34px;background:linear-gradient(160deg,' + color + ',' + W().shade(color, -40) + ')">' + sign + '</div>' +
      '<div style="flex:1"><div style="font-weight:700;font-size:13px">' + sym + ' <span style="color:var(--text-3);font-weight:500;font-size:11px">' + name + '</span></div>' +
      '<div style="color:var(--text-3);font-size:11px">Withdrawable</div></div>' +
      '<div style="text-align:right"><b class="mono">' + (isIdr ? F().idr(bal) : F().usd(bal, 2)) + '</b></div></div>';
  }

  function secRow(k, v, tone) {
    return '<div class="kv"><span class="k">' + k + '</span><span class="v ' + tone + '">' + v + '</span></div>';
  }

  function fmtQty(q) {
    if (q >= 1e9) return (q / 1e9).toFixed(2) + 'B';
    if (q >= 1e6) return (q / 1e6).toFixed(2) + 'M';
    if (q >= 1000) return q.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return q % 1 ? q.toFixed(q < 1 ? 6 : 4) : String(q);
  }

  function wire(root, ctx) {
    /* eye toggle */
    const eye = root.querySelector('#wh-eye');
    if (eye) {
      eye.addEventListener('click', (e) => {
        e.stopPropagation();
        const total = root.querySelector('#wh-total');
        const hidden = global.StorageService.get('bal.hidden', false);
        global.StorageService.set('bal.hidden', !hidden);
        total.textContent = !hidden ? '••••••••' : F().usd(parseFloat(total.dataset.count), 2);
        eye.innerHTML = D().icon(!hidden ? 'eyeoff' : 'eye', 15);
      });
      if (global.StorageService.get('bal.hidden', false)) {
        root.querySelector('#wh-total').textContent = '••••••••';
        eye.innerHTML = D().icon('eyeoff', 15);
      }
    }
    global.AurexPages.bindCommon(root);
  }

  /* ------------------------------ Assets ------------------------------ */
  function assets(root, ctx) {
    const hold = global.DashData.holdings(ctx.user.username);
    root.innerHTML =
      W().pageHead({ icon: 'boxes', title: 'Assets', crumb: 'Finance', sub: hold.length + ' positions · consolidated across all wallets' }) +
      walletTab('assets') +
      '<div class="panel" data-reveal>' +
      '<div class="control" style="max-width:370px;margin-bottom:16px">' + D().icon('search', 15) + '<input id="ast-q" placeholder="Filter assets…"></div>' +
      '<div id="ast-tbl">' +
      W().table(
        [
          { label: 'Asset' }, { label: 'Total', cls: 'num' }, { label: 'Available', cls: 'num' },
          { label: 'In Orders', cls: 'num' }, { label: 'Price', cls: 'num' }, { label: 'Valuation (USD)', cls: 'num' },
          { label: '24h', cls: 'num' }, { label: 'Action', cls: 'num' }
        ],
        hold.map((h) => ({
          cells: [
            W().coinCell(h.sym),
            '<b class="mono">' + fmtQty(h.qty) + '</b>',
            '<span class="mono">' + fmtQty(h.qty * 0.92) + '</span>',
            '<span class="mono" style="color:var(--text-3)">' + fmtQty(h.qty * 0.08) + '</span>',
            '<span class="mono" data-live-price="' + h.sym + '">' + F().price(h.price) + '</span>',
            '<b class="mono">' + F().usd(h.usd, 2) + '</b>',
            '<span data-live-chg="' + h.sym + '" class="' + (h.chg >= 0 ? 'up' : 'down') + '">' + F().pct(h.chg) + '</span>',
            '<button class="btn btn-ghost btn-xs" data-trade-go="' + h.sym + '">Trade</button> ' +
            '<button class="btn btn-ghost btn-xs" data-go="deposit">Deposit</button>'
          ]
        }))
      ) + '</div></div>';

    root.querySelector('#ast-q').addEventListener('input', function () {
      const q = this.value.toLowerCase();
      root.querySelectorAll('#ast-tbl tbody tr').forEach((tr) => {
        tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
    wire(root, ctx);
  }

  /* ------------------------------ Deposit ------------------------------ */
  function deposit(root, ctx) {
    const allBanks = MD().banks;
    const allWallets = MD().ewallets;
    root.innerHTML =
      W().pageHead({ icon: 'deposit', title: 'Deposit Funds', crumb: 'Finance', sub: 'Fund your account instantly via Indonesian banking network, QRIS, e-wallets or on-chain transfer' }) +
      '<div class="grid-23" data-reveal>' +
      '<div>' +
        W().panel({
          title: 'Choose Deposit Method', icon: 'bank',
          body:
            '<div class="wtab">' +
            '<span class="chip active" data-rail="bank">Bank Transfer (' + allBanks.length + ')</span>' +
            '<span class="chip" data-rail="ewallet">E-Wallet & QRIS (' + allWallets.length + ')</span>' +
            '<span class="chip" data-rail="crypto">Crypto</span>' +
            '</div>' +
            '<div class="method-grid" id="dep-methods"></div>'
        }) +
        '<div class="mt">' + W().panel({
          title: 'Deposit Instructions', icon: 'info',
          body:
            '<div id="dep-detail"></div>'
        }) + '</div>' +
      '</div>' +
      '<div>' + W().panel({
        title: 'Deposit Summary', icon: 'doc', glow: true,
        body:
          '<div class="kv"><span class="k">Selected Method</span><span class="v" id="sum-method">BCA</span></div>' +
          '<div class="kv"><span class="k">Currency</span><span class="v">IDR — Rupiah</span></div>' +
          '<div class="kv"><span class="k">Processing</span><span class="v up">Instant · 24/7</span></div>' +
          '<div class="kv"><span class="k">Fee</span><span class="v">Gratis (0 IDR)</span></div>' +
          '<div class="kv"><span class="k">Min / Max</span><span class="v">Rp 50,000 / Rp 2,000,000,000</span></div>' +
          '<div class="divider"></div>' +
          '<div class="field"><label>Amount (IDR)</label><div class="control"><input id="dep-amt" placeholder="0" inputmode="numeric"></div></div>' +
          '<div class="ord-summary"><span>Estimated Credit</span><b id="dep-credit">Rp 0</b></div>' +
          '<div class="ord-summary" style="margin-bottom:14px"><span>VIP Rate Improve</span><b class="up">+0.00% · Tier ' + ctx.user.tierLevel + '</b></div>' +
          '<button class="btn btn-primary btn-block btn-lg ripple" id="dep-submit">' + D().icon('deposit', 16) + ' Create Deposit Order</button>' +
          '<div style="display:flex;gap:8px;align-items:center;justify-content:center;margin-top:13px;color:var(--text-3);font-size:11.5px">' + D().icon('shield', 13) + ' Dana dilindungi segregated account & insurance fund</div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Recent Deposits', icon: 'history',
        body: '<div style="max-height:290px;overflow-y:auto;margin:0 -8px">' +
          global.DashData.deposits(ctx.user.username, 6).map((d) =>
            '<div class="pop-item" style="cursor:default"><div class="p-ic" style="background:rgba(22,224,161,.1);color:var(--up)">' + D().icon('deposit', 14) + '</div>' +
            '<div style="flex:1"><div class="p-txt"><b>' + d.amount + '</b>' + d.method + ' · ' + d.ref + '</div>' +
            '<div class="p-time">' + F().dateTime(d.at) + ' · ' + d.status + '</div></div>' + W().txStatus(d.status) + '</div>'
          ).join('') + '</div>'
      }) + '</div>' +
      '</div></div>';

    let method = { name: 'BCA', full: 'Bank Central Asia', color: '#005baa', tag: 'Instant · 24/7' };
    let rail = 'bank';

    function renderMethods() {
      const wrap = root.querySelector('#dep-methods');
      let list = rail === 'bank' ? allBanks : rail === 'ewallet' ? allWallets : [];
      if (rail === 'crypto') {
        wrap.innerHTML = cryptoMethods();
      } else {
        wrap.innerHTML = list.map((m) => W().methodCard(m, rail, m.name === method.name)).join('');
      }
    }

    function cryptoMethods() {
      return ['BTC', 'ETH', 'USDT', 'USDC', 'SOL', 'BNB', 'XRP', 'TON'].map((sym) => {
        const c = MD().coinBySym(sym);
        return '<div class="method-card ' + (method.name === sym ? 'selected' : '') + '" data-method="' + sym + '" data-group="crypto">' +
          W().coinLogo(sym, 40) +
          '<div class="m-name" style="margin-top:10px">' + sym + '</div>' +
          '<div class="m-sub">' + (c ? c.name : sym) + '</div>' +
          '<div class="m-fee"><span class="badge neutral">Network fee on-chain</span></div></div>';
      }).join('');
    }

    function renderDetail() {
      const el = root.querySelector('#dep-detail');
      if (MD().coinBySym(method.name)) {
        const addr = 'ax1' + method.name.toLowerCase() + Math.random().toString(36).slice(2, 8) + 'q' + Math.random().toString(36).slice(2, 10);
        el.innerHTML =
          '<div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">' +
          '<canvas id="dep-qr" width="148" height="148" style="border-radius:12px;border:1px solid var(--line-strong)"></canvas>' +
          '<div style="flex:1;min-width:220px">' +
          '<div style="font-size:12px;color:var(--text-3);margin-bottom:6px">' + method.name + ' Deposit Address · ' + MD().chains[0] + '</div>' +
          '<div class="control mono" style="font-size:12px"><input readonly value="' + addr + '"><button class="trail-btn" id="dep-copy">' + D().icon('copy', 15) + '</button></div>' +
          '<div class="ord-summary" style="margin-top:10px"><span>Min. confirmations</span><b>2 block · ±4 menit</b></div>' +
          '<div class="ord-summary"><span>Min. deposit</span><b>0.0001 ' + method.name + '</b></div></div></div>';
        global.Charts.drawPseudoQR(root.querySelector('#dep-qr'), addr);
        root.querySelector('#dep-copy').addEventListener('click', (e) => {
          e.stopPropagation();
          try { navigator.clipboard.writeText(addr); } catch (er) {}
          global.Toast.success('Alamat deposit ' + method.name + ' disalin ke clipboard.');
        });
      } else {
        const va = '8881 0' + String(Math.floor(1e7 + Math.random() * 8e7));
        el.innerHTML =
          '<div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">' +
          '<div class="m-logo" style="width:52px;height:52px;border-radius:14px;font-size:15px;background:linear-gradient(160deg,' + method.color + ',' + W().shade(method.color, -40) + ');color:' + (method.dark ? '#141414' : '#fff') + '">' + W().bankInitials(method.name) + '</div>' +
          '<div style="flex:1;min-width:240px">' +
          '<b style="font-size:15px">' + method.name + '</b> <span style="color:var(--text-3)">· ' + method.full + '</span>' +
          '<div class="control mono" style="margin-top:10px;font-size:14px"><input readonly value="' + va + '"><button class="trail-btn" id="dep-copy">' + D().icon('copy', 15) + '</button></div>' +
          '<div style="margin-top:10px;color:var(--text-3);font-size:12px;line-height:1.9">' +
          '1. Transfer ke Virtual Account di atas atas nama <b style="color:var(--text)">PT AURORA DIGITAL EXCHANGE</b>.<br>' +
          '2. Sistem mendeteksi otomatis dalam <b style="color:var(--up)">&lt; 1 menit · 24/7</b> (termasuk hari libur).<br>' +
          '3. Dana masuk ke Funding Wallet dan siap untuk trading.</div>' +
          '</div></div>';
        root.querySelector('#dep-copy').addEventListener('click', (e) => {
          e.stopPropagation();
          try { navigator.clipboard.writeText(va); } catch (er) {}
          global.Toast.success('Nomor Virtual Account disalin ke clipboard.');
        });
      }
      root.querySelector('#sum-method').textContent = method.name;
    }

    function updateCredit() {
      const amt = parseFloat((root.querySelector('#dep-amt').value || '').replace(/[^0-9]/g, '')) || 0;
      root.querySelector('#dep-credit').textContent = F().idr(amt);
    }
    root.querySelector('#dep-amt').addEventListener('input', updateCredit);

    root.querySelector('#dep-methods').addEventListener('click', (e) => {
      const c = e.target.closest('.method-card');
      if (!c) return;
      const list = rail === 'bank' ? allBanks : rail === 'ewallet' ? allWallets : null;
      method = list ? (list.find((x) => x.name === c.dataset.method) || method) : { name: c.dataset.method };
      renderMethods(); renderDetail();
    });
    root.querySelectorAll('[data-rail]').forEach((chip) => chip.addEventListener('click', () => {
      root.querySelectorAll('[data-rail]').forEach((x) => x.classList.remove('active'));
      chip.classList.add('active');
      rail = chip.dataset.rail;
      method = rail === 'bank' ? allBanks[0] : rail === 'ewallet' ? allWallets[0] : { name: 'BTC' };
      renderMethods(); renderDetail();
    }));

    root.querySelector('#dep-submit').addEventListener('click', function () {
      const btn = this;
      const amt = parseFloat((root.querySelector('#dep-amt').value || '').replace(/[^0-9]/g, '')) || 0;
      if (amt < 50000) {
        global.Toast.error('Minimal deposit Rp 50,000. Silakan periksa kembali jumlah Anda.');
        return;
      }
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Membuat order deposit…';
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = D().icon('deposit', 16) + ' Create Deposit Order';
        global.Toast.live('deposit', 'Deposit Order Dibuat',
          F().idr(amt) + ' via ' + method.name + ' · Selesaikan transfer — sistem mengkredit otomatis dalam ±1 menit.');
      }, 1200);
    });

    renderMethods(); renderDetail();
    wire(root, ctx);
  }

  /* ------------------------------ Withdraw ------------------------------ */
  function withdraw(root, ctx) {
    const allBanks = MD().banks;
    const allWallets = MD().ewallets;
    let step = 0;
    let method = allBanks[0];

    root.innerHTML =
      W().pageHead({ icon: 'withdraw', title: 'Withdraw Funds', crumb: 'Finance', sub: 'Withdraw to your verified bank accounts or external wallets · 2FA protected' }) +
      '<div class="grid-23" data-reveal>' +
      '<div>' +
      W().panel({
        title: 'Withdrawal Steps', icon: 'list',
        body:
          '<div class="step-flow" id="wd-steps">' +
          stepNode('Method', true, 0) + stepNode('Details', false, 1) + stepNode('Verify 2FA', false, 2) + stepNode('Done', false, 3) +
          '</div><div id="wd-stage" style="margin-top:18px"></div>'
      }) + '</div>' +
      '<div>' + W().panel({
        title: 'Withdrawal Limits', icon: 'gauge', glow: true,
        body:
          '<div class="kv"><span class="k">Level</span><span class="v gold">' + ctx.user.tier + '</span></div>' +
          '<div class="kv"><span class="k">Daily Limit</span><span class="v">Rp 5,000,000,000</span></div>' +
          '<div class="kv"><span class="k">Used Today</span><span class="v up">Rp 14,200,000 · 0.28%</span></div>' +
          '<div class="progress"><i style="width:4%"></i></div>' +
          '<div class="divider"></div>' +
          '<div class="kv"><span class="k">Fee</span><span class="v">Rp 5,000 per penarikan</span></div>' +
          '<div class="kv"><span class="k">Arrival</span><span class="v up">±3 menit rata-rata</span></div>' +
          '<div class="kv"><span class="k">Security</span><span class="v">' + D().icon('verified', 13) + ' Anti-phishing active</span></div>'
      }) +
      '<div class="mt">' + W().panel({
        title: 'Recent Withdrawals', icon: 'history',
        body: '<div style="max-height:280px;overflow-y:auto;margin:0 -8px">' +
          global.DashData.withdrawals(ctx.user.username, 5).map((d) =>
            '<div class="pop-item" style="cursor:default"><div class="p-ic" style="background:rgba(227,193,92,.1);color:var(--gold)">' + D().icon('withdraw', 14) + '</div>' +
            '<div style="flex:1"><div class="p-txt"><b>' + d.amount + '</b>' + d.method + ' · ' + d.ref + '</div>' +
            '<div class="p-time">' + F().dateTime(d.at) + '</div></div>' + W().txStatus(d.status) + '</div>'
          ).join('') + '</div>'
      }) + '</div>' +
      '</div></div>';

    function stepNode(label, done, i) {
      return '<div class="step-node ' + (done ? 'done' : '') + '" data-step="' + i + '">' +
        '<div class="sn-dot">' + (done ? D().icon('check', 15) : i + 1) + '</div><b>' + label + '</b></div>';
    }

    function paintSteps() {
      root.querySelectorAll('.step-node').forEach((n, i) => {
        n.classList.toggle('done', i < step || (i === 3 && step === 3));
        if (i < step) n.querySelector('.sn-dot').innerHTML = D().icon('check', 15);
        n.classList.toggle('active', i === step);
      });
    }

    function renderStage() {
      paintSteps();
      const el = root.querySelector('#wd-stage');
      if (step === 0) {
        el.innerHTML =
          '<div style="font-weight:700;margin-bottom:12px">Pilih tujuan penarikan:</div>' +
          '<div class="wtab"><span class="chip active" data-wrail="bank">Bank Indonesia (' + allBanks.length + ')</span><span class="chip" data-wrail="ewallet">E-Wallet (' + allWallets.length + ')</span><span class="chip" data-wrail="crypto">Crypto Address</span></div>' +
          '<div class="method-grid" id="wd-methods">' +
          allBanks.map((m) => W().methodCard(m, 'bank', m.name === method.name)).join('') + '</div>';
        el.querySelector('.method-grid').addEventListener('click', (e) => {
          const c = e.target.closest('.method-card');
          if (!c) return;
          method = allBanks.find((b) => b.name === c.dataset.method) || allWallets.find((b) => b.name === c.dataset.method) || { name: c.dataset.method };
          el.querySelectorAll('.method-card').forEach((x) => x.classList.remove('selected'));
          c.classList.add('selected');
        });
        el.querySelectorAll('[data-wrail]').forEach((chip) => chip.addEventListener('click', () => {
          el.querySelectorAll('[data-wrail]').forEach((x) => x.classList.remove('active'));
          chip.classList.add('active');
          const r = chip.dataset.wrail;
          const grid = el.querySelector('#wd-methods');
          if (r === 'crypto') {
            grid.innerHTML = ['BTC', 'ETH', 'USDT', 'SOL', 'XRP', 'TON'].map((sym) =>
              '<div class="method-card" data-method="' + sym + '">' + W().coinLogo(sym, 40) + '<div class="m-name" style="margin-top:10px">' + sym + '</div><div class="m-sub">On-chain network</div><div class="m-fee"><span class="badge neutral">Network fee applies</span></div></div>'
            ).join('');
          } else {
            const list = r === 'bank' ? allBanks : allWallets;
            grid.innerHTML = list.map((m) => W().methodCard(m, r, m.name === method.name)).join('');
          }
        }));
      } else if (step === 1) {
        el.innerHTML =
          '<div style="font-weight:700;margin-bottom:12px">Detail penarikan ke <b class="up">' + method.name + '</b>:</div>' +
          '<div class="grid-2">' +
          '<div class="field"><label>Account Number</label><div class="control"><input id="wd-acc" value="•••• •••• 2190" readonly></div></div>' +
          '<div class="field"><label>Account Name</label><div class="control"><input value="' + ctx.user.name + '" readonly></div></div>' +
          '</div>' +
          '<div class="field"><label>Amount (IDR)</label><div class="control"><input id="wd-amt" placeholder="0" inputmode="numeric"></div></div>' +
          '<div class="ord-summary"><span>Available (IDR)</span><b>' + F().idr(global.DashData.totals(ctx.user.username).fiat.IDR) + '</b></div>' +
          '<div class="ord-summary"><span>Fee</span><b>Rp 5,000</b></div>' +
          '<div style="display:flex;gap:10px;margin-top:16px">' +
          '<button class="btn btn-ghost ripple" id="wd-back">' + D().icon('chevright', 14) + ' Back</button>' +
          '<button class="btn btn-primary ripple" id="wd-next" style="flex:1">Continue to Verification ' + D().icon('arrowrt', 14) + '</button></div>';
        el.querySelector('#wd-back').addEventListener('click', () => { step = 0; renderStage(); });
        el.querySelector('#wd-next').addEventListener('click', () => {
          const amt = parseFloat((el.querySelector('#wd-amt').value || '').replace(/[^0-9]/g, '')) || 0;
          if (amt < 75000) { global.Toast.error('Minimal penarikan Rp 75,000.'); return; }
          step = 2; renderStage();
        });
      } else if (step === 2) {
        el.innerHTML =
          '<div style="text-align:center;padding:10px 0">' +
          '<div style="width:64px;height:64px;margin:0 auto 14px;border-radius:18px;background:rgba(22,224,161,.1);border:1px solid rgba(22,224,161,.3);display:flex;align-items:center;justify-content:center;color:var(--emerald)">' + D().icon('fingerprint', 30) + '</div>' +
          '<b style="font-size:16px">Two-Factor Verification</b>' +
          '<div style="color:var(--text-3);font-size:12.5px;margin:6px 0 16px">Kode verifikasi dikirim ke authenticator & email ' + ctx.user.email + '</div>' +
          '<div class="control mono" style="max-width:240px;margin:0 auto;justify-content:center"><input id="wd-otp" placeholder="• • • • • •" maxlength="6" inputmode="numeric" style="text-align:center;letter-spacing:8px;font-size:18px"></div>' +
          '<div style="display:flex;gap:10px;margin-top:18px;max-width:400px;margin-left:auto;margin-right:auto">' +
          '<button class="btn btn-ghost ripple" id="wd-back">' + D().icon('chevright', 14) + ' Back</button>' +
          '<button class="btn btn-primary ripple" id="wd-confirm" style="flex:1">' + D().icon('check', 15) + ' Confirm Withdrawal</button></div></div>';
        el.querySelector('#wd-back').addEventListener('click', () => { step = 1; renderStage(); });
        el.querySelector('#wd-confirm').addEventListener('click', function () {
          const otp = el.querySelector('#wd-otp').value.trim();
          const btn = this;
          if (otp.length < 4) { global.Toast.error('Silakan masukkan kode verifikasi dari authenticator Anda.'); return; }
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span> Memproses penarikan…';
          setTimeout(() => { step = 3; renderStage(); }, 1400);
        });
      } else {
        el.innerHTML =
          '<div style="text-align:center;padding:14px 0">' +
          '<div style="width:70px;height:70px;margin:0 auto 14px;border-radius:50%;background:linear-gradient(120deg,#16e0a1,#0aa678);display:flex;align-items:center;justify-content:center;color:#03150d;box-shadow:0 0 34px rgba(22,224,161,.45);animation:popIn .4s">' + D().icon('check', 32) + '</div>' +
          '<b style="font-size:17px">Penarikan Sedang Diproses</b>' +
          '<div style="color:var(--text-3);font-size:12.5px;margin:7px 0 16px">Ref WD' + Math.floor(1e9 + Math.random() * 8e9) + ' · Dana tiba di rekening ' + method.name + ' dalam ±3 menit</div>' +
          '<button class="btn btn-ghost ripple" id="wd-again">' + D().icon('refresh', 14) + ' Penarikan Baru</button></div>';
        global.Toast.live('withdraw', 'Withdrawal Submitted',
          'Penarikan ke ' + method.name + ' sedang diproses. Notifikasi dikirim setelah dana dikirimkan.');
        el.querySelector('#wd-again').addEventListener('click', () => { step = 0; renderStage(); });
      }
    }

    renderStage();
    wire(root, ctx);
  }

  /* ------------------------------ Transfer ------------------------------ */
  function transfer(root, ctx) {
    const wallets = global.DashData.wallets(ctx.user.username);
    const opts = wallets.map((w) => '<option value="' + w.key + '">' + w.label + '</option>').join('');
    root.innerHTML =
      W().pageHead({ icon: 'swap', title: 'Internal Transfer', crumb: 'Finance', sub: 'Instant, zero-fee movement between your wallets' }) +
      '<div style="max-width:560px;margin:0 auto" data-reveal>' +
      W().panel({
        title: 'Transfer Between Wallets', icon: 'swap', glow: true,
        body:
          '<div class="field"><label>From</label><div class="control"><select id="tr-from">' + opts + '</select></div></div>' +
          '<div style="text-align:center;margin:-6px 0 4px"><button class="icon-btn" id="tr-flip" style="border-radius:50%;width:36px;height:36px">' + D().icon('swap', 15) + '</button></div>' +
          '<div class="field"><label>To</label><div class="control"><select id="tr-to">' + opts.replace('value="funding" ', 'value="funding" selected ') + '</select></div></div>' +
          '<div class="field"><label>Asset</label><div class="control"><select>' + ['USDT', 'BTC', 'ETH', 'SOL', 'BNB', 'USDC'].map((s) => '<option>' + s + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>Amount</label><div class="control"><input id="tr-amt" placeholder="0.00" inputmode="decimal"><button class="btn btn-ghost btn-xs" id="tr-max" style="margin-right:-4px">MAX</button></div></div>' +
          '<div class="ord-summary"><span>Network fee</span><b class="up">FREE — internal</b></div>' +
          '<div class="ord-summary" style="margin-bottom:14px"><span>Arrival</span><b class="up">Instant</b></div>' +
          '<button class="btn btn-primary btn-block btn-lg ripple" id="tr-submit">' + D().icon('swap', 15) + ' Confirm Transfer</button>'
      }) + '</div>';

    root.querySelector('#tr-flip').addEventListener('click', () => {
      const a = root.querySelector('#tr-from'), b = root.querySelector('#tr-to');
      const t = a.value; a.value = b.value; b.value = t;
    });
    root.querySelector('#tr-max').addEventListener('click', () => {
      root.querySelector('#tr-amt').value = ctx.user.role === 'admin' ? '482,210.00' : '68,420.55';
    });
    root.querySelector('#tr-submit').addEventListener('click', function () {
      const amt = parseFloat((root.querySelector('#tr-amt').value || '').replace(/,/g, '')) || 0;
      if (!amt) { global.Toast.error('Masukkan jumlah transfer yang valid.'); return; }
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> Processing…';
      const done = () => {
        this.disabled = false;
        this.innerHTML = D().icon('swap', 15) + ' Confirm Transfer';
        global.Toast.live('deposit', 'Transfer Selesai',
          F().usd(amt, 2) + ' · ' + walletLabel(root.querySelector('#tr-from').value) + ' → ' + walletLabel(root.querySelector('#tr-to').value) + ' · Instant');
      };
      setTimeout(done, 1000);
    });
    function walletLabel(k) { const w = wallets.find((x) => x.key === k); return w ? w.label : k; }
    wire(root, ctx);
  }

  /* ------------------------------ History ------------------------------ */
  function history(root, ctx) {
    root.innerHTML =
      W().pageHead({ icon: 'history', title: 'Transaction History', crumb: 'Finance', sub: 'Complete audit trail across deposits, withdrawals, trades and rewards' }) +
      '<div class="panel" data-reveal>' +
      '<div class="wtab" id="hist-tabs">' +
      ['dep|Deposits', 'wd|Withdrawals', 'tr|Trades', 'rw|Rewards', 'rf|Referrals'].map((s, i) => {
        const [id, label] = s.split('|');
        return '<span class="chip ' + (i === 0 ? 'active' : '') + '" data-hist="' + id + '">' + label + '</span>';
      }).join('') +
      '<button class="btn btn-ghost btn-xs ripple" id="hist-dl" style="margin-left:auto">' + D().icon('download', 13) + ' Export CSV</button></div>' +
      '<div id="hist-body"></div></div>';

    let current = 'dep';
    let rowsCache = [];
    function render() {
      const body = root.querySelector('#hist-body');
      if (current === 'dep') {
        const rows = global.DashData.deposits(ctx.user.username, 34);
        rowsCache = rows.map((r) => [F().dateTime(r.at), r.type, r.method, r.amount, r.ref, r.status]);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Type' }, { label: 'Method / Network' }, { label: 'Amount', cls: 'num' }, { label: 'Reference' }, { label: 'Status', cls: 'center' }],
          rows.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<span class="badge blue">' + r.type + '</span>', r.method,
              '<b class="mono">' + r.amount + '</b>',
              '<span class="mono" style="color:var(--text-3);font-size:11.5px">' + r.ref + '</span>',
              W().txStatus(r.status)
            ]
          }))
        );
      } else if (current === 'wd') {
        const rows = global.DashData.withdrawals(ctx.user.username, 30);
        rowsCache = rows.map((r) => [F().dateTime(r.at), r.type, r.method, r.amount, r.ref, r.status]);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Type' }, { label: 'Destination' }, { label: 'Amount', cls: 'num' }, { label: 'Reference' }, { label: 'Status', cls: 'center' }],
          rows.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<span class="badge gold">' + r.type + '</span>', r.method,
              '<b class="mono">' + r.amount + '</b>',
              '<span class="mono" style="color:var(--text-3);font-size:11.5px">' + r.ref + '</span>',
              W().txStatus(r.status)
            ]
          }))
        );
      } else if (current === 'tr') {
        const rows = global.DashData.trades(ctx.user.username, 40);
        rowsCache = rows.map((r) => [F().dateTime(r.at), r.pair, r.side, r.price, r.qty, F().usd(r.usd, 2), F().usd(r.fee, 2), r.status]);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Pair' }, { label: 'Side', cls: 'center' }, { label: 'Price', cls: 'num' }, { label: 'Qty', cls: 'num' }, { label: 'Value', cls: 'num' }, { label: 'Fee', cls: 'num' }, { label: 'Status', cls: 'center' }],
          rows.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<b>' + r.pair + '</b>', W().buySell(r.side),
              '<span class="mono">' + r.price + '</span>',
              '<span class="mono">' + r.qty + '</span>',
              '<span class="mono">' + F().usd(r.usd, 2) + '</span>',
              '<span class="mono" style="color:var(--text-3)">' + F().usd(r.fee, 2) + '</span>',
              W().txStatus(r.status)
            ]
          }))
        );
      } else if (current === 'rw') {
        const rows = global.DashData.rewards(ctx.user.username, 26);
        rowsCache = rows.map((r) => [F().dateTime(r.at), r.label, r.amount, F().usd(r.usd, 2)]);
        body.innerHTML = W().table(
          [{ label: 'Time' }, { label: 'Program' }, { label: 'Reward', cls: 'num' }, { label: 'Value (USD)', cls: 'num' }],
          rows.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<span style="display:inline-flex;align-items:center;gap:8px">' + D().icon(r.icon, 14) + ' ' + r.label + '</span>',
              '<b class="mono up">' + r.amount + '</b>',
              '<span class="mono">' + F().usd(r.usd, 2) + '</span>'
            ]
          }))
        );
      } else {
        const rows = global.DashData.referrals(ctx.user.username, 22);
        rowsCache = rows.map((r) => [F().dateTime(r.at), r.name, r.country, r.tier, F().usd(r.vol, 0), F().usd(r.commission, 2), r.status]);
        body.innerHTML = W().table(
          [{ label: 'Joined' }, { label: 'User' }, { label: 'Region' }, { label: 'Tier' }, { label: 'Volume', cls: 'num' }, { label: 'Commission', cls: 'num' }, { label: 'Status', cls: 'center' }],
          rows.map((r) => ({
            cells: [
              '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
              '<div style="display:flex;align-items:center;gap:8px">' + D().initialsAvatar(r.name, 26) + '<b>' + r.name + '</b></div>',
              r.country, '<span class="badge neutral">' + r.tier + '</span>',
              '<span class="mono">' + F().usd(r.vol, 0) + '</span>',
              '<b class="mono up">' + F().usd(r.commission, 2) + '</b>',
              W().txStatus(r.status)
            ]
          }))
        );
      }
    }
    root.querySelector('#hist-tabs').addEventListener('click', (e) => {
      const t = e.target.closest('[data-hist]');
      if (!t) return;
      root.querySelectorAll('[data-hist]').forEach((x) => x.classList.remove('active'));
      t.classList.add('active');
      current = t.dataset.hist;
      render();
    });
    root.querySelector('#hist-dl').addEventListener('click', () => {
      const csv = rowsCache.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
      try {
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'aurex-history-' + current + '.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        global.Toast.success('Laporan CSV berhasil diunduh.', 'Export');
      } catch (err) {
        global.Toast.info('Export tersedia di browser standar.', 'Export');
      }
    });
    render();
    wire(root, ctx);
  }

  /* ------------------------------ Orders ------------------------------ */
  function orders(root, ctx) {
    const rows = global.DashData.trades(ctx.user.username, 28);
    root.innerHTML =
      W().pageHead({ icon: 'list', title: 'Orders', crumb: 'Finance', sub: 'Complete order blotter across Spot, Futures and Margin' }) +
      walletTab('orders') +
      '<div class="panel" data-reveal>' +
      W().table(
        [{ label: 'Time' }, { label: 'Venue' }, { label: 'Pair' }, { label: 'Type', cls: 'center' }, { label: 'Side', cls: 'center' }, { label: 'Price', cls: 'num' }, { label: 'Amount', cls: 'num' }, { label: 'Status', cls: 'center' }],
        rows.map((r, i) => ({
          cells: [
            '<span style="color:var(--text-3)">' + F().dateTime(r.at) + '</span>',
            '<span class="badge ' + (i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'blue' : 'neutral') + '">' + (i % 3 === 0 ? 'Futures' : i % 3 === 1 ? 'Spot' : 'Margin') + '</span>',
            '<b>' + r.pair + '</b>',
            '<span class="badge neutral">' + (i % 4 === 0 ? 'Limit' : i % 4 === 1 ? 'Market' : 'Stop') + '</span>',
            W().buySell(r.side),
            '<span class="mono">' + r.price + '</span>',
            '<span class="mono">' + F().usd(r.usd, 2) + '</span>',
            W().txStatus(r.status)
          ]
        }))
      ) + '</div>';
    wire(root, ctx);
  }

  /* ------------------------------ Open Orders ------------------------------ */
  function openOrders(root, ctx) {
    const rows = global.DashData.openOrders(ctx.user.username);
    root.innerHTML =
      W().pageHead({
        icon: 'pulse', title: 'Open Orders', crumb: 'Finance', sub: rows.length + ' working orders across the book',
        actions: '<button class="btn btn-danger btn-sm ripple" id="oo-cancel">' + D().icon('close', 14) + ' Cancel All</button>'
      }) +
      walletTab('open-orders') +
      '<div class="panel" data-reveal>' +
      (rows.length
        ? W().table(
          [{ label: 'Order ID' }, { label: 'Pair' }, { label: 'Type', cls: 'center' }, { label: 'Side', cls: 'center' }, { label: 'Price', cls: 'num' }, { label: 'Amount', cls: 'num' }, { label: 'Filled', cls: 'num' }, { label: 'Placed' }, { label: '', cls: 'num' }],
          rows.map((o) => ({
            cells: [
              '<span class="mono" style="color:var(--text-3)">' + o.id + '</span>',
              '<b>' + o.pair + '</b>',
              '<span class="badge neutral">' + o.type + '</span>',
              W().buySell(o.side),
              '<span class="mono">' + o.price + '</span>',
              '<span class="mono">' + o.qty + '</span>',
              '<div style="display:flex;align-items:center;gap:8px"><div class="progress" style="width:66px"><i style="width:' + o.filled + '%"></i></div><span style="font-size:11px;color:var(--text-3)">' + o.filled + '%</span></div>',
              '<span style="color:var(--text-3)">' + F().timeAgo(o.at) + '</span>',
              '<button class="btn btn-ghost btn-xs">Cancel</button>'
            ]
          }))
        )
        : W().empty('No working orders at the moment')) + '</div>';
    root.querySelector('#oo-cancel').addEventListener('click', function () {
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> Cancelling…';
      setTimeout(() => {
        global.Toast.success('Seluruh working order berhasil dibatalkan.', 'Open Orders');
        const panel = root.querySelector('.panel[data-reveal]');
        if (panel) panel.innerHTML = W().empty('No working orders at the moment');
      }, 900);
    });
    wire(root, ctx);
  }

  /* ------------------------------ Portfolio ------------------------------ */
  function portfolio(root, ctx) {
    const t = global.DashData.totals(ctx.user.username);
    const hold = global.DashData.holdings(ctx.user.username);
    const pnl30 = global.DashData.dailyPnl(ctx.user.username, 30);
    const totalSegs = hold.slice(0, 6).map((h, i) => {
      const colors = ['#f7931a', '#627eea', '#26a17b', '#9945ff', '#f0b90b', '#25a8e0'];
      return { label: h.sym, value: h.usd, color: colors[i] };
    }).concat([{ label: 'Others', value: hold.slice(6).reduce((s, h) => s + h.usd, 0), color: '#38bdf8' },
               { label: 'Fiat', value: t.fiat.USD + t.fiat.IDR / 15850, color: '#e3c15c' }]);

    root.innerHTML =
      W().pageHead({ icon: 'pie', title: 'Portfolio', crumb: 'Intelligence', sub: 'Institutional-grade breakdown of holdings, exposure and performance' }) +
      '<div class="stat-grid" data-reveal>' +
        W().statCard({ label: 'Net Asset Value', icon: 'wallet', iconTone: 'gold', raw: t.grand, value: F().usd(t.grand, 2), format: 'usd2', delta: '<span class="badge up">+' + F().pct(18.4, false) + '</span> 90-day performance' }) +
        W().statCard({ label: 'All-Time ROI', icon: 'crown', raw: 142.6, value: '+142.6%', format: 'pct', tone: 'up', delta: 'Since ' + ctx.user.joined + ' · ' + (2026 - ctx.user.joined) + ' years active' }) +
        W().statCard({ label: 'Sharpe Ratio', icon: 'pulse', iconTone: 'blue', raw: 3.42, value: '3.42', format: 'dec2', delta: 'Volatility 12.4% annualized' }) +
        W().statCard({ label: 'Max Drawdown', icon: 'gauge', iconTone: 'violet', raw: 4.8, value: '-4.8%', format: 'dec1', tone: 'down', delta: 'Recovered in 11 days · Feb 2026' }) +
      '</div>' +
      '<div class="grid-32 mt" data-reveal>' +
        W().panel({
          title: 'Allocation', icon: 'pie',
          body:
            '<div style="display:flex;justify-content:center;padding:4px 0 10px"><canvas id="pf-donut" style="width:196px;height:196px"></canvas></div>' +
            W().legend(totalSegs)
        }) +
        W().panel({
          title: 'NAV Trajectory', icon: 'chart', sub: 'Daily · trailing 30 days',
          body: '<div class="chart-frame"><canvas id="pf-line" style="height:224px"></canvas></div>' +
          '<div class="grid-4 mt">' +
          miniStat('Best Day', '+4.28%', 'up') + miniStat('Worst Day', '-1.92%', 'down') +
          miniStat('Win Rate', '68.4%', 'up') + miniStat('Profit Factor', '2.31', 'up') +
          '</div>'
        }) +
      '</div>' +
      '<div class="mt" data-reveal>' +
      W().panel({
        title: 'Position Breakdown', icon: 'boxes',
        body: W().table(
          [{ label: 'Asset' }, { label: 'Blockchain', cls: 'center' }, { label: 'Qty', cls: 'num' }, { label: 'Avg Entry', cls: 'num' }, { label: 'Price', cls: 'num' }, { label: 'PnL', cls: 'num' }, { label: 'Value', cls: 'num' }, { label: 'Weight', cls: 'num' }],
          hold.slice(0, 12).map((h) => {
            const entry = h.price * (1 - (h.chg * 1.4 + 8) / 100);
            const pnl = (h.price / entry - 1) * 100;
            return {
              cells: [
                W().coinCell(h.sym),
                '<span class="badge neutral">' + (['BTC'].includes(h.sym) ? 'Bitcoin' : ['ETH', 'UNI'].includes(h.sym) ? 'Ethereum' : ['SOL'].includes(h.sym) ? 'Solana' : 'Multi-chain') + '</span>',
                '<span class="mono">' + (h.qty >= 1e6 ? (h.qty / 1e6).toFixed(1) + 'M' : h.qty >= 1000 ? h.qty.toLocaleString('en-US', { maximumFractionDigits: 1 }) : h.qty.toFixed(4)) + '</span>',
                '<span class="mono" style="color:var(--text-3)">' + F().price(entry) + '</span>',
                '<span class="mono" data-live-price="' + h.sym + '">' + F().price(h.price) + '</span>',
                '<span class="' + (pnl >= 0 ? 'up' : 'down') + '" style="font-weight:700">' + F().pct(pnl) + '</span>',
                '<b class="mono">' + F().usd(h.usd, 2) + '</b>',
                '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end"><div class="progress" style="width:60px"><i style="width:' + Math.min(100, (h.usd / t.cryptoUsd) * 100 * 3) + '%"></i></div><span style="font-size:11px;color:var(--text-2)">' + ((h.usd / t.cryptoUsd) * 100).toFixed(1) + '%</span></div>'
              ]
            };
          })
        )
      }) + '</div>';

    const donut = root.querySelector('#pf-donut');
    if (donut) global.Charts.DonutChart(donut, totalSegs, 'NAV', F().compact(t.grand, true));
    const line = root.querySelector('#pf-line');
    if (line) {
      let acc = 0;
      const rnd = MD().rng(31337);
      const dd = pnl30.map((v) => { acc += v; return acc / 1000 / 1000 + t.grand / 1e6 * 0.93; });
      global.Charts.LineChart(line, dd, { color: '#e3c15c', axis: true });
    }
    function miniStat(l, v, tone) {
      return '<div style="padding:12px;border:1px solid var(--line);border-radius:12px;text-align:center"><div style="font-size:10.5px;color:var(--text-3);font-weight:700;text-transform:uppercase;letter-spacing:.06em">' + l + '</div><div class="' + tone + '" style="font-family:var(--font-display);font-weight:800;font-size:16px;margin-top:4px">' + v + '</div></div>';
    }
    wire(root, ctx);
  }

  global.AurexPages = global.AurexPages || {};
  Object.assign(global.AurexPages, { wallet, assets, deposit, withdraw, transfer, history, orders, 'open-orders': openOrders, portfolio });
})(window);
