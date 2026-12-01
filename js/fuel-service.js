/* ==========================================================================
   Grip - Ride Or Die — CBS StatLine 80416NED & Brandstofcalculator
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, FUEL_CONFIG, FUEL_TYPES_META } = global.GRIP.Config;

const FUEL_CACHE_TTL_MS = API_CONFIG.cache.fuelTtlMs;
let L1_FUEL_CACHE = null;
let FUEL_INFLIGHT = null;
const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.t(key, params) : fallback);

  function clearFuelCache() {
  L1_FUEL_CACHE = null;
  try {
    localStorage.removeItem(APP_META.fuelCacheKey);
  } catch {
    // Ignore storage errors
  }
}

// Realistische fallback-reeks (90 dagen) indien CBS OData tijdelijk niet bereikbaar of geblokkeerd is
function buildFallbackSeries() {
  const days = [];
  const today = new Date();
  const { euro95: e95, super98: e98, diesel: dsl } = FUEL_CONFIG.fallbackBasePrices;

  for (let i = FUEL_CONFIG.fallbackDaysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const wave = Math.sin(i * 0.22) * 0.025 + Math.cos(i * 0.09) * 0.015;
    days.push({
      date: d.toISOString().slice(0, 10),
      euro95: Number((e95 + wave).toFixed(3)),
      super98: Number((e98 + wave * 1.05).toFixed(3)),
      diesel: Number((dsl + wave * 0.9).toFixed(3)),
    });
  }
  return days;
}

function parseCbsPeriod(periodStr) {
  // Format uit CBS 80416NED bijv. "2026JJ00" of "2026MM11" of "2026W46" of "20261115"
  const clean = String(periodStr || '').trim();
  if (/^\d{4}JJ/.test(clean)) return null; // Jaargemiddelden overslaan
  if (/^\d{8}$/.test(clean)) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  }
  const mMatch = clean.match(/^(\d{4})MM(\d{2})$/);
  if (mMatch) return `${mMatch[1]}-${mMatch[2]}-15`;
  return clean;
}

  async function fetchFuelPrices(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && L1_FUEL_CACHE) {
    const ttl = L1_FUEL_CACHE.isFallback ? API_CONFIG.cache.fallbackRetryMs : FUEL_CACHE_TTL_MS;
    if (now - L1_FUEL_CACHE.timestamp < ttl) {
      return { ...L1_FUEL_CACHE.data, _cacheStatus: L1_FUEL_CACHE.isFallback ? 'fallback' : 'memory' };
    }
  } else if (forceRefresh && L1_FUEL_CACHE && now - L1_FUEL_CACHE.timestamp < API_CONFIG.minForceIntervalMs) {
    return { ...L1_FUEL_CACHE.data, _cacheStatus: L1_FUEL_CACHE.isFallback ? 'fallback' : 'memory' };
  }

  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(APP_META.fuelCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.timestamp < FUEL_CACHE_TTL_MS && parsed.data?.series?.length) {
          L1_FUEL_CACHE = { timestamp: parsed.timestamp, isFallback: false, data: parsed.data };
          return { ...parsed.data, _cacheStatus: 'storage' };
        }
      }
    } catch {
      // Negeer corrupte cache
    }
  }

  if (FUEL_INFLIGHT) {
    return FUEL_INFLIGHT;
  }

  FUEL_INFLIGHT = (async () => {
    try {
      // CBS StatLine 80416NED: Filter op laatste cbsLookbackDays dagen (ODataApi ondersteunt geen $orderby desc op Perioden)
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - FUEL_CONFIG.cbsLookbackDays);
      const sinceStr = sinceDate.toISOString().slice(0, 10).replace(/-/g, '');
      const url = `${API_CONFIG.cbsBaseUrl}?$filter=Perioden%20ge%20'${sinceStr}'`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(API_CONFIG.timeouts.cbs),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        priority: 'low',
      });
      if (!res.ok) throw new Error(`CBS HTTP ${res.status}`);
      const json = await res.json();
      const rows = Array.isArray(json?.value) ? json.value : [];

      const series = [];
      for (const row of rows) {
        const parsedDate = parseCbsPeriod(row.Perioden);
        if (!parsedDate) continue;
        const euro95 = Number(row.BenzineEuro95_1 ?? row.Euro95_1 ?? 0);
        const diesel = Number(row.Diesel_2 ?? row.Diesel_3 ?? 0);
        if (!euro95 || euro95 < 1.0) continue;
        const super98 = Number(row.Superplus98_3 ?? row.BenzineSuperPlus_2 ?? euro95 + FUEL_CONFIG.super98Spread);
        series.push({
          date: parsedDate,
          euro95: Number(euro95.toFixed(3)),
          super98: Number(super98.toFixed(3)),
          diesel: Number((diesel || euro95 - 0.05).toFixed(3)),
        });
      }

      if (series.length < 5) {
        throw new Error('Onvoldoende CBS dagdata ontvangen');
      }

      series.sort((a, b) => a.date.localeCompare(b.date));
      const latest = series[series.length - 1];
      const fetchedTs = Date.now();
      const data = {
        source: tr('fuelService.sourceCbs', {}, 'CBS StatLine (80416NED)'),
        isFallback: false,
        updatedAt: new Date(fetchedTs).toISOString(),
        latest,
        series,
      };

      L1_FUEL_CACHE = { timestamp: fetchedTs, isFallback: false, data };
      try {
        localStorage.setItem(APP_META.fuelCacheKey, JSON.stringify({ timestamp: fetchedTs, data }));
      } catch {
        // Ignore storage quota
      }
      return { ...data, _cacheStatus: 'network' };
    } catch (err) {
      console.warn('CBS StatLine fallback gebruikt:', err.message);
      const series = buildFallbackSeries();
      const fallbackData = {
        source: tr('fuelService.sourceFallback', {}, 'Referentie NL dagkoers (offline/fallback)'),
        isFallback: true,
        updatedAt: new Date().toISOString(),
        latest: series[series.length - 1],
        series,
      };
      L1_FUEL_CACHE = { timestamp: Date.now(), isFallback: true, data: fallbackData };
      return { ...fallbackData, _cacheStatus: 'fallback' };
    }
  })();

  try {
    return await FUEL_INFLIGHT;
  } finally {
    FUEL_INFLIGHT = null;
  }
}

  function getEffectiveLiterPrices(fuelData, fuelSettings) {
  const latest = fuelData?.latest || FUEL_CONFIG.fallbackBasePrices;
  const mode = fuelSettings?.pumpMode || 'unmanned';

  if (mode === 'manual') {
    return {
      euro95: Number(fuelSettings.manualPrices?.euro95 ?? latest.euro95),
      super98: Number(fuelSettings.manualPrices?.super98 ?? latest.super98),
      diesel: Number(fuelSettings.manualPrices?.diesel ?? latest.diesel),
      modeLabel: tr('fuelService.modeManual', {}, 'Handmatige pompprijs'),
      offsetEur: 0,
    };
  }

  let offset = 0;
  let modeLabel = tr('fuelService.modeCbs', {}, 'CBS gemiddelde');
  if (mode === 'unmanned') {
    offset = -Math.abs(Number(fuelSettings.unmannedDiscount ?? FUEL_CONFIG.defaultUnmannedDiscount));
    modeLabel = tr('fuelService.modeUnmanned', { ct: Math.round(offset * 100) }, `Onbemande pomp (${Math.round(offset * 100)} ct/L)`);
  } else if (mode === 'highway') {
    offset = Math.abs(Number(fuelSettings.highwayMarkup ?? FUEL_CONFIG.defaultHighwayMarkup));
    modeLabel = tr('fuelService.modeHighway', { ct: Math.round(offset * 100) }, `Snelwegpomp (+${Math.round(offset * 100)} ct/L)`);
  }

  return {
    euro95: Math.max(0.8, Number((latest.euro95 + offset).toFixed(3))),
    super98: Math.max(0.8, Number((latest.super98 + offset).toFixed(3))),
    diesel: Math.max(0.8, Number((latest.diesel + offset).toFixed(3))),
    modeLabel,
    offsetEur: offset,
  };
}

  function computeVehicleFuelComparison(profile, effectivePrices, oneWayKm, fuelSettings) {
  const moto = profile.garage.motorcycle;
  const car = profile.garage.car;
  const distOneWay = Math.max(1, Number(oneWayKm || FUEL_CONFIG.defaultOneWayKm));
  const distRoundTrip = Math.max(0.2, distOneWay * 2);

  const workdaysPerWeek = Number(fuelSettings?.workdaysPerWeek ?? FUEL_CONFIG.defaultWorkdaysPerWeek);
  const motoShare = Number(fuelSettings?.motoSharePercent ?? FUEL_CONFIG.defaultMotoSharePercent) / 100;
  const annualWorkdays = workdaysPerWeek * FUEL_CONFIG.workweeksPerYear;

  const calcVehicle = (v) => {
    const safeConsumption = Math.max(0.5, Number(v.consumption) || 5.0);
    const safeTankLiters = Math.max(1, Number(v.tankLiters) || 15.0);
    const pricePerLiter = Math.max(0.5, Number(effectivePrices[v.fuelType] ?? effectivePrices.euro95) || 2.0);
    const litersPerKm = safeConsumption / 100;
    const costPerKm = litersPerKm * pricePerLiter;
    const fullTankCost = safeTankLiters * pricePerLiter;
    const reserveFillCost = safeTankLiters * FUEL_CONFIG.reserveFillFraction * pricePerLiter;
    const rangeKm = Math.round((safeTankLiters / safeConsumption) * 100);
    const singleTripCost = distOneWay * costPerKm;
    const roundTripCost = distRoundTrip * costPerKm;
    const tripsPerFullTank = Math.floor(rangeKm / distRoundTrip);

    return {
      ...v,
      consumption: safeConsumption,
      tankLiters: safeTankLiters,
      pricePerLiter,
      costPerKm,
      fullTankCost,
      reserveFillCost,
      rangeKm,
      singleTripCost,
      roundTripCost,
      tripsPerFullTank,
    };
  };

  const motoStats = calcVehicle(moto);
  const carStats = calcVehicle(car);

  const dailyDiff = carStats.roundTripCost - motoStats.roundTripCost;
  const annualMotoDays = annualWorkdays * motoShare;
  const monthlyDiff = (dailyDiff * annualMotoDays) / 12;
  const annualDiff = dailyDiff * annualMotoDays;

  const fuelLabelFor = (fuelType) =>
    global.GRIP.I18n
      ? global.GRIP.I18n.tFuelType(fuelType).label
      : FUEL_TYPES_META[fuelType]?.label || FUEL_TYPES_META.euro95.label;

  return {
    distanceOneWayKm: distOneWay,
    distanceRoundTripKm: distRoundTrip,
    moto: { ...motoStats, fuelLabel: fuelLabelFor(moto.fuelType) },
    car: { ...carStats, fuelLabel: fuelLabelFor(car.fuelType) },
    dailyDiff,
    monthlyDiff,
    annualDiff,
    annualMotoDays: Math.round(annualMotoDays),
  };
}

  global.GRIP = global.GRIP || {};
  global.GRIP.FuelService = {
    clearFuelCache,
    fetchFuelPrices,
    getEffectiveLiterPrices,
    computeVehicleFuelComparison,
  };
})(window);
