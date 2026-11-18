/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Profiel-, Backup- & State Manager (localStorage)
   ========================================================================== */

(function (global) {
  'use strict';

  const { APP_META, createDefaultProfile, FUEL_CONFIG } = global.GRIP.Config;

  function createInitialState() {
  const defaultProfile = createDefaultProfile();
  return {
    schemaVersion: 2,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    settings: {
      theme: 'light', // 'light' | 'auto' | 'dark'
      activeView: 'cockpit', // 'cockpit' | 'route' | 'garage' | 'profiles' | 'settings'
      dayMode: 'today', // 'today' | 'next_workday'
      hideIntermediateScores: true,
      simpleMode: false,
      fullscreenMode: false,
    },
    fuelSettings: {
      pumpMode: 'unmanned', // 'unmanned' | 'cbs' | 'highway' | 'manual'
      unmannedDiscount: 0.10,
      highwayMarkup: 0.15,
      manualPrices: { ...FUEL_CONFIG.manualDefaults },
      chartRange: 30, // 30 | 90
      workdaysPerWeek: 4,
      motoSharePercent: 75,
    },
  };
}

function sanitizeProfile(raw, fallbackId) {
  const base = createDefaultProfile({ id: fallbackId || raw?.id || `prof_${Date.now()}` });
  if (!raw || typeof raw !== 'object') return base;

  const validTolerances = ['strict_dry', 'short_shower', 'moderate_rain', 'all_weather'];
  const validWp = ['none', 'shower_ok', 'waterproof'];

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
    || (legacyGear.jacket_mesh ? 'mesh' : legacyGear.jacket_textile ? 'winter' : 'allround');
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

  return {
    id: String(raw.id || base.id),
    name: String(raw.name || base.name).slice(0, 60),
    riderTag: String(raw.riderTag || base.riderTag).slice(0, 60),
    route: {
      origin: {
        name: String(raw.route?.origin?.name || base.route.origin.name),
        lat: Number(raw.route?.origin?.lat ?? base.route.origin.lat),
        lon: Number(raw.route?.origin?.lon ?? base.route.origin.lon),
      },
      destination: {
        name: String(raw.route?.destination?.name || base.route.destination.name),
        lat: Number(raw.route?.destination?.lat ?? base.route.destination.lat),
        lon: Number(raw.route?.destination?.lon ?? base.route.destination.lon),
      },
      morningTime: /^\d{2}:\d{2}$/.test(raw.route?.morningTime) ? raw.route.morningTime : base.route.morningTime,
      eveningTime: /^\d{2}:\d{2}$/.test(raw.route?.eveningTime) ? raw.route.eveningTime : base.route.eveningTime,
      workdays: Array.isArray(raw.route?.workdays) && raw.route.workdays.length
        ? raw.route.workdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : base.route.workdays,
    },
    preferences: {
      morningRainTolerance: morningTol,
      eveningRainTolerance: eveningTol,
      minTemp: clampNumber(raw.preferences?.minTemp, 0, 18, base.preferences.minTemp),
      maxGusts: clampNumber(raw.preferences?.maxGusts, 35, 80, base.preferences.maxGusts),
    },
    gearZones: {
      jacket: {
        warmth: ['mesh', 'allround', 'winter'].includes(migratedJacketWarmth) ? migratedJacketWarmth : 'winter',
        waterproof: validWp.includes(migratedJacketWp) ? migratedJacketWp : 'shower_ok',
      },
      pants: {
        warmth: ['jeans', 'allround', 'winter'].includes(migratedPantsWarmth) ? migratedPantsWarmth : 'winter',
        waterproof: validWp.includes(migratedPantsWp) ? migratedPantsWp : 'none',
      },
      gloves: {
        warmth: ['summer', 'mid', 'winter', 'heated'].includes(migratedGlovesWarmth) ? migratedGlovesWarmth : 'heated',
        waterproof: validWp.includes(migratedGlovesWp) ? migratedGlovesWp : 'waterproof',
      },
      boots: {
        waterproof: validWp.includes(migratedBootsWp) ? migratedBootsWp : 'shower_ok',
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
        presetId: String(raw.garage?.motorcycle?.presetId || base.garage.motorcycle.presetId),
        name: String(raw.garage?.motorcycle?.name || base.garage.motorcycle.name),
        consumption: clampNumber(raw.garage?.motorcycle?.consumption, 1.5, 20, base.garage.motorcycle.consumption),
        tankLiters: clampNumber(raw.garage?.motorcycle?.tankLiters, 4, 45, base.garage.motorcycle.tankLiters),
        fuelType: ['euro95', 'super98', 'diesel'].includes(raw.garage?.motorcycle?.fuelType)
          ? raw.garage.motorcycle.fuelType
          : base.garage.motorcycle.fuelType,
      },
      car: {
        presetId: String(raw.garage?.car?.presetId || base.garage.car.presetId),
        name: String(raw.garage?.car?.name || base.garage.car.name),
        consumption: clampNumber(raw.garage?.car?.consumption, 2, 25, base.garage.car.consumption),
        tankLiters: clampNumber(raw.garage?.car?.tankLiters, 15, 110, base.garage.car.tankLiters),
        fuelType: ['euro95', 'super98', 'diesel'].includes(raw.garage?.car?.fuelType)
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
      if (!parsed || typeof parsed !== 'object') return initial;

      const profiles = Array.isArray(parsed.profiles) && parsed.profiles.length
        ? parsed.profiles.map((p, idx) => sanitizeProfile(p, `profile_${idx + 1}`))
        : initial.profiles;

      const activeExists = profiles.some((p) => p.id === parsed.activeProfileId);

      return {
        schemaVersion: 2,
        activeProfileId: activeExists ? parsed.activeProfileId : profiles[0].id,
        profiles,
        settings: {
          ...initial.settings,
          ...(parsed.settings || {}),
        },
        fuelSettings: {
          ...initial.fuelSettings,
          ...(parsed.fuelSettings || {}),
          manualPrices: {
            ...initial.fuelSettings.manualPrices,
            ...(parsed.fuelSettings?.manualPrices || {}),
          },
        },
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
    this.state.settings = { ...this.state.settings, ...partial };
    this.save();
  }

  updateFuelSettings(partial) {
    this.state.fuelSettings = {
      ...this.state.fuelSettings,
      ...partial,
      manualPrices: {
        ...this.state.fuelSettings.manualPrices,
        ...(partial.manualPrices || {}),
      },
    };
    this.save();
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
    const parsed = JSON.parse(jsonText);
    const payload = parsed?.data && parsed?.app === 'GRIP-RideOrDie' ? parsed.data : parsed;
    if (!payload || !Array.isArray(payload.profiles) || payload.profiles.length === 0) {
      throw new Error('Ongeldig back-upbestand: geen geldige profielen gevonden.');
    }

    const sanitizedProfiles = payload.profiles.map((p, idx) => sanitizeProfile(p, p.id || `imported_${idx + 1}`));
    const activeExists = sanitizedProfiles.some((p) => p.id === payload.activeProfileId);

    const initial = createInitialState();
    this.state = {
      schemaVersion: 2,
      activeProfileId: activeExists ? payload.activeProfileId : sanitizedProfiles[0].id,
      profiles: sanitizedProfiles,
      settings: {
        ...initial.settings,
        ...(payload.settings || {}),
        simpleMode: false,
      },
      fuelSettings: {
        ...initial.fuelSettings,
        ...(payload.fuelSettings || {}),
        manualPrices: {
          ...initial.fuelSettings.manualPrices,
          ...(payload.fuelSettings?.manualPrices || {}),
        },
      },
    };

    this.save();
    return sanitizedProfiles.length;
  }
}

  const store = new StateStore();

  global.GRIP = global.GRIP || {};
  global.GRIP.State = { store };
})(window);
