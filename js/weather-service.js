/* ==========================================================================
   Grip - Ride Or Die — KNMI Harmonie-AROME 2km Weerdienst (Open-Meteo)
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, NL_CITIES, THRESHOLDS, WEATHER_DEFAULTS } = global.GRIP.Config;

const L1_CACHE = new Map();
const INFLIGHT = new Map();
const GEOCODE_CACHE = new Map();
const CACHE_TTL_MS = API_CONFIG.cache.weatherTtlMs;
const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.t(key, params) : fallback);

  function pruneStaleWeatherCache() {
  const today = getTodayDateString();
  const now = Date.now();
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const isWeather = k.startsWith(APP_META.weatherCachePrefix);
      const isRoute = k.startsWith(APP_META.routeCachePrefix);
      const isGeo = k.startsWith(APP_META.geocodeCachePrefix);
      if (!isWeather && !isRoute && !isGeo) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k));
        if (!parsed || !parsed.timestamp) {
          keysToRemove.push(k);
          continue;
        }
        if (isWeather && (parsed.date !== today || now - parsed.timestamp > CACHE_TTL_MS)) {
          keysToRemove.push(k);
        } else if (isRoute && now - parsed.timestamp > API_CONFIG.cache.routeTtlMs) {
          keysToRemove.push(k);
        } else if (isGeo && now - parsed.timestamp > API_CONFIG.cache.geocodeTtlMs) {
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

  function clearAllApiCaches() {
  L1_CACHE.clear();
  GEOCODE_CACHE.clear();
  global.GRIP.RouteEngine?.clearRouteCache?.();
  global.GRIP.FuelService?.clearFuelCache?.();
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith(APP_META.weatherCachePrefix) ||
        k.startsWith(APP_META.routeCachePrefix) ||
        k.startsWith(APP_META.geocodeCachePrefix) ||
        k === APP_META.fuelCacheKey
      ) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

function coordKey(lat, lon, slim = false) {
  const dec = slim ? API_CONFIG.coordDecimals.slim : API_CONFIG.coordDecimals.full;
  return `${Number(lat).toFixed(dec)}_${Number(lon).toFixed(dec)}`;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readL2Cache(key, depth = 0) {
  if (depth > 1) return null;
  try {
    const raw = localStorage.getItem(APP_META.weatherCachePrefix + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.timestamp || !parsed.date) return null;
    if (parsed.date !== getTodayDateString()) return null;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    if (parsed.aliasFor) {
      return readL2Cache(parsed.aliasFor, depth + 1);
    }
    return parsed.data ? { timestamp: parsed.timestamp, date: parsed.date, data: parsed.data } : null;
  } catch {
    return null;
  }
}

function writeL2Cache(key, data, timestamp = Date.now(), date = getTodayDateString()) {
  try {
    localStorage.setItem(
      APP_META.weatherCachePrefix + key,
      JSON.stringify({ timestamp, date, data })
    );
  } catch {
    // Quota overschreden -> stilletjes overslaan
  }
}

function writeL2Alias(aliasKey, targetKey, timestamp = Date.now(), date = getTodayDateString()) {
  if (!aliasKey || aliasKey === targetKey) return;
  try {
    localStorage.setItem(
      APP_META.weatherCachePrefix + aliasKey,
      JSON.stringify({ timestamp, date, aliasFor: targetKey })
    );
  } catch {
    // Quota overschreden -> stilletjes overslaan
  }
}

  async function fetchPointForecast(lat, lon, options = {}) {
  const { slim = false, forceRefresh = false } = options;
  const fullKey = `${coordKey(lat, lon, false)}_full`;
  const aliasSlimKey = `${coordKey(lat, lon, true)}_slim`;
  const key = slim ? aliasSlimKey : fullKey;
  const minForceIntervalMs = API_CONFIG.minForceIntervalMs;
  const today = getTodayDateString();
  const now = Date.now();

  const existingL1 = L1_CACHE.get(key) || (slim ? L1_CACHE.get(fullKey) : null);
  if (existingL1 && existingL1.date === today) {
    const age = now - existingL1.timestamp;
    if ((!forceRefresh && age < CACHE_TTL_MS) || (forceRefresh && age < minForceIntervalMs)) {
      return { ...existingL1.data, _cacheStatus: 'memory' };
    }
  }

  if (!forceRefresh) {
    const l2 = readL2Cache(key) || (slim ? readL2Cache(fullKey) : null);
    if (l2) {
      L1_CACHE.set(key, { timestamp: l2.timestamp, date: l2.date, data: l2.data });
      if (!slim) {
        L1_CACHE.set(aliasSlimKey, { timestamp: l2.timestamp, date: l2.date, data: l2.data });
      }
      return { ...l2.data, _cacheStatus: 'storage' };
    }
  }

  if (INFLIGHT.has(key)) {
    return INFLIGHT.get(key);
  }
  if (slim && INFLIGHT.has(fullKey)) {
    return INFLIGHT.get(fullKey);
  }

  const registerAliasSlim = !slim && !INFLIGHT.has(aliasSlimKey);

  const requestPromise = (async () => {
    const f = API_CONFIG.openMeteoFields;
    const params = new URLSearchParams({
      latitude: Number(lat).toFixed(4),
      longitude: Number(lon).toFixed(4),
      timezone: API_CONFIG.timezone,
      forecast_days: String(slim ? API_CONFIG.forecastDays.slim : API_CONFIG.forecastDays.full),
      minutely_15: f.minutely15.join(','),
      models: API_CONFIG.weatherModel,
    });

    if (!slim) {
      params.set('current', f.current.join(','));
      params.set('hourly', f.hourly.join(','));
      params.set('daily', f.daily.join(','));
      params.set('past_hours', String(API_CONFIG.pastHours));
    }

    const url = `${API_CONFIG.weatherBaseUrl}?${params.toString()}`;
    let responseData = null;

    const fetchOpts = {
      signal: AbortSignal.timeout(API_CONFIG.timeouts.weather),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    };

    try {
      const res = await fetch(url, fetchOpts);
      if (res.status === 429) {
        const cached = existingL1?.data || readL2Cache(key)?.data;
        if (cached) return { ...cached, _cacheStatus: 'storage' };
        throw new Error(tr('weatherService.rateLimit', {}, 'Open-Meteo limiet (429) — probeer over enkele seconden opnieuw'));
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      responseData = await res.json();
      responseData._modelKind = 'primary';
      responseData._modelUsed = API_CONFIG.weatherModelLabels.primary;
    } catch (err) {
      if (String(err.message).includes('429')) throw err;
      // Fallback naar best_match als knmi_seamless tijdelijk een fout geeft
      console.warn('KNMI model fallback geactiveerd:', err.message);
      params.delete('models');
      const fallbackUrl = `${API_CONFIG.weatherBaseUrl}?${params.toString()}`;
      const res2 = await fetch(fallbackUrl, {
        signal: AbortSignal.timeout(API_CONFIG.timeouts.weather),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!res2.ok) {
        const cached = existingL1?.data || readL2Cache(key)?.data;
        if (cached) return { ...cached, _cacheStatus: 'storage' };
        throw new Error(tr('weatherService.fetchFailed', { status: res2.status }, `Weerdata ophalen mislukt (${res2.status})`));
      }
      responseData = await res2.json();
      responseData._modelKind = 'fallback';
      responseData._modelUsed = API_CONFIG.weatherModelLabels.fallback;
    }

    const fetchedTs = Date.now();
    const fetchedDate = getTodayDateString();
    responseData._fetchedAt = new Date(fetchedTs).toISOString();
    responseData._cacheStatus = 'network';
    L1_CACHE.set(key, { timestamp: fetchedTs, date: fetchedDate, data: responseData });
    writeL2Cache(key, responseData, fetchedTs, fetchedDate);
    if (!slim) {
      L1_CACHE.set(aliasSlimKey, { timestamp: fetchedTs, date: fetchedDate, data: responseData });
      writeL2Alias(aliasSlimKey, key, fetchedTs, fetchedDate);
    }
    return responseData;
  })();

  INFLIGHT.set(key, requestPromise);
  if (registerAliasSlim) INFLIGHT.set(aliasSlimKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    INFLIGHT.delete(key);
    if (registerAliasSlim && INFLIGHT.get(aliasSlimKey) === requestPromise) {
      INFLIGHT.delete(aliasSlimKey);
    }
  }
}

  function extractSlotFromForecast(forecast, targetDate) {
  const targetMs = targetDate.getTime();

  // 1. Probeer eerst minutely_15 (kwartierdata)
  if (forecast?.minutely_15?.time?.length) {
    const times = forecast.minutely_15.time;
    let bestIdx = -1;
    let bestDiff = Infinity;

    for (let i = 0; i < times.length; i++) {
      const tMs = new Date(times[i]).getTime();
      const diff = Math.abs(tMs - targetMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1 && bestDiff <= API_CONFIG.slotMatchMaxDiffMs) {
      const m = forecast.minutely_15;
      const temp = m.temperature_2m?.[bestIdx];
      const rain = m.precipitation?.[bestIdx];
      const gusts = m.wind_gusts_10m?.[bestIdx];
      if (temp != null) {
        return {
          temp: Number(temp),
          apparentTemp: Number(m.apparent_temperature?.[bestIdx] ?? temp),
          rainMm: Number(rain ?? WEATHER_DEFAULTS.rainMm),
          rainProb: Number(
            m.precipitation_probability?.[bestIdx] ??
              (rain > THRESHOLDS.RAIN.TRACE_MM ? WEATHER_DEFAULTS.fallbackWetProb : WEATHER_DEFAULTS.rainProb)
          ),
          wmoCode: Number(m.weather_code?.[bestIdx] ?? 0),
          windSpeedKmh: Number(m.wind_speed_10m?.[bestIdx] ?? 0),
          gustsKmh: Number(gusts ?? m.wind_speed_10m?.[bestIdx] ?? 0),
          windDirDeg: Number(m.wind_direction_10m?.[bestIdx] ?? WEATHER_DEFAULTS.windDirDeg),
          visibilityM: Number(m.visibility?.[bestIdx] ?? WEATHER_DEFAULTS.visibilityM),
          sourceGranularity: '15-min KNMI',
          matchedTime: times[bestIdx],
        };
      }
    }
  }

  // 2. Fallback naar hourly
  if (forecast?.hourly?.time?.length) {
    const times = forecast.hourly.time;
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < times.length; i++) {
      const diff = Math.abs(new Date(times[i]).getTime() - targetMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const h = forecast.hourly;
    const temp = h.temperature_2m?.[bestIdx] ?? WEATHER_DEFAULTS.temp;
    return {
      temp: Number(temp),
      apparentTemp: Number(h.apparent_temperature?.[bestIdx] ?? temp),
      rainMm: Number(h.precipitation?.[bestIdx] ?? WEATHER_DEFAULTS.rainMm),
      rainProb: Number(h.precipitation_probability?.[bestIdx] ?? WEATHER_DEFAULTS.rainProb),
      wmoCode: Number(h.weather_code?.[bestIdx] ?? WEATHER_DEFAULTS.wmoCode),
      windSpeedKmh: Number(h.wind_speed_10m?.[bestIdx] ?? WEATHER_DEFAULTS.windSpeedKmh),
      gustsKmh: Number(h.wind_gusts_10m?.[bestIdx] ?? WEATHER_DEFAULTS.gustsKmh),
      windDirDeg: Number(h.wind_direction_10m?.[bestIdx] ?? WEATHER_DEFAULTS.windDirDeg),
      visibilityM: Number(h.visibility?.[bestIdx] ?? WEATHER_DEFAULTS.visibilityM),
      sourceGranularity: 'Uurdata',
      matchedTime: times[bestIdx],
    };
  }

  return {
    ...WEATHER_DEFAULTS,
    sourceGranularity: 'Standaard',
    matchedTime: targetDate.toISOString(),
  };
}

  async function searchDutchCities(query) {
  const clean = (query || '').trim();
  const qLower = clean.toLowerCase();

  const localMatches = NL_CITIES.filter(
    (c) => !qLower || c.name.toLowerCase().includes(qLower) || c.province.toLowerCase().includes(qLower)
  ).slice(0, API_CONFIG.citySuggestionLimit);

  if (clean.length < API_CONFIG.geocodeMinQueryLength) {
    return localMatches;
  }

  const l1Geo = GEOCODE_CACHE.get(qLower);
  if (l1Geo && Date.now() - l1Geo.timestamp < API_CONFIG.cache.geocodeTtlMs) {
    return l1Geo.results;
  }

  try {
    const rawGeo = localStorage.getItem(APP_META.geocodeCachePrefix + qLower);
    if (rawGeo) {
      const parsedGeo = JSON.parse(rawGeo);
      if (parsedGeo && Date.now() - parsedGeo.timestamp < API_CONFIG.cache.geocodeTtlMs && Array.isArray(parsedGeo.results)) {
        GEOCODE_CACHE.set(qLower, parsedGeo);
        return parsedGeo.results;
      }
    }
  } catch {
    // Ignore geocode cache errors
  }

  try {
    const url = `${API_CONFIG.geocodingBaseUrl}?name=${encodeURIComponent(clean)}&count=${API_CONFIG.geocodeCount}&language=nl&format=json&countryCode=NL`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(API_CONFIG.timeouts.geocode),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) return localMatches;
    const data = await res.json();
    const remote = (data.results || []).map((r) => ({
      name: r.name,
      province: r.admin1 || tr('weatherService.netherlands', {}, 'Nederland'),
      lat: r.latitude,
      lon: r.longitude,
    }));

    const merged = [...localMatches];
    for (const item of remote) {
      if (!merged.some((m) => m.name.toLowerCase() === item.name.toLowerCase())) {
        merged.push(item);
      }
    }
    const finalList = merged.slice(0, API_CONFIG.citySuggestionLimit);
    const cacheEntry = { timestamp: Date.now(), results: finalList };
    GEOCODE_CACHE.set(qLower, cacheEntry);
    try {
      localStorage.setItem(APP_META.geocodeCachePrefix + qLower, JSON.stringify(cacheEntry));
    } catch {
      // Ignore storage errors
    }
    return finalList;
  } catch {
    return localMatches;
  }
}

  async function detectCurrentCity() {
  if (!navigator.geolocation) {
    throw new Error(tr('weatherService.geoUnsupported', {}, 'Geolocatie wordt niet ondersteund door deze browser.'));
  }

  const pos = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: API_CONFIG.timeouts.geolocation,
    });
  });

  const { latitude: lat, longitude: lon } = pos.coords;

  // Zoek dichtstbijzijnde bekende Nederlandse stad of Nominatim reverse geocode
  let nearest = NL_CITIES[0];
  let bestDist = Infinity;
  for (const c of NL_CITIES) {
    const d = Math.hypot(c.lat - lat, c.lon - lon);
    if (d < bestDist) {
      bestDist = d;
      nearest = c;
    }
  }

  let cityName = nearest.name;
  try {
    const revUrl = `${API_CONFIG.reverseGeocodeBaseUrl}?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=nl`;
    const res = await fetch(revUrl, {
      signal: AbortSignal.timeout(API_CONFIG.timeouts.reverseGeocode),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (res.ok) {
      const json = await res.json();
      cityName =
        json.address?.city ||
        json.address?.town ||
        json.address?.village ||
        json.address?.municipality ||
        cityName;
    }
  } catch {
    // Gebruik dichtstbijzijnde stad als fallback
  }

  return { name: cityName, lat, lon };
}

  global.GRIP = global.GRIP || {};
  global.GRIP.WeatherService = {
    pruneStaleWeatherCache,
    clearAllApiCaches,
    fetchPointForecast,
    extractSlotFromForecast,
    searchDutchCities,
    detectCurrentCity,
  };
})(window);
