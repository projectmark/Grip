/* ==========================================================================
   Grip - Ride Or Die — CBS StatLine 80416NED & Brandstofcalculator
   ========================================================================== */

(function (global) {
  'use strict';

  const { API_CONFIG, APP_META, FUEL_CONFIG, FUEL_TYPES_META } = global.GRIP.Config;
  const { createTieredCache } = global.GRIP.CacheStore;

  const fuelStore = createTieredCache({
    exactStorageKey: APP_META.fuelCacheKey,
    ttlMs: API_CONFIG.cache.fuelTtlMs,
    fallbackRetryMs: API_CONFIG.cache.fallbackRetryMs,
    minForceIntervalMs: API_CONFIG.minForceIntervalMs,
    validate: (entry) => Boolean(entry?.data?.series?.length),
  });
  const FUEL_CACHE_KEY = 'latest';
  const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.tr(key, params, fallback) : fallback);

  function clearFuelCache() {
    fuelStore.clear();
  }

  // Realistische fallback-reeks (90 dagen) indien CBS OData tijdelijk niet bereikbaar of nog onderweg is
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

  function buildFallbackFuelPayload() {
    const series = buildFallbackSeries();
    return {
      source: tr('fuelService.sourceFallback', {}, 'Referentie NL dagkoers (offline/fallback)'),
      isFallback: true,
      updatedAt: new Date().toISOString(),
      latest: series[series.length - 1],
      series,
      _cacheStatus: 'fallback',
    };
  }

  function peekCachedFuelPrices() {
    const existingL1 = fuelStore.getL1(FUEL_CACHE_KEY, false);
    if (existingL1) {
      return { ...existingL1.data, _cacheStatus: existingL1.isFallback ? 'fallback' : 'memory' };
    }
    const l2 = fuelStore.readL2(FUEL_CACHE_KEY);
    if (l2) {
      fuelStore.setL1(FUEL_CACHE_KEY, l2.data, { timestamp: l2.timestamp, isFallback: false });
      return { ...l2.data, _cacheStatus: 'storage' };
    }
    return { ...buildFallbackFuelPayload(), _isProvisional: true };
  }

  function parseCbsPeriod(periodStr) {
    const clean = String(periodStr || '').trim();
    if (/^\d{4}JJ/.test(clean)) return null;
    if (/^\d{8}$/.test(clean)) {
      return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
    }
    const mMatch = clean.match(/^(\d{4})MM(\d{2})$/);
    if (mMatch) return `${mMatch[1]}-${mMatch[2]}-15`;
    return clean;
  }

  async function fetchFuelPrices(forceRefresh = false) {
    const existingL1 = fuelStore.getL1(FUEL_CACHE_KEY, forceRefresh);
    if (existingL1) {
      return { ...existingL1.data, _cacheStatus: existingL1.isFallback ? 'fallback' : 'memory' };
    }

    if (!forceRefresh) {
      const l2 = fuelStore.readL2(FUEL_CACHE_KEY);
      if (l2) {
        fuelStore.setL1(FUEL_CACHE_KEY, l2.data, { timestamp: l2.timestamp, isFallback: false });
        return { ...l2.data, _cacheStatus: 'storage' };
      }
    }

    if (fuelStore.getInflight(FUEL_CACHE_KEY)) {
      return fuelStore.getInflight(FUEL_CACHE_KEY);
    }

    const requestPromise = (async () => {
      try {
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

        fuelStore.setL1(FUEL_CACHE_KEY, data, { timestamp: fetchedTs, isFallback: false });
        fuelStore.writeL2(FUEL_CACHE_KEY, { timestamp: fetchedTs, data });
        return { ...data, _cacheStatus: 'network' };
      } catch (err) {
        console.warn('CBS StatLine fallback gebruikt:', err.message);
        const fallbackData = buildFallbackFuelPayload();
        fuelStore.setL1(FUEL_CACHE_KEY, fallbackData, { timestamp: Date.now(), isFallback: true });
        return fallbackData;
      }
    })();

    fuelStore.setInflight(FUEL_CACHE_KEY, requestPromise);
    try {
      return await requestPromise;
    } finally {
      fuelStore.deleteInflight(FUEL_CACHE_KEY);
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
    peekCachedFuelPrices,
    fetchFuelPrices,
    getEffectiveLiterPrices,
    computeVehicleFuelComparison,
  };
})(window);
