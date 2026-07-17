/* ============================================================
   AUREX — SessionService
   Stateless signed session tokens (HMAC-style SHA-256) with
   localStorage persistence when available. Supports token
   hand-off via URL query so the platform also works in fully
   sandboxed browsing contexts.
   ============================================================ */
(function (global) {
  'use strict';

  const KEY = 'session';
  const REMEMBER_KEY = 'session.remember';
  const TTL_REMEMBER = 7 * 24 * 60 * 60 * 1000;   // 7 days
  const TTL_SESSION = 12 * 60 * 60 * 1000;        // 12 hours

  function b64urlEncode(str) {
    const codePoints = [];
    for (let i = 0; i < str.length; i++) {
      const cp = str.codePointAt(i);
      if (cp < 128) codePoints.push(cp);
      else if (cp < 2048) {
        codePoints.push(192 | (cp >> 6), 128 | (cp & 63));
      } else {
        codePoints.push(224 | (cp >> 12), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
        if (cp > 0xffff) i++;
      }
    }
    let bin = '';
    codePoints.forEach((c) => (bin += String.fromCharCode(c)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64urlDecode(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (global.TextDecoder) return new TextDecoder().decode(bytes);
    let out = '';
    bytes.forEach((c) => (out += String.fromCharCode(c)));
    try { return decodeURIComponent(escape(out)); } catch (e) { return out; }
  }

  function sign(payload, account) {
    return global.HashService.sha256(
      payload + '::' + global.AuthService.signingKey(account)
    );
  }

  const SessionService = {
    /** Issues a signed token for an authenticated account. */
    create(account, remember) {
      const iat = Date.now();
      const payload = {
        u: account.username,
        iat,
        exp: iat + (remember ? TTL_REMEMBER : TTL_SESSION),
        r: remember ? 1 : 0
      };
      const body = b64urlEncode(JSON.stringify(payload));
      return body + '.' + sign(body, account);
    },

    /** Persists a token (uses localStorage when possible). */
    persist(token, remember) {
      global.StorageService.set(KEY, token);
      global.StorageService.set(REMEMBER_KEY, !!remember);
    },

    /**
     * Validates a raw token against the local account registry.
     * Returns { username, payload } when valid, otherwise null.
     */
    verify(token) {
      if (!token || typeof token !== 'string') return null;
      const parts = token.split('.');
      if (parts.length !== 2) return null;

      let payload;
      try { payload = JSON.parse(b64urlDecode(parts[0])); }
      catch (err) { return null; }

      if (!payload || !payload.u || typeof payload.exp !== 'number') return null;
      if (Date.now() > payload.exp) return null;

      const account = global.AuthService.find(payload.u);
      if (!account) return null;

      const expected = sign(parts[0], account);
      if (expected !== parts[1]) return null;

      return { username: account.username, payload };
    },

    /**
     * Resolves the active session: URL query token first
     * (hand-off after sign-in), then persisted storage.
     */
    current() {
      const url = new URL(global.location.href);
      const fromQuery = url.searchParams.get('t');
      if (fromQuery) {
        const valid = SessionService.verify(fromQuery);
        if (valid) {
          SessionService.persist(fromQuery, !!valid.payload.r);
          try {
            url.searchParams.delete('t');
            global.history.replaceState(null, '', url.pathname + url.search + url.hash);
          } catch (err) { /* noop */ }
          return valid;
        }
      }

      const stored = global.StorageService.get(KEY, null);
      if (!stored) return null;
      const valid = SessionService.verify(stored);
      if (!valid) {
        SessionService.destroy();
        return null;
      }
      return valid;
    },

    rememberFlag() {
      return global.StorageService.get(REMEMBER_KEY, false);
    },

    destroy() {
      global.StorageService.remove(KEY);
      global.StorageService.remove(REMEMBER_KEY);
    }
  };

  global.SessionService = SessionService;
})(window);
