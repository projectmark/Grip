/* ==========================================================================
   GRIP (Ride Or Die 2.0) — KNMI Harmonie-AROME 2km Weerdienst (Open-Meteo)
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, NL_CITIES, WEATHER_DEFAULTS } = global.GRIP.Config;

const L1_CACHE = new Map();
const INFLIGHT = new Map();
const CACHE_TTL_MS = API_CONFIG.cache.weatherTtlMs;

  function pruneStaleWeatherCache() {
  const today = getTodayDateString();
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(APP_META.weatherCachePrefix)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k));
        if (!parsed || parsed.date !== today || Date.now() - parsed.timestamp > CACHE_TTL_MS) {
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

function coordKey(lat, lon, slim = false) {
  const dec = slim ? 1 : 2;
  return `${Number(lat).toFixed(dec)}_${Number(lon).toFixed(dec)}`;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readL2Cache(key) {
  try {
    const raw = localStorage.getItem(APP_META.weatherCachePrefix + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.timestamp || !parsed.date) return null;
    if (parsed.date !== getTodayDateString()) return null;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeL2Cache(key, data) {
  try {
    localStorage.setItem(
      APP_META.weatherCachePrefix + key,
      JSON.stringify({
        timestamp: Date.now(),
        date: getTodayDateString(),
        data,
      })
    );
  } catch {
    // Quota overschreden -> stilletjes overslaan
  }
}

  async function fetchPointForecast(lat, lon, options = {}) {
  const { slim = false, forceRefresh = false } = options;
  const key = `${coordKey(lat, lon, slim)}_${slim ? 'slim' : 'full'}`;
  const fullKey = `${coordKey(lat, lon, false)}_full`;
  const minForceIntervalMs = API_CONFIG.minForceIntervalMs;

  const existingL1 = L1_CACHE.get(key) || (slim ? L1_CACHE.get(fullKey) : null);
  if (existingL1 && existingL1.date === getTodayDateString()) {
    const age = Date.now() - existingL1.timestamp;
    if ((!forceRefresh && age < CACHE_TTL_MS) || (forceRefresh && age < minForceIntervalMs)) {
      return existingL1.data;
    }
  }

  if (!forceRefresh) {
    const l2 = readL2Cache(key);
    if (l2) {
      L1_CACHE.set(key, { timestamp: Date.now(), date: getTodayDateString(), data: l2 });
      return l2;
    }
  }

  if (INFLIGHT.has(key)) {
    return INFLIGHT.get(key);
  }
  if (slim && INFLIGHT.has(fullKey)) {
    return INFLIGHT.get(fullKey);
  }

  const requestPromise = (async () => {
    const minutelyVars = [
      'temperature_2m',
      'apparent_temperature',
      'precipitation',
      'precipitation_probability',
      'weather_code',
      'wind_speed_10m',
      'wind_gusts_10m',
      'wind_direction_10m',
      'visibility',
    ].join(',');

    const params = new URLSearchParams({
      latitude: Number(lat).toFixed(4),
      longitude: Number(lon).toFixed(4),
      timezone: API_CONFIG.timezone,
      forecast_days: slim ? '3' : '7',
      minutely_15: minutelyVars,
      models: API_CONFIG.weatherModel,
    });

    if (!slim) {
      params.set(
        'current',
        'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure,is_day'
      );
      params.set(
        'hourly',
        'temperature_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,uv_index,visibility'
      );
      params.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset'
      );
      params.set('past_hours', '3');
    }

    const url = `${API_CONFIG.weatherBaseUrl}?${params.toString()}`;
    let responseData = null;

    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(API_CONFIG.timeouts.weather) });
      if (res.status === 429) {
        const cached = existingL1?.data || readL2Cache(key);
        if (cached) return cached;
        throw new Error('Open-Meteo limiet (429) — probeer over enkele seconden opnieuw');
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      responseData = await res.json();
      responseData._modelUsed = 'KNMI Harmonie-AROME 2km (knmi_seamless)';
    } catch (err) {
      if (String(err.message).includes('429')) throw err;
      // Fallback naar best_match als knmi_seamless tijdelijk een fout geeft
      console.warn('KNMI model fallback geactiveerd:', err.message);
      params.delete('models');
      const fallbackUrl = `${API_CONFIG.weatherBaseUrl}?${params.toString()}`;
      const res2 = await fetch(fallbackUrl, { signal: AbortSignal.timeout(API_CONFIG.timeouts.weather) });
      if (!res2.ok) {
        const cached = existingL1?.data || readL2Cache(key);
        if (cached) return cached;
        throw new Error(`Weerdata ophalen mislukt (${res2.status})`);
      }
      responseData = await res2.json();
      responseData._modelUsed = 'Open-Meteo Best Match (fallback)';
    }

    responseData._fetchedAt = new Date().toISOString();
    L1_CACHE.set(key, { timestamp: Date.now(), date: getTodayDateString(), data: responseData });
    writeL2Cache(key, responseData);
    return responseData;
  })();

  INFLIGHT.set(key, requestPromise);
  try {
    return await requestPromise;
  } finally {
    INFLIGHT.delete(key);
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
          rainMm: Number(rain ?? 0),
          rainProb: Number(m.precipitation_probability?.[bestIdx] ?? (rain > 0.05 ? 70 : 10)),
          wmoCode: Number(m.weather_code?.[bestIdx] ?? 0),
          windSpeedKmh: Number(m.wind_speed_10m?.[bestIdx] ?? 0),
          gustsKmh: Number(gusts ?? m.wind_speed_10m?.[bestIdx] ?? 0),
          windDirDeg: Number(m.wind_direction_10m?.[bestIdx] ?? 225),
          visibilityM: Number(m.visibility?.[bestIdx] ?? 10000),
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

  if (clean.length < 2) {
    return localMatches;
  }

  try {
    const url = `${API_CONFIG.geocodingBaseUrl}?name=${encodeURIComponent(clean)}&count=${API_CONFIG.geocodeCount}&language=nl&format=json&countryCode=NL`;
    const res = await fetch(url, { signal: AbortSignal.timeout(API_CONFIG.timeouts.geocode) });
    if (!res.ok) return localMatches;
    const data = await res.json();
    const remote = (data.results || []).map((r) => ({
      name: r.name,
      province: r.admin1 || 'Nederland',
      lat: r.latitude,
      lon: r.longitude,
    }));

    const merged = [...localMatches];
    for (const item of remote) {
      if (!merged.some((m) => m.name.toLowerCase() === item.name.toLowerCase())) {
        merged.push(item);
      }
    }
    return merged.slice(0, API_CONFIG.citySuggestionLimit);
  } catch {
    return localMatches;
  }
}

  async function detectCurrentCity() {
  if (!navigator.geolocation) {
    throw new Error('Geolocatie wordt niet ondersteund door deze browser.');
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
    const res = await fetch(revUrl, { signal: AbortSignal.timeout(API_CONFIG.timeouts.reverseGeocode) });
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
    fetchPointForecast,
    extractSlotFromForecast,
    searchDutchCities,
    detectCurrentCity,
  };
})(window);
