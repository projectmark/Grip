/* ==========================================================================
   Grip - Ride Or Die — Gedeelde L1 (Memory) + L2 (localStorage) Cache Store
   ========================================================================== */

(function (global) {
  'use strict';

  function clearLocalStoragePrefixes(prefixes = [], exactKeys = []) {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (exactKeys.includes(k) || prefixes.some((p) => p && k.startsWith(p))) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage access errors
    }
  }

  function createTieredCache({
    prefix = '',
    ttlMs = 0,
    fallbackRetryMs = 0,
    minForceIntervalMs = 0,
    validate = null,
  } = {}) {
    const l1 = new Map();
    const inflight = new Map();

    const getL1 = (key, forceRefresh = false) => {
      const entry = l1.get(key);
      if (!entry) return null;
      if (validate && !validate(entry)) return null;
      const now = Date.now();
      const maxAge = entry.isFallback && fallbackRetryMs ? fallbackRetryMs : ttlMs;
      const freshForNormal = !forceRefresh && now - entry.timestamp < maxAge;
      const freshForForce = forceRefresh && minForceIntervalMs > 0 && now - entry.timestamp < minForceIntervalMs;
      if (freshForNormal || freshForForce) {
        return entry;
      }
      return null;
    };

    const setL1 = (key, data, { timestamp = Date.now(), isFallback = false, extra = null } = {}) => {
      const entry = extra ? { ...extra, timestamp, isFallback, data } : { timestamp, isFallback, data };
      l1.set(key, entry);
      return entry;
    };

    const readL2 = (key) => {
      if (!prefix) return null;
      try {
        const raw = localStorage.getItem(prefix + key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.timestamp) return null;
        if (ttlMs > 0 && Date.now() - parsed.timestamp > ttlMs) return null;
        if (validate && !validate(parsed)) return null;
        return parsed;
      } catch {
        return null;
      }
    };

    const writeL2 = (key, payload) => {
      if (!prefix) return;
      try {
        localStorage.setItem(prefix + key, JSON.stringify(payload));
      } catch {
        // Quota overschreden -> stilletjes overslaan
      }
    };

    const clear = (exactKeys = []) => {
      l1.clear();
      clearLocalStoragePrefixes(prefix ? [prefix] : [], exactKeys);
    };

    return {
      l1,
      inflight,
      getL1,
      setL1,
      readL2,
      writeL2,
      getInflight: (key) => inflight.get(key),
      setInflight: (key, promise) => inflight.set(key, promise),
      deleteInflight: (key) => inflight.delete(key),
      clear,
    };
  }

  global.GRIP = global.GRIP || {};
  global.GRIP.CacheStore = {
    clearLocalStoragePrefixes,
    createTieredCache,
  };
})(window);
