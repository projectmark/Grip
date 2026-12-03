/* ==========================================================================
   Grip - Ride Or Die — Gedeelde L1 (Memory) + L2 (localStorage) Cache Store
   ========================================================================== */

(function (global) {
  'use strict';

  const REGISTERED_CACHES = [];
  const AMS_DATE_FMT = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  function getAmsterdamDateString(date = new Date()) {
    return AMS_DATE_FMT.format(date);
  }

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
    exactStorageKey = '',
    ttlMs = 0,
    fallbackRetryMs = 0,
    minForceIntervalMs = 0,
    requireSameDay = false,
    validate = null,
    onHydrate = null,
  } = {}) {
    const l1 = new Map();
    const inflight = new Map();
    const resolveStorageKey = (key) => (exactStorageKey ? exactStorageKey : prefix ? prefix + key : '');

    const isEntryValid = (entry, todayStr) => {
      if (!entry || !entry.timestamp) return false;
      if (requireSameDay && entry.date !== todayStr) return false;
      if (validate && !validate(entry)) return false;
      return true;
    };

    const getL1 = (key, forceRefresh = false) => {
      const entry = l1.get(key);
      if (!entry) return null;
      const todayStr = requireSameDay ? getAmsterdamDateString() : '';
      if (!isEntryValid(entry, todayStr)) return null;
      const now = Date.now();
      const maxAge = entry.isFallback && fallbackRetryMs ? fallbackRetryMs : ttlMs;
      const freshForNormal = !forceRefresh && (maxAge <= 0 || now - entry.timestamp < maxAge);
      const freshForForce = forceRefresh && minForceIntervalMs > 0 && now - entry.timestamp < minForceIntervalMs;
      return freshForNormal || freshForForce ? entry : null;
    };

    const setL1 = (key, data, { timestamp = Date.now(), date = '', isFallback = false, extra = null } = {}) => {
      if (onHydrate && data) onHydrate(data);
      const effectiveDate = date || (requireSameDay ? getAmsterdamDateString(new Date(timestamp)) : undefined);
      const entry = {
        ...(extra || {}),
        timestamp,
        ...(effectiveDate ? { date: effectiveDate } : {}),
        isFallback,
        data,
      };
      l1.set(key, entry);
      return entry;
    };

    const readL2 = (key, depth = 0) => {
      if (depth > 1) return null;
      const storageKey = resolveStorageKey(key);
      if (!storageKey) return null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.timestamp) return null;
        const todayStr = requireSameDay ? getAmsterdamDateString() : '';
        if (requireSameDay && parsed.date !== todayStr) return null;
        if (ttlMs > 0 && Date.now() - parsed.timestamp > ttlMs) return null;
        if (parsed.aliasFor) {
          return readL2(parsed.aliasFor, depth + 1);
        }
        if (validate && !validate(parsed)) return null;
        if (onHydrate && parsed.data) onHydrate(parsed.data);
        return parsed;
      } catch {
        return null;
      }
    };

    const writeL2 = (key, payload) => {
      const storageKey = resolveStorageKey(key);
      if (!storageKey) return;
      try {
        const toWrite =
          requireSameDay && !payload.date
            ? { ...payload, date: getAmsterdamDateString(new Date(payload.timestamp || Date.now())) }
            : payload;
        localStorage.setItem(storageKey, JSON.stringify(toWrite));
      } catch {
        // Quota overschreden -> stilletjes overslaan
      }
    };

    const writeL2Alias = (aliasKey, targetKey, timestamp = Date.now(), date = '') => {
      if (!prefix || !aliasKey || aliasKey === targetKey) return;
      try {
        const effectiveDate = date || (requireSameDay ? getAmsterdamDateString(new Date(timestamp)) : undefined);
        localStorage.setItem(
          prefix + aliasKey,
          JSON.stringify({
            timestamp,
            ...(effectiveDate ? { date: effectiveDate } : {}),
            aliasFor: targetKey,
          })
        );
      } catch {
        // Quota overschreden -> stilletjes overslaan
      }
    };

    const clear = (extraExactKeys = []) => {
      l1.clear();
      const exacts = exactStorageKey ? [exactStorageKey, ...extraExactKeys] : extraExactKeys;
      clearLocalStoragePrefixes(prefix ? [prefix] : [], exacts);
    };

    const instance = {
      prefix,
      exactStorageKey,
      ttlMs,
      requireSameDay,
      l1,
      inflight,
      getL1,
      setL1,
      readL2,
      writeL2,
      writeL2Alias,
      getInflight: (key) => inflight.get(key),
      setInflight: (key, promise) => inflight.set(key, promise),
      deleteInflight: (key) => inflight.delete(key),
      clear,
    };

    REGISTERED_CACHES.push(instance);
    return instance;
  }

  function pruneStaleCaches() {
    const today = getAmsterdamDateString();
    const now = Date.now();
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        const matched = REGISTERED_CACHES.find(
          (c) => (c.exactStorageKey && k === c.exactStorageKey) || (c.prefix && k.startsWith(c.prefix))
        );
        if (!matched) continue;
        try {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (!parsed || !parsed.timestamp) {
            keysToRemove.push(k);
            continue;
          }
          if (matched.requireSameDay && parsed.date !== today) {
            keysToRemove.push(k);
          } else if (matched.ttlMs > 0 && now - parsed.timestamp > matched.ttlMs) {
            keysToRemove.push(k);
          }
        } catch {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage access errors
    }
  }

  function clearAllCaches() {
    for (const c of REGISTERED_CACHES) {
      c.clear();
    }
  }

  global.GRIP = global.GRIP || {};
  global.GRIP.CacheStore = {
    getAmsterdamDateString,
    clearLocalStoragePrefixes,
    createTieredCache,
    pruneStaleCaches,
    clearAllCaches,
  };
})(window);
