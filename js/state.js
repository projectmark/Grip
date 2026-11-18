/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Profiel-, Backup- & State Manager (localStorage)
   ========================================================================== */

(function (global) {
  'use strict';

  const { APP_META, DEFAULT_SETTINGS, FUEL_CONFIG, VALIDATION_BOUNDS, createDefaultProfile } = global.GRIP.Config;

  function sanitizeString(val, fallback, maxLen = VALIDATION_BOUNDS.maxStringLength) {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

  function sanitizeSettings(raw, allowSimple = false) {
  const base = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  return {
    theme: VALIDATION_BOUNDS.validThemes.includes(raw.theme) ? raw.theme : base.theme,
    activeView: VALIDATION_BOUNDS.validViews.includes(raw.activeView) ? raw.activeView : base.activeView,
    dayMode: VALIDATION_BOUNDS.validDayModes.includes(raw.dayMode) ? raw.dayMode : base.dayMode,
    hideIntermediateScores:
      typeof raw.hideIntermediateScores === 'boolean' ? raw.hideIntermediateScores : base.hideIntermediateScores,
    simpleMode: allowSimple ? Boolean(raw.simpleMode) : false,
    fullscreenMode: allowSimple ? Boolean(raw.fullscreenMode) : false,
  };
}

  function sanitizeFuelSettings(raw) {
  const base = {
    pumpMode: FUEL_CONFIG.defaultPumpMode,
    unmannedDiscount: FUEL_CONFIG.defaultUnmannedDiscount,
    highwayMarkup: FUEL_CONFIG.defaultHighwayMarkup,
    manualPrices: { ...FUEL_CONFIG.manualDefaults },
    chartRange: FUEL_CONFIG.defaultChartRange,
    workdaysPerWeek: FUEL_CONFIG.defaultWorkdaysPerWeek,
    motoSharePercent: FUEL_CONFIG.defaultMotoSharePercent,
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const mp = raw.manualPrices && typeof raw.manualPrices === 'object' ? raw.manualPrices : {};
  const mpBounds = VALIDATION_BOUNDS.manualFuelPrice;
  return {
    pumpMode: VALIDATION_BOUNDS.validPumpModes.includes(raw.pumpMode) ? raw.pumpMode : base.pumpMode,
    unmannedDiscount: clampNumber(
      raw.unmannedDiscount,
      VALIDATION_BOUNDS.unmannedDiscount.min,
      VALIDATION_BOUNDS.unmannedDiscount.max,
      base.unmannedDiscount
    ),
    highwayMarkup: clampNumber(
      raw.highwayMarkup,
      VALIDATION_BOUNDS.highwayMarkup.min,
      VALIDATION_BOUNDS.highwayMarkup.max,
      base.highwayMarkup
    ),
    manualPrices: {
      euro95: clampNumber(mp.euro95, mpBounds.min, mpBounds.max, base.manualPrices.euro95),
      super98: clampNumber(mp.super98, mpBounds.min, mpBounds.max, base.manualPrices.super98),
      diesel: clampNumber(mp.diesel, mpBounds.min, mpBounds.max, base.manualPrices.diesel),
    },
    chartRange: VALIDATION_BOUNDS.validChartRanges.includes(Number(raw.chartRange))
      ? Number(raw.chartRange)
      : base.chartRange,
    workdaysPerWeek: Math.round(
      clampNumber(
        raw.workdaysPerWeek,
        VALIDATION_BOUNDS.workdaysPerWeek.min,
        VALIDATION_BOUNDS.workdaysPerWeek.max,
        base.workdaysPerWeek
      )
    ),
    motoSharePercent: Math.round(
      clampNumber(
        raw.motoSharePercent,
        VALIDATION_BOUNDS.motoSharePercent.min,
        VALIDATION_BOUNDS.motoSharePercent.max,
        base.motoSharePercent
      )
    ),
  };
}

  function createInitialState() {
  const defaultProfile = createDefaultProfile();
  return {
    schemaVersion: 2,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    settings: sanitizeSettings(DEFAULT_SETTINGS, true),
    fuelSettings: sanitizeFuelSettings(null),
  };
}

function sanitizeProfile(raw, fallbackId) {
  const safeFallbackId = sanitizeString(fallbackId, `prof_${Date.now()}`);
  const safeId = sanitizeString(raw?.id, safeFallbackId);
  const base = createDefaultProfile({ id: safeId });
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const validTolerances = VALIDATION_BOUNDS.validRainTolerances;
  const validWp = VALIDATION_BOUNDS.validWaterproofLevels;

  const legacyToNewTolerance = (legacyVal) => {
    if (legacyVal === 'avoid') return 'strict_dry';
    if (legacyVal === 'all_weather') return 'all_weather';
    if (legacyVal === 'flexible') return 'short_shower';
    return null;
  };

  const morningTol = validTolerances.includes(raw.preferences?.morningRainTolerance)
    ? raw.preferences.morningRainTolerance
    : legacyToNewTolerance(raw.preferences?.rainTolerance) || base.preferences.morningRainTolerance;

  const eveningTol = validTolerances.includes(raw.preferences?.eveningRainTolerance)
    ? raw.preferences.eveningRainTolerance
    : legacyToNewTolerance(raw.preferences?.rainTolerance) || base.preferences.eveningRainTolerance;

  const rawZones = raw.gearZones || {};
  const legacyGear = raw.gear || {};

  const migratedJacketWarmth = rawZones.jacket?.warmth
    || (legacyGear.jacket_mesh ? 'mesh' : legacyGear.jacket_textile ? 'winter' : base.gearZones.jacket.warmth);
  const migratedJacketWp = rawZones.jacket?.waterproof
    || (legacyGear.jacket_goretex ? 'waterproof' : base.gearZones.jacket.waterproof);

  const migratedPantsWarmth = rawZones.pants?.warmth || base.gearZones.pants.warmth;
  const migratedPantsWp = rawZones.pants?.waterproof
    || (legacyGear.jacket_goretex ? 'waterproof' : base.gearZones.pants.waterproof);

  const migratedGlovesWarmth = rawZones.gloves?.warmth
    || (legacyGear.gloves_heated
      ? 'heated'
      : legacyGear.gloves_winter
        ? 'winter'
        : legacyGear.gloves_summer
          ? 'summer'
          : base.gearZones.gloves.warmth);
  const migratedGlovesWp = rawZones.gloves?.waterproof || base.gearZones.gloves.waterproof;
  const migratedBootsWp = rawZones.boots?.waterproof
    || (legacyGear.jacket_goretex ? 'waterproof' : base.gearZones.boots.waterproof);

  const workdays = Array.isArray(raw.route?.workdays)
    ? [...new Set(raw.route.workdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
    : [];

  return {
    id: safeId,
    name: sanitizeString(raw.name, base.name),
    riderTag: sanitizeString(raw.riderTag, base.riderTag),
    route: {
      origin: {
        name: sanitizeString(raw.route?.origin?.name, base.route.origin.name),
        lat: clampNumber(
          raw.route?.origin?.lat,
          VALIDATION_BOUNDS.latitude.min,
          VALIDATION_BOUNDS.latitude.max,
          base.route.origin.lat
        ),
        lon: clampNumber(
          raw.route?.origin?.lon,
          VALIDATION_BOUNDS.longitude.min,
          VALIDATION_BOUNDS.longitude.max,
          base.route.origin.lon
        ),
      },
      destination: {
        name: sanitizeString(raw.route?.destination?.name, base.route.destination.name),
        lat: clampNumber(
          raw.route?.destination?.lat,
          VALIDATION_BOUNDS.latitude.min,
          VALIDATION_BOUNDS.latitude.max,
          base.route.destination.lat
        ),
        lon: clampNumber(
          raw.route?.destination?.lon,
          VALIDATION_BOUNDS.longitude.min,
          VALIDATION_BOUNDS.longitude.max,
          base.route.destination.lon
        ),
      },
      morningTime: /^\d{2}:\d{2}$/.test(raw.route?.morningTime) ? raw.route.morningTime : base.route.morningTime,
      eveningTime: /^\d{2}:\d{2}$/.test(raw.route?.eveningTime) ? raw.route.eveningTime : base.route.eveningTime,
      workdays: workdays.length ? workdays : base.route.workdays,
    },
    preferences: {
      morningRainTolerance: morningTol,
      eveningRainTolerance: eveningTol,
      minTemp: clampNumber(
        raw.preferences?.minTemp,
        VALIDATION_BOUNDS.minTemp.min,
        VALIDATION_BOUNDS.minTemp.max,
        base.preferences.minTemp
      ),
      maxGusts: clampNumber(
        raw.preferences?.maxGusts,
        VALIDATION_BOUNDS.maxGusts.min,
        VALIDATION_BOUNDS.maxGusts.max,
        base.preferences.maxGusts
      ),
    },
    gearZones: {
      jacket: {
        warmth: VALIDATION_BOUNDS.validJacketWarmth.includes(migratedJacketWarmth)
          ? migratedJacketWarmth
          : base.gearZones.jacket.warmth,
        waterproof: validWp.includes(migratedJacketWp)
          ? migratedJacketWp
          : base.gearZones.jacket.waterproof,
      },
      pants: {
        warmth: VALIDATION_BOUNDS.validPantsWarmth.includes(migratedPantsWarmth)
          ? migratedPantsWarmth
          : base.gearZones.pants.warmth,
        waterproof: validWp.includes(migratedPantsWp)
          ? migratedPantsWp
          : base.gearZones.pants.waterproof,
      },
      gloves: {
        warmth: VALIDATION_BOUNDS.validGlovesWarmth.includes(migratedGlovesWarmth)
          ? migratedGlovesWarmth
          : base.gearZones.gloves.warmth,
        waterproof: validWp.includes(migratedGlovesWp)
          ? migratedGlovesWp
          : base.gearZones.gloves.waterproof,
      },
      boots: {
        waterproof: validWp.includes(migratedBootsWp)
          ? migratedBootsWp
          : base.gearZones.boots.waterproof,
      },
    },
    gear: {
      rain_jacket: Boolean(legacyGear.rain_jacket ?? legacyGear.extra_rainsuit ?? base.gear.rain_jacket),
      rain_pants: Boolean(legacyGear.rain_pants ?? legacyGear.extra_rainsuit ?? base.gear.rain_pants),
      rain_overshoes: Boolean(legacyGear.rain_overshoes ?? base.gear.rain_overshoes),
      extra_pinlock: Boolean(legacyGear.extra_pinlock ?? base.gear.extra_pinlock),
      extra_sunvisor: Boolean(legacyGear.extra_sunvisor ?? base.gear.extra_sunvisor),
      extra_collar: Boolean(legacyGear.extra_collar ?? base.gear.extra_collar),
    },
    garage: {
      motorcycle: {
        presetId: sanitizeString(raw.garage?.motorcycle?.presetId, base.garage.motorcycle.presetId),
        name: sanitizeString(raw.garage?.motorcycle?.name, base.garage.motorcycle.name),
        consumption: clampNumber(
          raw.garage?.motorcycle?.consumption,
          VALIDATION_BOUNDS.motoConsumption.min,
          VALIDATION_BOUNDS.motoConsumption.max,
          base.garage.motorcycle.consumption
        ),
        tankLiters: clampNumber(
          raw.garage?.motorcycle?.tankLiters,
          VALIDATION_BOUNDS.motoTankLiters.min,
          VALIDATION_BOUNDS.motoTankLiters.max,
          base.garage.motorcycle.tankLiters
        ),
        fuelType: VALIDATION_BOUNDS.validFuelTypes.includes(raw.garage?.motorcycle?.fuelType)
          ? raw.garage.motorcycle.fuelType
          : base.garage.motorcycle.fuelType,
      },
      car: {
        presetId: sanitizeString(raw.garage?.car?.presetId, base.garage.car.presetId),
        name: sanitizeString(raw.garage?.car?.name, base.garage.car.name),
        consumption: clampNumber(
          raw.garage?.car?.consumption,
          VALIDATION_BOUNDS.carConsumption.min,
          VALIDATION_BOUNDS.carConsumption.max,
          base.garage.car.consumption
        ),
        tankLiters: clampNumber(
          raw.garage?.car?.tankLiters,
          VALIDATION_BOUNDS.carTankLiters.min,
          VALIDATION_BOUNDS.carTankLiters.max,
          base.garage.car.tankLiters
        ),
        fuelType: VALIDATION_BOUNDS.validFuelTypes.includes(raw.garage?.car?.fuelType)
          ? raw.garage.car.fuelType
          : base.garage.car.fuelType,
      },
    },
  };
}

function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

class StateStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    const initial = createInitialState();
    try {
      const raw = localStorage.getItem(APP_META.storageKey);
      if (!raw) return initial;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return initial;

      const profiles = Array.isArray(parsed.profiles) && parsed.profiles.length
        ? parsed.profiles
            .slice(0, VALIDATION_BOUNDS.maxProfiles)
            .map((p, idx) => sanitizeProfile(p, `profile_${idx + 1}`))
        : initial.profiles;

      const activeExists = profiles.some((p) => p.id === parsed.activeProfileId);

      return {
        schemaVersion: 2,
        activeProfileId: activeExists ? parsed.activeProfileId : profiles[0].id,
        profiles,
        settings: sanitizeSettings(parsed.settings, true),
        fuelSettings: sanitizeFuelSettings(parsed.fuelSettings),
      };
    } catch (err) {
      console.warn('Kon lokale state niet laden, defaults gebruikt:', err);
      return initial;
    }
  }

  save() {
    try {
      localStorage.setItem(APP_META.storageKey, JSON.stringify(this.state));
    } catch (err) {
      console.warn('Kon state niet opslaan in localStorage:', err);
    }
    this.notify();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  getActiveProfile() {
    return this.state.profiles.find((p) => p.id === this.state.activeProfileId) || this.state.profiles[0];
  }

  setActiveProfile(profileId) {
    if (this.state.profiles.some((p) => p.id === profileId)) {
      this.state.activeProfileId = profileId;
      this.save();
    }
  }

  updateActiveProfile(updater) {
    const idx = this.state.profiles.findIndex((p) => p.id === this.state.activeProfileId);
    if (idx === -1) return;
    const clone = structuredClone(this.state.profiles[idx]);
    updater(clone);
    this.state.profiles[idx] = sanitizeProfile(clone, clone.id);
    this.save();
  }

  createProfile(name = 'Nieuw Profiel', baseFromActive = true) {
    if (this.state.profiles.length >= VALIDATION_BOUNDS.maxProfiles) {
      throw new Error(`Maximaal ${VALIDATION_BOUNDS.maxProfiles} profielen bereikt.`);
    }
    const base = baseFromActive ? structuredClone(this.getActiveProfile()) : createDefaultProfile();
    const id = `profile_${Date.now()}`;
    const newProfile = sanitizeProfile({
      ...base,
      id,
      name,
      riderTag: baseFromActive ? 'Kopie profiel' : 'Persoonlijk profiel',
    }, id);
    this.state.profiles.push(newProfile);
    this.state.activeProfileId = id;
    this.save();
    return newProfile;
  }

  deleteProfile(profileId) {
    if (this.state.profiles.length <= 1) {
      return false;
    }
    this.state.profiles = this.state.profiles.filter((p) => p.id !== profileId);
    if (this.state.activeProfileId === profileId) {
      this.state.activeProfileId = this.state.profiles[0].id;
    }
    this.save();
    return true;
  }

  updateSettings(partial) {
    this.state.settings = sanitizeSettings({ ...this.state.settings, ...(partial || {}) }, true);
    this.save();
  }

  updateFuelSettings(partial) {
    this.state.fuelSettings = sanitizeFuelSettings({
      ...this.state.fuelSettings,
      ...(partial || {}),
      manualPrices: {
        ...this.state.fuelSettings.manualPrices,
        ...(partial?.manualPrices || {}),
      },
    });
    this.save();
  }

  resetToDefaults() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (
          k &&
          (k === APP_META.storageKey ||
            k === APP_META.fuelCacheKey ||
            k.startsWith(APP_META.weatherCachePrefix))
        ) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    this.state = createInitialState();
    this.save();
    return this.state;
  }

  exportBackupPayload() {
    return {
      app: 'GRIP-RideOrDie',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      data: structuredClone(this.state),
    };
  }

  importBackupJson(jsonText) {
    if (typeof jsonText !== 'string' || jsonText.length > VALIDATION_BOUNDS.maxBackupBytes) {
      throw new Error('Back-upbestand is te groot of ongeldig.');
    }
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Ongeldig JSON-formaat in back-upbestand.');
    }
    const payload = parsed.data && parsed.app === 'GRIP-RideOrDie' ? parsed.data : parsed;
    if (!payload || !Array.isArray(payload.profiles) || payload.profiles.length === 0) {
      throw new Error('Ongeldig back-upbestand: geen geldige profielen gevonden.');
    }

    const sanitizedProfiles = payload.profiles
      .slice(0, VALIDATION_BOUNDS.maxProfiles)
      .map((p, idx) => sanitizeProfile(p, p?.id || `imported_${idx + 1}`));
    const activeExists = sanitizedProfiles.some((p) => p.id === payload.activeProfileId);

    this.state = {
      schemaVersion: 2,
      activeProfileId: activeExists ? payload.activeProfileId : sanitizedProfiles[0].id,
      profiles: sanitizedProfiles,
      settings: sanitizeSettings(payload.settings, false),
      fuelSettings: sanitizeFuelSettings(payload.fuelSettings),
    };

    this.save();
    return sanitizedProfiles.length;
  }
}

  const store = new StateStore();

  global.GRIP = global.GRIP || {};
  global.GRIP.State = { store };
})(window);
