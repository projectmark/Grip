/* ==========================================================================
   Grip - Ride Or Die — KNMI Harmonie-AROME 2km Weerdienst (Open-Meteo)
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, NL_CITIES, THRESHOLDS, WEATHER_DEFAULTS } = global.GRIP.Config;
  const { clearAllCaches, createTieredCache, getAmsterdamDateString, pruneStaleCaches } = global.GRIP.CacheStore;

  const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.tr(key, params, fallback) : fallback);

  function buildEpochArray(timeStrings) {
    const arr = new Float64Array(timeStrings.length);
    for (let i = 0; i < timeStrings.length; i++) {
      arr[i] = Date.parse(timeStrings[i]);
    }
    return arr;
  }

  function attachParsedTimestamps(forecast) {
    if (!forecast || typeof forecast !== 'object') return forecast;
    if (forecast.minutely_15?.time?.length && !forecast.minutely_15._epochMs) {
      Object.defineProperty(forecast.minutely_15, '_epochMs', {
        value: buildEpochArray(forecast.minutely_15.time),
        configurable: true,
      });
    }
    if (forecast.hourly?.time?.length && !forecast.hourly._epochMs) {
      Object.defineProperty(forecast.hourly, '_epochMs', {
        value: buildEpochArray(forecast.hourly.time),
        configurable: true,
      });
    }
    return forecast;
  }

  const weatherStore = createTieredCache({
    prefix: APP_META.weatherCachePrefix,
    ttlMs: API_CONFIG.cache.weatherTtlMs,
    minForceIntervalMs: API_CONFIG.minForceIntervalMs,
    requireSameDay: true,
    validate: (entry) => Boolean(entry?.data),
    onHydrate: attachParsedTimestamps,
  });

  const geocodeStore = createTieredCache({
    prefix: APP_META.geocodeCachePrefix,
    ttlMs: API_CONFIG.cache.geocodeTtlMs,
    validate: (entry) => Array.isArray(entry?.data),
  });

  function pruneStaleWeatherCache() {
    pruneStaleCaches();
  }

  function clearAllApiCaches() {
    clearAllCaches();
  }

  function coordKey(lat, lon, slim = false) {
    const dec = slim ? API_CONFIG.coordDecimals.slim : API_CONFIG.coordDecimals.full;
    return `${Number(lat).toFixed(dec)}_${Number(lon).toFixed(dec)}`;
  }

  async function fetchPointForecast(lat, lon, options = {}) {
    const { slim = false, forceRefresh = false } = options;
    const fullKey = `${coordKey(lat, lon, false)}_full`;
    const aliasSlimKey = `${coordKey(lat, lon, true)}_slim`;
    const key = slim ? aliasSlimKey : fullKey;

    const existingL1 = weatherStore.getL1(key, forceRefresh) || (slim ? weatherStore.getL1(fullKey, forceRefresh) : null);
    if (existingL1) {
      return { ...existingL1.data, _cacheStatus: 'memory' };
    }

    if (!forceRefresh) {
      const l2 = weatherStore.readL2(key) || (slim ? weatherStore.readL2(fullKey) : null);
      if (l2) {
        weatherStore.setL1(key, l2.data, { timestamp: l2.timestamp, date: l2.date });
        if (!slim) {
          weatherStore.setL1(aliasSlimKey, l2.data, { timestamp: l2.timestamp, date: l2.date });
        }
        return { ...l2.data, _cacheStatus: 'storage' };
      }
    }

    if (weatherStore.getInflight(key)) {
      return weatherStore.getInflight(key);
    }
    if (slim && weatherStore.getInflight(fullKey)) {
      return weatherStore.getInflight(fullKey);
    }

    const registerAliasSlim = !slim && !weatherStore.getInflight(aliasSlimKey);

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

      const readEmergencyCached = () =>
        weatherStore.l1.get(key)?.data ||
        (slim ? weatherStore.l1.get(fullKey)?.data : null) ||
        weatherStore.readL2(key)?.data ||
        (slim ? weatherStore.readL2(fullKey)?.data : null);

      try {
        const res = await fetch(url, fetchOpts);
        if (res.status === 429) {
          const cached = readEmergencyCached();
          if (cached) return { ...cached, _cacheStatus: 'storage' };
          throw new Error(tr('weatherService.rateLimit', {}, 'Open-Meteo limiet (429) — probeer over enkele seconden opnieuw'));
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        responseData = await res.json();
        responseData._modelKind = 'primary';
        responseData._modelUsed = API_CONFIG.weatherModelLabels.primary;
      } catch (err) {
        if (String(err.message).includes('429')) throw err;
        console.warn('KNMI model fallback geactiveerd:', err.message);
        params.delete('models');
        const fallbackUrl = `${API_CONFIG.weatherBaseUrl}?${params.toString()}`;
        const res2 = await fetch(fallbackUrl, {
          signal: AbortSignal.timeout(API_CONFIG.timeouts.weather),
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        if (!res2.ok) {
          const cached = readEmergencyCached();
          if (cached) return { ...cached, _cacheStatus: 'storage' };
          throw new Error(tr('weatherService.fetchFailed', { status: res2.status }, `Weerdata ophalen mislukt (${res2.status})`));
        }
        responseData = await res2.json();
        responseData._modelKind = 'fallback';
        responseData._modelUsed = API_CONFIG.weatherModelLabels.fallback;
      }

      const fetchedTs = Date.now();
      const fetchedDate = getAmsterdamDateString(new Date(fetchedTs));
      responseData._fetchedAt = new Date(fetchedTs).toISOString();
      responseData._cacheStatus = 'network';
      attachParsedTimestamps(responseData);

      weatherStore.setL1(key, responseData, { timestamp: fetchedTs, date: fetchedDate });
      weatherStore.writeL2(key, { timestamp: fetchedTs, date: fetchedDate, data: responseData });
      if (!slim) {
        weatherStore.setL1(aliasSlimKey, responseData, { timestamp: fetchedTs, date: fetchedDate });
        weatherStore.writeL2Alias(aliasSlimKey, key, fetchedTs, fetchedDate);
      }
      return responseData;
    })();

    weatherStore.setInflight(key, requestPromise);
    if (registerAliasSlim) weatherStore.setInflight(aliasSlimKey, requestPromise);
    try {
      return await requestPromise;
    } finally {
      weatherStore.deleteInflight(key);
      if (registerAliasSlim && weatherStore.getInflight(aliasSlimKey) === requestPromise) {
        weatherStore.deleteInflight(aliasSlimKey);
      }
    }
  }

  function findClosestSlotIndex(epochArray, targetMs) {
    let bestIdx = -1;
    let bestDiff = Infinity;
    for (let i = 0; i < epochArray.length; i++) {
      const diff = Math.abs(epochArray[i] - targetMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return { bestIdx, bestDiff };
  }

  function extractSlotFromForecast(forecast, targetDate) {
    const targetMs = targetDate.getTime();
    attachParsedTimestamps(forecast);

    // 1. Probeer eerst minutely_15 (kwartierdata)
    if (forecast?.minutely_15?.time?.length) {
      const m = forecast.minutely_15;
      const { bestIdx, bestDiff } = findClosestSlotIndex(m._epochMs, targetMs);

      if (bestIdx !== -1 && bestDiff <= API_CONFIG.slotMatchMaxDiffMs) {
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
            matchedTime: m.time[bestIdx],
          };
        }
      }
    }

    // 2. Fallback naar hourly
    if (forecast?.hourly?.time?.length) {
      const h = forecast.hourly;
      const { bestIdx: rawIdx } = findClosestSlotIndex(h._epochMs, targetMs);
      const bestIdx = Math.max(0, rawIdx);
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
        matchedTime: h.time[bestIdx],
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

    const l1Geo = geocodeStore.getL1(qLower);
    if (l1Geo) {
      return l1Geo.data;
    }

    const l2Geo = geocodeStore.readL2(qLower);
    if (l2Geo) {
      geocodeStore.setL1(qLower, l2Geo.data, { timestamp: l2Geo.timestamp });
      return l2Geo.data;
    }

    if (geocodeStore.getInflight(qLower)) {
      return geocodeStore.getInflight(qLower);
    }

    const requestPromise = (async () => {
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
        const ts = Date.now();
        geocodeStore.setL1(qLower, finalList, { timestamp: ts });
        geocodeStore.writeL2(qLower, { timestamp: ts, data: finalList });
        return finalList;
      } catch {
        return localMatches;
      }
    })();

    geocodeStore.setInflight(qLower, requestPromise);
    try {
      return await requestPromise;
    } finally {
      geocodeStore.deleteInflight(qLower);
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
