/* ==========================================================================
   Grip - Ride Or Die — 15-Minuten Route Checkpoint & Woon-Werk Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, NL_CITIES, ROUTE_CONFIG, THRESHOLDS } = global.GRIP.Config;
  const { scoreCommuteTrip } = global.GRIP.ScoreEngine;
  const { extractSlotFromForecast, fetchPointForecast } = global.GRIP.WeatherService;

const ROUTE_CACHE = new Map();
const ROUTE_INFLIGHT = new Map();
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const CLOCK_FMT = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' });
const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.t(key, params) : fallback);

  function haversineKm(lat1, lon1, lat2, lon2) {
  const R = ROUTE_CONFIG.earthRadiusKm;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

  function computeBearingDeg(lat1, lon1, lat2, lon2) {
  if (Math.abs(lat1 - lat2) < 1e-6 && Math.abs(lon1 - lon2) < 1e-6) return 0;
  const y = Math.sin((lon2 - lon1) * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD);
  const x =
    Math.cos(lat1 * DEG_TO_RAD) * Math.sin(lat2 * DEG_TO_RAD) -
    Math.sin(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * Math.cos((lon2 - lon1) * DEG_TO_RAD);
  return (Math.atan2(y, x) * RAD_TO_DEG + 360) % 360;
}

  function getTargetCommuteDate(dayMode, workdays = ROUTE_CONFIG.defaultWorkdays) {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  if (dayMode !== 'next_workday') {
    return base;
  }

  const validDays = workdays.length ? workdays : ROUTE_CONFIG.defaultWorkdays;
  for (let i = 1; i <= 7; i++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + i);
    if (validDays.includes(candidate.getDay())) {
      return candidate;
    }
  }
  const tomorrow = new Date(base);
  tomorrow.setDate(base.getDate() + 1);
  return tomorrow;
}

  function combineDateAndTime(baseDate, timeStr) {
  const [hh, mm] = String(timeStr || ROUTE_CONFIG.defaultMorningTime).split(':').map(Number);
  const d = new Date(baseDate);
  d.setHours(Number.isFinite(hh) ? hh : 8, Number.isFinite(mm) ? mm : 0, 0, 0);
  return d;
}

  function shiftClockTime(timeStr, shiftMinutes) {
  const [hh, mm] = String(timeStr || ROUTE_CONFIG.defaultMorningTime).split(':').map(Number);
  const baseMin = (Number.isFinite(hh) ? hh : 8) * 60 + (Number.isFinite(mm) ? mm : 0);
  const totalMin = ((baseMin + Number(shiftMinutes || 0)) % 1440 + 1440) % 1440;
  const nextH = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const nextM = String(totalMin % 60).padStart(2, '0');
  return `${nextH}:${nextM}`;
}

  function formatClock(dateObj) {
  return global.GRIP.I18n ? global.GRIP.I18n.fmtDate(dateObj, 'clock') : CLOCK_FMT.format(dateObj);
}

  function clearRouteCache() {
  ROUTE_CACHE.clear();
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(APP_META.routeCachePrefix)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

function readRouteL2Cache(cacheKey) {
  try {
    const raw = localStorage.getItem(APP_META.routeCachePrefix + cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.timestamp || !parsed.data?.coordinates?.length) return null;
    if (Date.now() - parsed.timestamp > API_CONFIG.cache.routeTtlMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeRouteL2Cache(cacheKey, data, timestamp = Date.now()) {
  try {
    localStorage.setItem(
      APP_META.routeCachePrefix + cacheKey,
      JSON.stringify({ timestamp, data })
    );
  } catch {
    // Ignore quota errors
  }
}

  async function fetchRouteGeometry(origin, destination, options = {}) {
  const { forceRefresh = false } = options;
  const cacheKey = `${origin.lat.toFixed(4)},${origin.lon.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lon.toFixed(4)}`;
  const now = Date.now();

  const existingL1 = ROUTE_CACHE.get(cacheKey);
  if (existingL1) {
    const maxAge = existingL1.isFallback ? API_CONFIG.cache.fallbackRetryMs : API_CONFIG.cache.routeTtlMs;
    if ((!forceRefresh || existingL1.timestamp > now - API_CONFIG.minForceIntervalMs) && now - existingL1.timestamp < maxAge) {
      return { ...existingL1.data, _cacheStatus: existingL1.isFallback ? 'fallback' : 'memory' };
    }
  }

  if (!forceRefresh) {
    const l2 = readRouteL2Cache(cacheKey);
    if (l2) {
      ROUTE_CACHE.set(cacheKey, { timestamp: l2.timestamp, isFallback: false, data: l2.data });
      return { ...l2.data, _cacheStatus: 'storage' };
    }
  }

  const straightKm = haversineKm(origin.lat, origin.lon, destination.lat, destination.lon);
  if (straightKm < ROUTE_CONFIG.localTripMaxKm) {
    const localRoute = {
      kind: 'local',
      distanceKm: 0,
      durationMin: 0,
      coordinates: [
        [origin.lon, origin.lat],
        [destination.lon, destination.lat],
      ],
      source: tr('routeEngine.sourceLocal', {}, 'Lokale rit'),
      _cacheStatus: 'local',
    };
    ROUTE_CACHE.set(cacheKey, { timestamp: now, isFallback: false, data: localRoute });
    return localRoute;
  }

  if (ROUTE_INFLIGHT.has(cacheKey)) {
    return ROUTE_INFLIGHT.get(cacheKey);
  }

  const requestPromise = (async () => {
    try {
      const url = `${API_CONFIG.osrmBaseUrl}/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=simplified&geometries=geojson`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(API_CONFIG.timeouts.osrm),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
      const json = await res.json();
      const route = json?.routes?.[0];
      if (!route?.geometry?.coordinates?.length) throw new Error('Geen OSRM geometrie');

      const result = {
        kind: 'osrm',
        distanceKm: Math.round((route.distance / 1000) * 10) / 10,
        durationMin: Math.max(ROUTE_CONFIG.minOsrmDurationMin, Math.round(route.duration / 60)),
        coordinates: route.geometry.coordinates,
        source: tr('routeEngine.sourceOsrm', {}, 'OSRM (echte wegroute)'),
      };
      const ts = Date.now();
      ROUTE_CACHE.set(cacheKey, { timestamp: ts, isFallback: false, data: result });
      writeRouteL2Cache(cacheKey, result, ts);
      return { ...result, _cacheStatus: 'network' };
    } catch (err) {
      console.warn('OSRM fallback geactiveerd:', err.message);
      const estKm = Math.round(straightKm * ROUTE_CONFIG.fallbackRoadFactor * 10) / 10;
      const estMin = Math.max(ROUTE_CONFIG.minFallbackDurationMin, Math.round((estKm / ROUTE_CONFIG.fallbackSpeedKmh) * 60));
      const coords = [];
      const steps = ROUTE_CONFIG.fallbackSteps;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        coords.push([
          origin.lon + (destination.lon - origin.lon) * f,
          origin.lat + (destination.lat - origin.lat) * f,
        ]);
      }
      const fallback = {
        kind: 'fallback',
        distanceKm: estKm,
        durationMin: estMin,
        coordinates: coords,
        source: tr('routeEngine.sourceFallback', {}, 'Geschatte wegroute (offline fallback)'),
      };
      ROUTE_CACHE.set(cacheKey, { timestamp: Date.now(), isFallback: true, data: fallback });
      return { ...fallback, _cacheStatus: 'fallback' };
    }
  })();

  ROUTE_INFLIGHT.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    ROUTE_INFLIGHT.delete(cacheKey);
  }
}

function samplePolylineAtFraction(coordinates, fraction) {
  if (!coordinates || coordinates.length === 0) {
    return { lat: NL_CITIES[0].lat, lon: NL_CITIES[0].lon, bearingDeg: 0 };
  }
  if (coordinates.length === 1) {
    return { lat: coordinates[0][1], lon: coordinates[0][0], bearingDeg: 0 };
  }

  const segLengths = [];
  let totalLen = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lon1, lat1] = coordinates[i];
    const [lon2, lat2] = coordinates[i + 1];
    const d = haversineKm(lat1, lon1, lat2, lon2);
    segLengths.push(d);
    totalLen += d;
  }

  if (totalLen <= 0.001) {
    return { lat: coordinates[0][1], lon: coordinates[0][0], bearingDeg: 0 };
  }

  const targetDist = Math.max(0, Math.min(totalLen, fraction * totalLen));
  let walked = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (walked + segLen >= targetDist || i === segLengths.length - 1) {
      const localFrac = segLen > 0 ? Math.min(1, Math.max(0, (targetDist - walked) / segLen)) : 0;
      const [lon1, lat1] = coordinates[i];
      const [lon2, lat2] = coordinates[i + 1];
      return {
        lat: lat1 + (lat2 - lat1) * localFrac,
        lon: lon1 + (lon2 - lon1) * localFrac,
        bearingDeg: computeBearingDeg(lat1, lon1, lat2, lon2),
      };
    }
    walked += segLen;
  }

  const last = coordinates[coordinates.length - 1];
  const prev = coordinates[coordinates.length - 2];
  return {
    lat: last[1],
    lon: last[0],
    bearingDeg: computeBearingDeg(prev[1], prev[0], last[1], last[0]),
  };
}

function findNearestPlaceLabel(lat, lon, index, total, originName, destName) {
  if (index === 0) return tr('routeEngine.placeStart', { name: originName }, `Vertrek · ${originName}`);
  if (index === total - 1) return tr('routeEngine.placeEnd', { name: destName }, `Aankomst · ${destName}`);

  let closest = null;
  let minKm = Infinity;
  for (const city of NL_CITIES) {
    const d = haversineKm(lat, lon, city.lat, city.lon);
    if (d < minKm) {
      minKm = d;
      closest = city;
    }
  }
  if (closest && minKm <= ROUTE_CONFIG.nearestCityRadiusKm) {
    return tr('routeEngine.placeNear', { name: closest.name }, `Nabij ${closest.name}`);
  }
  return tr('routeEngine.placeWaypoint', { idx: index }, `Trajectpunt ${index}`);
}

  function build15MinCheckpoints(routeGeo, origin, destination, departureDate) {
  const durationMin = Math.max(0, routeGeo.durationMin);
  const distanceKm = Math.max(0, routeGeo.distanceKm);

  const offsets = [0];
  if (durationMin > 0) {
    const step = ROUTE_CONFIG.intervalMinutes;
    for (let m = step; m < durationMin - ROUTE_CONFIG.minTailMinutes; m += step) {
      offsets.push(m);
    }
    offsets.push(durationMin);
  }

  return offsets.map((offsetMin, idx) => {
    const fraction = durationMin > 0 ? offsetMin / durationMin : 0;
    const sample = samplePolylineAtFraction(routeGeo.coordinates, fraction);
    const arrivalDate = new Date(departureDate.getTime() + offsetMin * 60 * 1000);
    const kmAtPoint = Math.round(distanceKm * fraction * 10) / 10;
    return {
      index: idx,
      isStart: idx === 0,
      isEnd: idx === offsets.length - 1,
      offsetMin,
      kmAtPoint,
      lat: sample.lat,
      lon: sample.lon,
      bearingDeg: Math.round(sample.bearingDeg),
      arrivalDate,
      clockTime: formatClock(arrivalDate),
      areaLabel: findNearestPlaceLabel(sample.lat, sample.lon, idx, offsets.length, origin.name, destination.name),
    };
  });
}

  function computeCrosswind(gustsKmh, windDirDeg, roadBearingDeg) {
  const diff = ((windDirDeg - roadBearingDeg + 540) % 360) - 180;
  const absDiff = Math.abs(diff);
  const crosswindKmh = Math.abs(gustsKmh * Math.sin(diff * DEG_TO_RAD));

  let directionLabel = tr('routeEngine.crosswindMixed', {}, 'Mee/tegen');
  if (absDiff >= ROUTE_CONFIG.crosswindAngleMinDeg && absDiff <= ROUTE_CONFIG.crosswindAngleMaxDeg) {
    directionLabel = diff > 0
      ? tr('routeEngine.crosswindRight', {}, 'Zijwind rechts')
      : tr('routeEngine.crosswindLeft', {}, 'Zijwind links');
  } else if (absDiff < ROUTE_CONFIG.crosswindAngleMinDeg) {
    directionLabel = tr('routeEngine.tailwind', {}, 'Rugwind');
  } else {
    directionLabel = tr('routeEngine.headwind', {}, 'Tegenwind');
  }

  return {
    crosswindKmh: Math.round(crosswindKmh),
    relativeAngleDeg: Math.round(diff),
    directionLabel,
  };
}

  function computeSolarGlare(dateObj, lat, lon, roadBearingDeg) {
  // Compacte astronomische zonnestand (voldoende nauwkeurig voor laagstaande-zon waarschuwing)
  const startOfYear = new Date(dateObj.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((dateObj - startOfYear) / 86400000);
  const utcHours = dateObj.getUTCHours() + dateObj.getUTCMinutes() / 60;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const trueSolarTimeMin = (utcHours * 60 + eqTime + 4 * lon + 1440) % 1440;
  const hourAngleDeg = trueSolarTimeMin / 4 - 180;
  const haRad = hourAngleDeg * DEG_TO_RAD;
  const latRad = lat * DEG_TO_RAD;

  const sinAlt = Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
  const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD_TO_DEG;

  const cosAz =
    (Math.sin(decl) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * Math.cos(altitudeDeg * DEG_TO_RAD) || 1e-6);
  let azimuthDeg = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD_TO_DEG;
  if (hourAngleDeg > 0) azimuthDeg = 360 - azimuthDeg;

  const diffAz = Math.abs(((azimuthDeg - roadBearingDeg + 540) % 360) - 180);
  const hasGlare =
    altitudeDeg > 0.5 &&
    altitudeDeg <= THRESHOLDS.SOLAR.MAX_ALTITUDE_DEG &&
    diffAz <= THRESHOLDS.SOLAR.MAX_AZIMUTH_DIFF_DEG;

  return {
    hasGlare,
    altitudeDeg: Math.round(altitudeDeg),
    azimuthDeg: Math.round(azimuthDeg),
  };
}

async function fetchCheckpointsWeatherMap(checkpoints, forceRefresh = false) {
  // Dedupliceer coördinaten op ~0.12 graad (~10 km) zodat we spaarzaam met API calls omgaan
  const buckets = new Map();
  const dec = ROUTE_CONFIG.bucketDecimals;
  for (const cp of checkpoints) {
    const key = `${cp.lat.toFixed(dec)}_${cp.lon.toFixed(dec)}`;
    if (!buckets.has(key)) {
      buckets.set(key, { key, lat: cp.lat, lon: cp.lon });
    }
  }

  const entries = Array.from(buckets.values());
  const results = await Promise.all(
    entries.map(async (b) => {
      const forecast = await fetchPointForecast(b.lat, b.lon, { slim: true, forceRefresh });
      return [b.key, forecast];
    })
  );
  return new Map(results);
}

function hydrateCheckpointsWithForecasts(rawCheckpoints, forecastMap) {
  const dec = ROUTE_CONFIG.bucketDecimals;
  return rawCheckpoints.map((cp) => {
    const key = `${cp.lat.toFixed(dec)}_${cp.lon.toFixed(dec)}`;
    const forecast = forecastMap.get(key);
    const weather = extractSlotFromForecast(forecast, cp.arrivalDate);
    const cross = computeCrosswind(weather.gustsKmh, weather.windDirDeg, cp.bearingDeg);
    const solarGlare = computeSolarGlare(cp.arrivalDate, cp.lat, cp.lon, cp.bearingDeg);

    return {
      ...cp,
      weather,
      crosswindKmh: cross.crosswindKmh,
      windRelativeLabel: cross.directionLabel,
      solarGlare,
    };
  });
}

  function resolveRouteSourceLabel(routeGeo) {
  const kind =
    routeGeo?.kind ||
    (routeGeo?._cacheStatus === 'local'
      ? 'local'
      : routeGeo?._cacheStatus === 'fallback'
        ? 'fallback'
        : 'osrm');
  if (kind === 'local') return tr('routeEngine.sourceLocal', {}, 'Lokale rit');
  if (kind === 'fallback') return tr('routeEngine.sourceFallback', {}, 'Geschatte wegroute (offline fallback)');
  return tr('routeEngine.sourceOsrm', {}, 'OSRM (echte wegroute)');
}

  function scoreRouteWithCache({ direction, routeGeo, origin, destination, departureDate, forecastMap }, profile) {
  const rawCheckpoints = build15MinCheckpoints(routeGeo, origin, destination, departureDate);
  const hydratedCheckpoints = hydrateCheckpointsWithForecasts(rawCheckpoints, forecastMap);

  const scoredTrip = scoreCommuteTrip(
    {
      direction,
      label:
        direction === 'morning'
          ? tr('routeEngine.tripMorning', {}, 'Heenrit (naar werk)')
          : tr('routeEngine.tripEvening', {}, 'Terugrit (naar huis)'),
      origin,
      destination,
      departureDate,
      departureClock: formatClock(departureDate),
      arrivalClock: formatClock(new Date(departureDate.getTime() + routeGeo.durationMin * 60 * 1000)),
      distanceKm: routeGeo.distanceKm,
      durationMin: routeGeo.durationMin,
      routeSource: resolveRouteSourceLabel(routeGeo),
      routeCacheStatus: routeGeo._cacheStatus || 'network',
      checkpoints: hydratedCheckpoints,
    },
    profile
  );

  // Bereken alternatieve vertrektijden (hergebruikt dezelfde routeGeo en forecastMap — 0 extra API calls!)
  const alternatives = computeDepartureAlternatives(
    { direction, routeGeo, origin, destination, departureDate, forecastMap },
    profile
  );

  return {
    ...scoredTrip,
    alternatives,
    _routeGeo: routeGeo,
    _forecastMap: forecastMap,
  };
}

  async function evaluateCommuteTrip({
  direction, // 'morning' | 'evening'
  origin,
  destination,
  departureDate,
  profile,
  forceRefresh = false,
}) {
  const routeGeo = await fetchRouteGeometry(origin, destination, { forceRefresh });
  const rawCheckpoints = build15MinCheckpoints(routeGeo, origin, destination, departureDate);
  const forecastMap = await fetchCheckpointsWeatherMap(rawCheckpoints, forceRefresh);

  return scoreRouteWithCache(
    { direction, routeGeo, origin, destination, departureDate, forecastMap },
    profile
  );
}

  function rescoreCommuteTrip(existingTrip, departureDate, profile) {
  if (!existingTrip?._routeGeo || !existingTrip?._forecastMap) return null;
  return scoreRouteWithCache(
    {
      direction: existingTrip.direction,
      routeGeo: existingTrip._routeGeo,
      origin: existingTrip.origin,
      destination: existingTrip.destination,
      departureDate: departureDate || existingTrip.departureDate,
      forecastMap: existingTrip._forecastMap,
    },
    profile
  );
}

  function computeDepartureAlternatives({ direction = 'morning', routeGeo, origin, destination, departureDate, forecastMap }, profile) {
  const offsets = ROUTE_CONFIG.departureAlternativeOffsets;
  let bestFound = false;

  const list = offsets.map((shiftMin) => {
    const altDep = new Date(departureDate.getTime() + shiftMin * 60 * 1000);
    const rawCps = build15MinCheckpoints(routeGeo, origin, destination, altDep);
    const hydrated = hydrateCheckpointsWithForecasts(rawCps, forecastMap);
    const scored = scoreCommuteTrip({ direction, checkpoints: hydrated }, profile);

    return {
      shiftMin,
      label: shiftMin === 0 ? tr('routeEngine.planned', {}, 'Gepland') : shiftMin > 0 ? `+${shiftMin}m` : `${shiftMin}m`,
      clockTime: formatClock(altDep),
      score: scored.score,
      verdict: scored.verdict,
      maxRainMm: scored.summary.maxRainMm,
      bestAlternative: false,
    };
  });

  const planned = list.find((a) => a.shiftMin === 0);
  // Eerste optie met maxRain < bestAltRainMaxMm en score >= bestAltScoreMin wordt bestAlternative
  for (const item of list) {
    if (
      !bestFound &&
      item.shiftMin !== 0 &&
      item.maxRainMm < ROUTE_CONFIG.bestAltRainMaxMm &&
      item.score >= ROUTE_CONFIG.bestAltScoreMin
    ) {
      if (!planned || planned.score < ROUTE_CONFIG.bestAltScoreMin || planned.maxRainMm >= ROUTE_CONFIG.bestAltRainMaxMm) {
        item.bestAlternative = true;
        bestFound = true;
      }
    }
  }

  // Tweede kans: als gepland < bestAltScoreMin en geen 80+ gevonden, markeer hoogste winst >= secondAltMinGain
  if (!bestFound && planned && planned.score < ROUTE_CONFIG.bestAltScoreMin) {
    let bestAlt = null;
    for (const item of list) {
      if (item.shiftMin !== 0 && item.score >= planned.score + ROUTE_CONFIG.secondAltMinGain) {
        if (!bestAlt || item.score > bestAlt.score) bestAlt = item;
      }
    }
    if (bestAlt) bestAlt.bestAlternative = true;
  }

  return list;
}

  global.GRIP = global.GRIP || {};
  global.GRIP.RouteEngine = {
    haversineKm,
    computeBearingDeg,
    getTargetCommuteDate,
    combineDateAndTime,
    shiftClockTime,
    formatClock,
    clearRouteCache,
    fetchRouteGeometry,
    build15MinCheckpoints,
    computeCrosswind,
    computeSolarGlare,
    evaluateCommuteTrip,
    rescoreCommuteTrip,
    computeDepartureAlternatives,
  };
})(window);
