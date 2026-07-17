/* ============================================================
   AUREX — Authentication Service
   Local credential authority. Passwords are NEVER stored in
   plain text — only SHA-256 credential digests are kept.
   No backend, no Firebase, no external auth API.
   ============================================================ */
(function (global) {
  'use strict';

  const DIGEST_VERSION = 'ax-sha256-v1';

  /* Credential registry — digest = sha256("AUREX::{username}::{password}") */
  const ACCOUNTS = [
    {
      username: 'astikaratukl',
      digest: '40ec46ec4d8b385e37ddbc8d3fdbd860cb7d728f59422dd18e5e03adc20e6d8a',
      v: DIGEST_VERSION,
      profile: {
        id: 'AX-8821-4471-0093',
        name: 'ASTIKA INTAN RUWENA',
        initials: 'AR',
        role: 'admin',
        tier: 'VIP Diamond',
        tierLevel: 9,
        member: 'Institutional Member',
        verified: true,
        country: 'Indonesia',
        joined: 2017,
        email: 'a•••••••a@aurex.exchange',
        phone: '+62 ••• •••• 2190',
        address: 'Jl. ••••••••• No. ••, Jakarta Selatan 12•••',
        nationalId: '••••••••••••2190',
        taxId: '••.•••.•••.•-•••.•19',
        accent: 'gold'
      }
    },
    {
      username: 'enoarfnda007',
      digest: '59e7be2b0f4c98ef9a20649940ce76e25e046de9aed05a6e9ce5c821036050c4',
      v: DIGEST_VERSION,
      profile: {
        id: 'AX-4130-9927-5518',
        name: 'ENO ARFANDA',
        initials: 'EA',
        role: 'member',
        tier: 'VIP Gold',
        tierLevel: 6,
        member: 'Verified Member',
        verified: true,
        country: 'Indonesia',
        joined: 2021,
        email: 'e•••••••7@aurex.exchange',
        phone: '+62 ••• •••• 7743',
        address: 'Jl. ••••••• No. ••, Bandung 40•••',
        nationalId: '••••••••••••7743',
        taxId: '••.•••.•••.•-•••.•43',
        accent: 'emerald'
      }
    }
  ];

  /* Optional local profile overrides (masked / configurable) */
  if (global.AUREX_PROFILE_OVERRIDES) {
    ACCOUNTS.forEach((acc) => {
      const o = global.AUREX_PROFILE_OVERRIDES[acc.username];
      if (o) Object.assign(acc.profile, o);
    });
  }

  const AuthService = {
    version: DIGEST_VERSION,

    find(username) {
      if (!username) return null;
      const u = String(username).trim().toLowerCase();
      return ACCOUNTS.find((a) => a.username === u) || null;
    },

    /**
     * Verifies a username/password pair against the local registry.
     * Returns { ok, account } or { ok:false } — deliberately opaque:
     * it never reveals whether the username or the password failed.
     */
    authenticate(username, password) {
      const account = AuthService.find(username);
      if (!account || !password) return { ok: false };

      const digest = global.HashService.credential(
        String(username).trim().toLowerCase(),
        password
      );
      if (digest !== account.digest) return { ok: false };

      return { ok: true, account };
    },

    /** Per-account signing key for stateless session tokens. */
    signingKey(account) {
      return global.HashService.sha256(
        'AUREX::sign::' + account.username + '::' + account.digest
      );
    },

    /** Safe public profile (never includes digest). */
    publicProfile(account) {
      if (!account) return null;
      const p = account.profile;
      return {
        username: account.username,
        id: p.id,
        name: p.name,
        initials: p.initials,
        role: p.role,
        tier: p.tier,
        tierLevel: p.tierLevel,
        member: p.member,
        verified: p.verified,
        country: p.country,
        joined: p.joined,
        email: p.email,
        phone: p.phone,
        address: p.address,
        nationalId: p.nationalId,
        taxId: p.taxId,
        accent: p.accent
      };
    }
  };

  global.AuthService = AuthService;
})(window);
