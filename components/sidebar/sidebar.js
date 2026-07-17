/* ============================================================
   AUREX — Sidebar component
   Navigation registry + sidebar renderer for the workspace shell.
   ============================================================ */
(function (global) {
  'use strict';

  const NAV = [
    { group: 'Main', items: [
      { id: 'overview', label: 'Overview', icon: 'grid' },
      { id: 'markets', label: 'Markets', icon: 'chart' },
      { id: 'trading', label: 'Trading', icon: 'exchange' },
      { id: 'spot', label: 'Spot', icon: 'bolt' },
      { id: 'futures', label: 'Futures', icon: 'pulse' },
      { id: 'margin', label: 'Margin', icon: 'gauge' },
      { id: 'otc', label: 'OTC Desk', icon: 'building' }
    ]},
    { group: 'Invest & Earn', items: [
      { id: 'launchpad', label: 'Launchpad', icon: 'rocket' },
      { id: 'staking', label: 'Staking', icon: 'sprout' },
      { id: 'earn', label: 'Earn', icon: 'vault' },
      { id: 'liquidity', label: 'Liquidity', icon: 'pool' },
      { id: 'nft', label: 'NFT', icon: 'gem', badge: 'HOT', badgeKind: 'gold' }
    ]},
    { group: 'Finance', items: [
      { id: 'wallet', label: 'Wallet', icon: 'wallet' },
      { id: 'deposit', label: 'Deposit', icon: 'deposit' },
      { id: 'withdraw', label: 'Withdraw', icon: 'withdraw' },
      { id: 'transfer', label: 'Transfer', icon: 'swap' },
      { id: 'history', label: 'History', icon: 'history' },
      { id: 'orders', label: 'Orders', icon: 'list' },
      { id: 'open-orders', label: 'Open Orders', icon: 'pulse' },
      { id: 'p2p', label: 'P2P Trading', icon: 'people' }
    ]},
    { group: 'Rewards', items: [
      { id: 'rewards', label: 'Rewards Hub', icon: 'gift' },
      { id: 'affiliate', label: 'Affiliate', icon: 'share' },
      { id: 'referral', label: 'Referral', icon: 'link' },
      { id: 'vip', label: 'VIP Program', icon: 'crown', badge: 'PRO', badgeKind: 'gold' },
      { id: 'leaderboard', label: 'Leaderboard', icon: 'trophy' }
    ]},
    { group: 'Intelligence', items: [
      { id: 'explorer', label: 'Blockchain Explorer', icon: 'cube' },
      { id: 'assets', label: 'Assets', icon: 'boxes' },
      { id: 'portfolio', label: 'Portfolio', icon: 'pie' },
      { id: 'analytics', label: 'Analytics', icon: 'pulse' },
      { id: 'api', label: 'API Management', icon: 'terminal' },
      { id: 'reports', label: 'Reports', icon: 'doc' }
    ]},
    { group: 'Account', items: [
      { id: 'profile', label: 'Profile', icon: 'user' },
      { id: 'security', label: 'Security', icon: 'shield' },
      { id: 'devices', label: 'Devices', icon: 'monitor' },
      { id: 'notifications', label: 'Notifications', icon: 'bell' },
      { id: 'documents', label: 'Documents', icon: 'doc' },
      { id: 'kyc', label: 'KYC Status', icon: 'idcard' },
      { id: 'activity', label: 'Activity Log', icon: 'fingerprint' },
      { id: 'settings', label: 'Settings', icon: 'cog' }
    ]},
    { group: 'System', items: [
      { id: 'status', label: 'System Status', icon: 'server' },
      { id: 'support', label: 'Support Center', icon: 'headset' },
      { id: 'help', label: 'Help Center', icon: 'help' }
    ]}
  ];

  function allItems() {
    const out = [];
    NAV.forEach((g) => g.items.forEach((i) => out.push(Object.assign({ group: g.group }, i))));
    return out;
  }

  /** full sidebar inner HTML */
  function render(ctx) {
    const D = global.Dom;
    let html =
      '<div class="side-logo">' + global.BrandLogo(32, true) + '</div>' +
      '<nav class="side-nav">';
    NAV.forEach((g) => {
      html += '<div class="nav-group"><div class="nav-caption"><span>' + g.group + '</span></div>';
      g.items.forEach((i) => {
        html +=
          '<a class="nav-item" data-page="' + i.id + '" href="#/' + i.id + '">' +
          D.icon(i.icon, 17) + '<span>' + i.label + '</span>' +
          (i.badge ? '<i class="nav-badge ' + (i.badgeKind || '') + '">' + i.badge + '</i>' : '') +
          '</a>';
      });
      html += '</div>';
    });
    html += '</nav>';
    html +=
      '<div class="side-foot"><div class="side-tier" data-go="vip">' +
      '<div class="t-name">' + D.icon('crown', 15) + '<span class="t-text">' + ctx.user.tier + '</span>' + D.icon('spark', 13) + '</div>' +
      '<div class="t-sub t-text">' + ctx.user.member + ' · Level ' + ctx.user.tierLevel + '</div>' +
      '</div></div>';
    return html;
  }

  global.AurexSidebar = { NAV, allItems, render };
})(window);
