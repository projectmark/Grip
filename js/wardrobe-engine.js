/* ==========================================================================
   Grip - Ride Or Die — WardrobeEngine 3.0
   Regulier vs. Waterdicht (Gore-Tex), Seizoensgrenzen & Kast-matching
   ========================================================================== */

(function (global) {
  'use strict';

  const { DEDUCTION_RULES, THRESHOLDS, WARDROBE_CONFIG } = global.GRIP.Config;

  const EXPOSURE_RANK = { DRY: 0, LIGHT_RAIN: 1, REAL_RAIN: 2, HEAVY_RAIN: 3 };

  const tr = (key, params, fallback) => (global.GRIP.I18n ? global.GRIP.I18n.tr(key, params, fallback) : fallback);
  const trFmt = (num, dec = 1) =>
    global.GRIP.I18n ? global.GRIP.I18n.fmtNum(num, dec) : Number(num || 0).toFixed(dec).replace('.', ',');
  const getZoneText = (zoneCfg) => {
    const id = typeof zoneCfg === 'string' ? zoneCfg : zoneCfg?.id;
    if (global.GRIP.I18n) return global.GRIP.I18n.tZone(id);
    const fb = typeof zoneCfg === 'object' ? zoneCfg : WARDROBE_CONFIG.zones.find((z) => z.id === id);
    return { label: fb?.label || id, singular: fb?.singular || id };
  };
  const trBuiltIn = (label) => (global.GRIP.I18n ? global.GRIP.I18n.tBuiltInName(label) : label);

  const RAIN_COVER_BY_ZONE = {
    jacket: [
      { key: 'rain_jacket', i18nKey: 'wardrobeEngine.coverRainJacket', label: 'losse regenjas' },
      { key: 'rain_suit_onepiece', i18nKey: 'wardrobeEngine.coverRainSuit', label: 'eendelig regenpak' },
    ],
    pants: [
      { key: 'rain_pants', i18nKey: 'wardrobeEngine.coverRainPants', label: 'losse regenbroek' },
      { key: 'rain_suit_onepiece', i18nKey: 'wardrobeEngine.coverRainSuit', label: 'eendelig regenpak' },
    ],
    boots: [{ key: 'rain_overshoes', i18nKey: 'wardrobeEngine.coverOvershoes', label: 'regenoverschoenen' }],
    gloves: [{ key: 'rain_overgloves', i18nKey: 'wardrobeEngine.coverOvergloves', label: 'overhandschoenen' }],
  };

  function getNormalizedWardrobe(profile) {
    const w = profile?.wardrobe;
    return {
      tempThresholds: {
        ...WARDROBE_CONFIG.defaultTempThresholds,
        ...(w?.tempThresholds || {}),
      },
      items: Array.isArray(w?.items) ? w.items : [],
      extras: {
        ...WARDROBE_CONFIG.defaultExtras,
        ...(w?.extras || {}),
      },
    };
  }

  function normalizeRainMm15(weather) {
    const raw = Math.max(0, Number(weather?.rainMm ?? 0));
    if (weather?.sourceGranularity === 'Uurdata') {
      return raw / 4;
    }
    return raw;
  }

  function classifyRainExposure(checkpoints) {
    if (!checkpoints || checkpoints.length === 0) {
      return {
        key: 'DRY',
        label: tr('wardrobeEngine.expDryLabel', {}, 'Volledig droog traject'),
        shortLabel: tr('wardrobeEngine.expDryShort', {}, 'Droog'),
        needsWaterproof: false,
        wetCount: 0,
        maxRainMm: 0,
        totalRainMm: 0,
        estMinutes: 0,
      };
    }

    const rains15 = checkpoints.map((c) => normalizeRainMm15(c.weather));
    const wetCheckpoints = checkpoints.filter((c, i) => {
      const r15 = rains15[i];
      const prob = Number(c.weather?.rainProb ?? 0);
      return r15 >= THRESHOLDS.RAIN.LIGHT_MM || (r15 >= THRESHOLDS.RAIN.TRACE_MM && prob >= THRESHOLDS.RAIN.HIGH_PROB_PERCENT);
    });

    const maxRain15 = Math.max(...rains15);
    const totalRain15 = rains15.reduce((sum, r) => sum + r, 0);
    const wetCount = wetCheckpoints.length;
    const rules = DEDUCTION_RULES.WARDROBE.rainExposure;

    if (maxRain15 < THRESHOLDS.RAIN.TRACE_MM && totalRain15 < THRESHOLDS.RAIN.TRACE_MM) {
      return {
        key: 'DRY',
        label: tr('wardrobeEngine.expDryLabel', {}, 'Volledig droog traject'),
        shortLabel: tr('wardrobeEngine.expDryShort', {}, 'Droog'),
        needsWaterproof: false,
        wetCount: 0,
        maxRainMm: maxRain15,
        totalRainMm: totalRain15,
        estMinutes: 0,
      };
    }

    if (wetCount <= 1 && maxRain15 < rules.lightMaxMm15 && totalRain15 < rules.lightMaxTotalMm) {
      const isMereTrace = wetCount === 0;
      return {
        key: 'LIGHT_RAIN',
        label: isMereTrace
          ? tr('wardrobeEngine.expTraceLabel', {}, 'Spatje / lichte motregen (~5 min)')
          : tr('wardrobeEngine.expLightLabel', {}, 'Klein buitje (~5–15 min)'),
        shortLabel: isMereTrace
          ? tr('wardrobeEngine.expTraceShort', {}, 'Spatje / motregen')
          : tr('wardrobeEngine.expLightShort', {}, 'Klein buitje (5–15m)'),
        needsWaterproof: false,
        wetCount,
        maxRainMm: maxRain15,
        totalRainMm: totalRain15,
        estMinutes: isMereTrace ? 5 : 10,
      };
    }

    if (maxRain15 < rules.realMaxMm15 && wetCount <= rules.realMaxWetCount && totalRain15 < rules.realMaxTotalMm) {
      const estMinutes = Math.max(15, wetCount * 15);
      return {
        key: 'REAL_RAIN',
        label: tr('wardrobeEngine.expRealLabel', { min: estMinutes }, `Echte regen (~${estMinutes} min)`),
        shortLabel: tr('wardrobeEngine.expRealShort', {}, 'Echte regen'),
        needsWaterproof: true,
        wetCount,
        maxRainMm: maxRain15,
        totalRainMm: totalRain15,
        estMinutes,
      };
    }

    const estMinutes = Math.max(15, wetCount * 15);
    return {
      key: 'HEAVY_RAIN',
      label: tr('wardrobeEngine.expHeavyLabel', { min: estMinutes }, `Zware / langdurige regen (~${estMinutes} min)`),
      shortLabel: tr('wardrobeEngine.expHeavyShort', {}, 'Zware / lange regen'),
      needsWaterproof: true,
      wetCount,
      maxRainMm: maxRain15,
      totalRainMm: totalRain15,
      estMinutes,
    };
  }

  function getSeasonForTemp(tempC, thresholds) {
    const t = thresholds || WARDROBE_CONFIG.defaultTempThresholds;
    if (tempC < t.winterMaxC) return 'winter';
    if (tempC <= t.midMaxC) return 'mid';
    return 'summer';
  }

  function getItemEffectiveTempRange(item, thresholds, extras) {
    const t = thresholds || WARDROBE_CONFIG.defaultTempThresholds;
    const ex = extras || WARDROBE_CONFIG.defaultExtras;
    const offsets = WARDROBE_CONFIG.thermalOffsets;

    let defaultMin = t.winterMaxC;
    let defaultMax = t.midMaxC + offsets.midUpperOverlapC;
    if (item.season === 'winter') {
      defaultMin = offsets.winterDefaultMinC;
      defaultMax = t.winterMaxC + offsets.winterUpperOverlapC;
    } else if (item.season === 'summer') {
      defaultMin = t.midMaxC;
      defaultMax = offsets.summerDefaultMaxC;
    }

    const nativeMin = item.customMinTemp !== null && item.customMinTemp !== undefined ? item.customMinTemp : defaultMin;
    const nativeMax = item.customMaxTemp !== null && item.customMaxTemp !== undefined ? item.customMaxTemp : defaultMax;

    let layeredMin = nativeMin;
    let usesRemovableThermal = false;
    const extraHints = [];

    if (item.removableThermal && (item.zone === 'jacket' || item.zone === 'pants')) {
      layeredMin -= offsets.removableThermalGainC;
      usesRemovableThermal = true;
    }

    if (item.heated && (item.zone === 'gloves' || item.zone === 'jacket')) {
      layeredMin = Math.min(layeredMin, offsets.heatedFloorC);
    }

    if (ex.thermal_baselayer && (item.zone === 'jacket' || item.zone === 'pants')) {
      layeredMin -= offsets.baselayerGainC;
      extraHints.push(tr('wardrobeEngine.hintThermalBase', {}, 'thermokleding'));
    }

    if (ex.heated_vest && item.zone === 'jacket') {
      layeredMin -= offsets.heatedVestGainC;
      extraHints.push(tr('wardrobeEngine.hintHeatedVest', {}, 'verwarmd vest'));
    }

    if (ex.heated_grips && item.zone === 'gloves') {
      const gripGain = item.season === 'summer' ? offsets.heatedGripsSummerGainC : offsets.heatedGripsColdGainC;
      layeredMin -= gripGain;
      extraHints.push(tr('wardrobeEngine.hintHeatedGrips', {}, 'handvatverwarming'));
    }

    return {
      nativeMin,
      nativeMax,
      layeredMin,
      usesRemovableThermal,
      extraHints,
    };
  }

  function findRainCover(zoneId, extras) {
    const options = RAIN_COVER_BY_ZONE[zoneId] || [];
    for (const opt of options) {
      if (extras?.[opt.key]) {
        return { key: opt.key, label: tr(opt.i18nKey, {}, opt.label) };
      }
    }
    return null;
  }

  function evaluateItemForConditions(item, minTempC, maxTempC, rainNeed, zoneId, thresholds, extras) {
    const rainCover = findRainCover(zoneId, extras);

    let rainStatus = 'dry';
    let rainMatch = 'ok';
    let usedRainCover = false;
    let rainCoverLabel = null;

    if (rainNeed === 'LIGHT_RAIN') {
      if (item.rainRating === 'none') {
        if (rainCover) {
          rainMatch = 'layered';
          usedRainCover = true;
          rainCoverLabel = rainCover.label;
        } else {
          rainStatus = 'borderline';
          rainMatch = 'damp';
        }
      }
    } else if (rainNeed === 'REAL_RAIN' || rainNeed === 'HEAVY_RAIN') {
      if (item.rainRating !== 'waterproof') {
        if (rainCover) {
          rainMatch = 'layered';
          usedRainCover = true;
          rainCoverLabel = rainCover.label;
        } else {
          rainStatus = 'soaked';
          rainMatch = 'soaked';
        }
      }
    }

    const range = getItemEffectiveTempRange(item, thresholds, extras);
    let tempStatus = 'ok';
    let coldDelta = 0;
    let warmDelta = 0;

    if (minTempC < range.layeredMin) {
      tempStatus = 'too_cold';
      coldDelta = range.layeredMin - minTempC;
    } else if (minTempC < range.nativeMin) {
      tempStatus = 'layered';
    } else if (maxTempC > range.nativeMax) {
      tempStatus = 'too_warm';
      warmDelta = maxTempC - range.nativeMax;
    }

    let status = 'optimal';
    if (rainStatus === 'soaked') {
      status = 'missing';
    } else if (rainStatus === 'borderline' || tempStatus === 'too_cold' || tempStatus === 'too_warm') {
      status = 'compromise';
    } else if (usedRainCover || tempStatus === 'layered') {
      status = 'layered';
    }

    const weights = WARDROBE_CONFIG.matchingWeights;
    const rainScoreMap = weights.rainScore;
    const targetSeason = getSeasonForTemp(minTempC, thresholds);
    let tempPoints = 0;
    if (tempStatus === 'ok') {
      tempPoints = weights.tempOkBase + (item.season === targetSeason ? weights.tempSeasonMatchBonus : 0);
    } else if (tempStatus === 'layered') {
      tempPoints = weights.tempLayeredBase;
    } else if (tempStatus === 'too_cold') {
      tempPoints = -Math.min(weights.tempMismatchMaxPenalty, Math.round(coldDelta * weights.tempMismatchMultiplier));
    } else if (tempStatus === 'too_warm') {
      tempPoints = -Math.min(weights.tempMismatchMaxPenalty, Math.round(warmDelta * weights.tempMismatchMultiplier));
    }

    let comfortBonus = 0;
    if (rainNeed === 'DRY' && item.rainRating !== 'waterproof') {
      comfortBonus = minTempC > thresholds.midMaxC ? weights.drySummerBreathableBonus : weights.dryRegularBonus;
    } else if (rainNeed === 'LIGHT_RAIN' && item.rainRating === 'light_shower') {
      comfortBonus = weights.lightRainRepellentBonus;
    }

    const rankScore = (rainScoreMap[rainMatch] ?? 0) + tempPoints + comfortBonus;

    return {
      item,
      range,
      rainStatus,
      rainMatch,
      usedRainCover,
      rainCoverLabel,
      tempStatus,
      coldDelta,
      warmDelta,
      status,
      rankScore,
    };
  }

  function buildZoneNarrative(zoneCfg, evalRes, rainNeed, minTempC, maxTempC) {
    const { item, rainStatus, usedRainCover, rainCoverLabel, tempStatus, range } = evalRes;
    const isRainy = rainNeed !== 'DRY';
    const isHeavy = rainNeed === 'REAL_RAIN' || rainNeed === 'HEAVY_RAIN';
    const zoneTxt = getZoneText(zoneCfg);
    const defaultCover = RAIN_COVER_BY_ZONE[zoneCfg.id]?.[0];
    const defaultCoverLabel = defaultCover ? tr(defaultCover.i18nKey, {}, defaultCover.label) : tr('wardrobeEngine.hintDefaultCover', {}, 'regenlaag');

    const hints = [];
    if (rainStatus === 'soaked') {
      hints.push(
        zoneCfg.id === 'boots'
          ? tr('wardrobeEngine.hintSoakedBoots', {}, 'Gore-Tex laarzen of regenoverschoenen ontbreken (risico op natte sokken).')
          : tr('wardrobeEngine.hintSoakedGeneric', { cover: defaultCoverLabel }, `Waterdicht (Gore-Tex) of ${defaultCoverLabel} ontbreekt.`)
      );
    } else if (rainStatus === 'borderline') {
      hints.push(tr('wardrobeEngine.hintBorderline', {}, 'Wordt licht vochtig bij een buitje (niet waterdicht).'));
    }

    if (tempStatus === 'too_cold') {
      hints.push(tr('wardrobeEngine.hintTooCold', { temp: minTempC.toFixed(0) }, `Te fris voor ${minTempC.toFixed(0)} °C — winteruitvoering of extra thermolaag ontbreekt.`));
    } else if (tempStatus === 'too_warm') {
      hints.push(tr('wardrobeEngine.hintTooWarm', { temp: maxTempC.toFixed(0), item: zoneTxt.singular.toLowerCase() }, `Warm bij ${maxTempC.toFixed(0)} °C — luchtiger ${zoneTxt.singular.toLowerCase()} is comfortabeler.`));
    }

    const parts = [];
    if (item.rainRating === 'waterproof') {
      parts.push(isRainy ? tr('wardrobeEngine.partGoretexWet', {}, 'Gore-Tex houdt je droog') : tr('wardrobeEngine.partGoretexDry', {}, 'Gore-Tex (waterdicht)'));
    } else if (usedRainCover) {
      parts.push(tr('wardrobeEngine.partDryWithCover', { cover: rainCoverLabel }, `Droog met ${rainCoverLabel}`));
    } else if (item.rainRating === 'light_shower') {
      parts.push(
        rainNeed === 'LIGHT_RAIN'
          ? tr('wardrobeEngine.partLightOk', {}, 'Kort buitje (5–10m) prima te doen')
          : isHeavy
            ? tr('wardrobeEngine.partLightSoaks', {}, 'Slaat door bij echte regen')
            : tr('wardrobeEngine.partLightShortOk', {}, 'Kort buitje oké')
      );
    } else {
      parts.push(isRainy ? tr('wardrobeEngine.partNotWaterproof', {}, 'Niet waterdicht') : tr('wardrobeEngine.partBreathable', {}, 'Ademend / regulier'));
    }

    if (tempStatus === 'layered') {
      if (range.usesRemovableThermal && minTempC < range.nativeMin) {
        parts.push(tr('wardrobeEngine.partWithThermal', {}, 'met thermovoering'));
      } else if (range.extraHints.length) {
        parts.push(tr('wardrobeEngine.partWithExtra', { extra: range.extraHints[0] }, `met ${range.extraHints[0]}`));
      } else if (item.heated) {
        parts.push(tr('wardrobeEngine.partHeatedActive', {}, 'verwarmd actief'));
      }
    } else if (tempStatus === 'ok') {
      if (item.heated && minTempC < 10) {
        parts.push(tr('wardrobeEngine.partHeated', {}, 'verwarmd'));
      } else if (!isRainy) {
        parts.push(tr('wardrobeEngine.partFitsTemp', { min: minTempC.toFixed(0), max: maxTempC.toFixed(0) }, `past bij ${minTempC.toFixed(0)}–${maxTempC.toFixed(0)} °C`));
      }
    }

    let shortNote = parts.join(' · ');
    if (rainStatus === 'soaked' && tempStatus === 'too_cold') {
      shortNote = tr('wardrobeEngine.shortSoakedCold', { temp: minTempC.toFixed(0) }, `Slaat door · te fris voor ${minTempC.toFixed(0)} °C`);
    } else if (rainStatus === 'soaked' && tempStatus === 'too_warm') {
      shortNote = tr('wardrobeEngine.shortSoakedWarm', { temp: maxTempC.toFixed(0) }, `Slaat door · warm bij ${maxTempC.toFixed(0)} °C`);
    } else if (rainStatus === 'soaked') {
      shortNote = zoneCfg.id === 'boots'
        ? tr('wardrobeEngine.shortSoakedBoots', {}, 'Risico op natte sokken (niet waterdicht)')
        : tr('wardrobeEngine.shortSoakedGeneric', {}, 'Slaat door bij echte regen');
    } else if (rainStatus === 'borderline') {
      shortNote = tr('wardrobeEngine.shortBorderline', {}, 'Wordt licht vochtig bij een buitje');
    } else if (tempStatus === 'too_cold') {
      shortNote = tr('wardrobeEngine.shortTooCold', { temp: minTempC.toFixed(0) }, `Te fris voor ${minTempC.toFixed(0)} °C`);
    } else if (tempStatus === 'too_warm') {
      shortNote = tr('wardrobeEngine.shortTooWarm', { temp: maxTempC.toFixed(0) }, `Warm bij ${maxTempC.toFixed(0)} °C`);
    }

    return {
      reason: parts.join(' · '),
      shortNote,
      missingHint: hints.length ? hints.join(' ') : null,
    };
  }

  function selectBestItemForZone(zoneId, wardrobe, minTempC, maxTempC, rainNeed) {
    const zoneCfg = WARDROBE_CONFIG.zones.find((z) => z.id === zoneId) || { id: zoneId, emoji: '🧥', singular: zoneId };
    const zoneTxt = getZoneText(zoneCfg);
    const zoneSingularLower = zoneTxt.singular.toLowerCase();
    const candidates = wardrobe.items.filter((it) => it.zone === zoneId);

    if (candidates.length === 0) {
      const needsWp = rainNeed === 'REAL_RAIN' || rainNeed === 'HEAVY_RAIN';
      const rainCover = findRainCover(zoneId, wardrobe.extras);
      if (needsWp && rainCover) {
        return {
          zoneId,
          selectedItem: null,
          status: 'missing',
          rainStatus: 'soaked',
          tempStatus: 'missing',
          usedRainCover: false,
          rainCoverLabel: rainCover.label,
          title: tr('wardrobeEngine.missingZoneTitle', { zone: zoneTxt.singular }, `${zoneTxt.singular}: ontbreekt in kast`),
          reason: tr('wardrobeEngine.missingZoneCoverReason', { cover: rainCover.label, item: zoneSingularLower }, `Wel ${rainCover.label}, maar geen basis-${zoneSingularLower} ingesteld`),
          shortNote: tr('wardrobeEngine.missingZoneBaseShort', { item: zoneSingularLower }, `Geen basis-${zoneSingularLower} in je kast`),
          missingHint: tr('wardrobeEngine.missingZoneAddHint', { item: zoneSingularLower }, `Voeg een ${zoneSingularLower} toe in je Kledingkast.`),
        };
      }
      return {
        zoneId,
        selectedItem: null,
        status: 'missing',
        rainStatus: rainNeed === 'DRY' ? 'dry' : rainNeed === 'LIGHT_RAIN' ? 'borderline' : 'soaked',
        tempStatus: 'missing',
        usedRainCover: false,
        rainCoverLabel: null,
        title: tr('wardrobeEngine.missingZoneTitle', { zone: zoneTxt.singular }, `${zoneTxt.singular}: ontbreekt in kast`),
        reason: tr('wardrobeEngine.missingZoneEmptyReason', { item: zoneSingularLower }, `Geen ${zoneSingularLower} in je kledingkast`),
        shortNote: tr('wardrobeEngine.missingZoneShort', { item: zoneSingularLower }, `Geen ${zoneSingularLower} in je kast`),
        missingHint: tr('wardrobeEngine.missingZoneAltHint', { item: zoneSingularLower }, `Voeg een ${zoneSingularLower} toe via Kledingkast.`),
      };
    }

    let best = null;
    for (const item of candidates) {
      const ev = evaluateItemForConditions(
        item,
        minTempC,
        maxTempC,
        rainNeed,
        zoneId,
        wardrobe.tempThresholds,
        wardrobe.extras
      );
      if (!best || ev.rankScore > best.rankScore) {
        best = ev;
      }
    }

    const narrative = buildZoneNarrative(zoneCfg, best, rainNeed, minTempC, maxTempC);
    const titleSuffix = best.usedRainCover ? ` + ${best.rainCoverLabel}` : '';

    return {
      zoneId,
      selectedItem: best.item,
      status: best.status,
      rainStatus: best.rainStatus,
      tempStatus: best.tempStatus,
      usedRainCover: best.usedRainCover,
      rainCoverLabel: best.rainCoverLabel,
      title: `${trBuiltIn(best.item.label)}${titleSuffix}`,
      reason: narrative.reason,
      shortNote: narrative.shortNote,
      missingHint: narrative.missingHint,
    };
  }

  function getWardrobeCapabilities(wardrobe, minTempC) {
    const gloves = wardrobe.items.filter((it) => it.zone === 'gloves');
    const jackets = wardrobe.items.filter((it) => it.zone === 'jacket');
    const t = wardrobe.tempThresholds;

    const hasHeatedGloves = gloves.some((g) => g.heated);
    const hasHeatedGrips = Boolean(wardrobe.extras.heated_grips);
    const hasWinterOrMidGloves = gloves.some((g) => g.season === 'winter' || g.season === 'mid');
    const hasSummerVentilation = jackets.some((j) => j.season === 'summer' && j.rainRating !== 'waterproof');
    const hasColdJacket = jackets.some((j) => {
      const r = getItemEffectiveTempRange(j, t, wardrobe.extras);
      return minTempC >= r.layeredMin;
    });

    return {
      hasHeatedGloves,
      hasHeatedGrips,
      hasWinterOrMidGloves,
      hasSummerVentilation,
      hasColdJacket,
    };
  }

  function evaluateWardrobeForTrip(tripSummary, rainExposure, profile) {
    const wardrobe = getNormalizedWardrobe(profile);
    const minTemp = Number(tripSummary?.minTemp ?? 12);
    const maxTemp = Number(tripSummary?.maxTemp ?? minTemp);
    const rainKey = rainExposure?.key || 'DRY';

    const zones = {};
    const emptyZones = [];
    const missingRainZones = [];
    const lightRainBorderlineZones = [];
    const coldMismatchZones = [];
    const warmMismatchZones = [];

    for (const zCfg of WARDROBE_CONFIG.zones) {
      const sel = selectBestItemForZone(zCfg.id, wardrobe, minTemp, maxTemp, rainKey);
      const zName = getZoneText(zCfg).singular;
      zones[zCfg.id] = sel;
      if (!sel.selectedItem) {
        emptyZones.push(zName);
      }
      if (sel.rainStatus === 'soaked') {
        missingRainZones.push(zName);
      } else if (sel.rainStatus === 'borderline') {
        lightRainBorderlineZones.push(zName);
      }
      if (sel.tempStatus === 'too_cold') {
        coldMismatchZones.push(zName);
      } else if (sel.tempStatus === 'too_warm') {
        warmMismatchZones.push(zName);
      }
    }

    const allRainCovered = Object.values(zones).every((z) => z.rainStatus === 'dry');
    const capabilities = getWardrobeCapabilities(wardrobe, minTemp);

    return {
      zones,
      emptyZones,
      allRainCovered,
      missingRainZones,
      lightRainBorderlineZones,
      coldMismatchZones,
      warmMismatchZones,
      capabilities,
      wardrobe,
    };
  }

  function evaluateWardrobeForSlot(slot, profile) {
    const temp = Number(slot?.temp ?? 12);
    const r15 = normalizeRainMm15(slot);
    const prob = Number(slot?.rainProb ?? 0);
    let rainKey = 'DRY';
    if (r15 >= THRESHOLDS.RAIN.MODERATE_MM || (r15 >= THRESHOLDS.RAIN.LIGHT_MM && prob > 70)) {
      rainKey = 'REAL_RAIN';
    } else if (r15 >= THRESHOLDS.RAIN.TRACE_MM) {
      rainKey = 'LIGHT_RAIN';
    }
    return evaluateWardrobeForTrip({ minTemp: temp, maxTemp: temp }, { key: rainKey }, profile);
  }

  function buildRequirementSummary(worstExposure, dayEval, minTemp, maxTemp) {
    const key = worstExposure?.key || 'DRY';
    const { emptyZones, allRainCovered, missingRainZones, lightRainBorderlineZones, coldMismatchZones, warmMismatchZones, zones } = dayEval;
    const anyLayered = Object.values(zones).some((z) => z.usedRainCover);

    let weatherHeadline = tr('wardrobeEngine.headDry', {}, 'Droog weer — reguliere kleding volstaat');
    if (key === 'LIGHT_RAIN') {
      weatherHeadline = tr('wardrobeEngine.headLight', { exp: worstExposure.label }, `${worstExposure.label} — waterafstotend (kort buitje oké) volstaat`);
    } else if (key === 'REAL_RAIN') {
      weatherHeadline = tr('wardrobeEngine.headReal', { exp: worstExposure.label }, `${worstExposure.label} — waterdichte (Gore-Tex) kleding of regenpak nodig`);
    } else if (key === 'HEAVY_RAIN') {
      weatherHeadline = tr('wardrobeEngine.headHeavy', { exp: worstExposure.label }, `${worstExposure.label} — volledig waterdichte (Gore-Tex) uitrusting vereist`);
    }

    let closetStatus = 'green';
    let closetVerdict = tr('wardrobeEngine.verdictCovered', {}, 'Jouw kledingkast dekt dit volledig.');

    if (emptyZones.length > 0) {
      closetStatus = 'red';
      closetVerdict = tr('wardrobeEngine.verdictEmptyZones', { zones: emptyZones.join(', ') }, `Nog geen kleding ingesteld voor: ${emptyZones.join(', ')}.`);
    } else if (key === 'REAL_RAIN' || key === 'HEAVY_RAIN') {
      if (missingRainZones.length > 0) {
        closetStatus = 'red';
        closetVerdict = tr('wardrobeEngine.verdictMissingRain', { zones: missingRainZones.join(', ') }, `Waterdichte (Gore-Tex) laag ontbreekt voor: ${missingRainZones.join(', ')}.`);
      } else if (anyLayered) {
        closetStatus = 'yellow';
        closetVerdict = tr('wardrobeEngine.verdictLayeredRain', {}, 'Gedekt door een losse regenlaag mee te nemen.');
      } else {
        closetStatus = 'green';
        closetVerdict = tr('wardrobeEngine.verdictGoretexCovered', {}, 'Volledig gedekt door jouw Gore-Tex kleding.');
      }
    } else if (key === 'LIGHT_RAIN') {
      if (lightRainBorderlineZones.length > 0) {
        closetStatus = 'yellow';
        closetVerdict = tr('wardrobeEngine.verdictBorderlineRain', { zones: lightRainBorderlineZones.join(', ') }, `Let op: wordt licht vochtig (${lightRainBorderlineZones.join(', ')}).`);
      } else if (anyLayered) {
        closetStatus = 'yellow';
        closetVerdict = tr('wardrobeEngine.verdictLightCover', {}, 'Droog te houden met losse regenlaag.');
      } else {
        closetStatus = 'green';
        closetVerdict = tr('wardrobeEngine.verdictLightOk', {}, 'Jouw kleding kan dit buitje prima aan.');
      }
    }

    if (closetStatus === 'green' && (coldMismatchZones.length > 0 || warmMismatchZones.length > 0)) {
      closetStatus = 'yellow';
      if (coldMismatchZones.length > 0) {
        closetVerdict = tr('wardrobeEngine.verdictTempCold', { temp: minTemp.toFixed(0), zones: coldMismatchZones.join(', ') }, `Temperatuur (${minTemp.toFixed(0)} °C): warmere laag ontbreekt voor ${coldMismatchZones.join(', ')}.`);
      } else {
        closetVerdict = tr('wardrobeEngine.verdictTempWarm', { temp: maxTemp.toFixed(0), zones: warmMismatchZones.join(', ') }, `Warmte (${maxTemp.toFixed(0)} °C): lichtere kleding mist voor ${warmMismatchZones.join(', ')}.`);
      }
    }

    if (closetStatus === 'green' && !allRainCovered && key !== 'DRY') {
      closetStatus = 'yellow';
    }

    return {
      exposureKey: key,
      weatherHeadline,
      closetStatus,
      closetVerdict,
    };
  }

  function evaluateWardrobeForDay(morningTrip, eveningTrip, profile) {
    const minTemp = Math.min(morningTrip.summary.minTemp, eveningTrip.summary.minTemp);
    const maxTemp = Math.max(morningTrip.summary.maxTemp, eveningTrip.summary.maxTemp);
    const hasGlare = morningTrip.summary.hasSolarGlare || eveningTrip.summary.hasSolarGlare;

    const mExp = morningTrip.rainExposure || classifyRainExposure([]);
    const eExp = eveningTrip.rainExposure || classifyRainExposure([]);
    const worstExposure = EXPOSURE_RANK[mExp.key] >= EXPOSURE_RANK[eExp.key] ? mExp : eExp;

    const dayEval = evaluateWardrobeForTrip({ minTemp, maxTemp }, worstExposure, profile);
    const wardrobe = dayEval.wardrobe;
    const extras = wardrobe.extras;
    const rules = DEDUCTION_RULES.WARDROBE;

    const mNeedsWp = mExp.key === 'REAL_RAIN' || mExp.key === 'HEAVY_RAIN';
    const eNeedsWp = eExp.key === 'REAL_RAIN' || eExp.key === 'HEAVY_RAIN';
    let splitNotice = null;
    if (mExp.key === 'DRY' && eNeedsWp) {
      splitNotice = tr('wardrobeEngine.splitMorningDryEveningWet', {}, 'Heen droog, terug echte regen — trek je Gore-Tex aan of neem je losse regenlaag mee.');
    } else if (mNeedsWp && eExp.key === 'DRY') {
      splitNotice = tr('wardrobeEngine.splitMorningWetEveningDry', {}, 'Heen echte regen, terug droog — rijd heen in Gore-Tex of met je regenlaag.');
    } else if (maxTemp - minTemp >= rules.splitTempDiffThresholdC) {
      splitNotice = tr('wardrobeEngine.splitTempSwing', { min: minTemp.toFixed(0), max: maxTemp.toFixed(0) }, `Groot temperatuurverschil (${minTemp.toFixed(0)} °C → ${maxTemp.toFixed(0)} °C) — laagjes of uitneembare thermovoering aangeraden.`);
    }

    const requirementSummary = buildRequirementSummary(worstExposure, dayEval, minTemp, maxTemp);

    const items = [];
    for (const zCfg of WARDROBE_CONFIG.zones) {
      const z = dayEval.zones[zCfg.id];
      const itemStatus =
        z.status === 'missing' ? 'missing' : z.status === 'compromise' ? 'warn' : z.status === 'layered' ? 'layered' : 'owned';
      items.push({
        zoneId: zCfg.id,
        isAccessory: false,
        emoji: z.selectedItem?.heated ? '🔥' : zCfg.emoji,
        title: z.title,
        reason: z.reason,
        shortNote: z.shortNote || z.reason,
        status: itemStatus,
        missingHint: z.missingHint,
      });
    }

    // Conditionele extra-kaarten (accessoires voor onderweg)
    if (worstExposure.key !== 'DRY') {
      items.push({
        zoneId: 'extra_pinlock',
        isAccessory: true,
        shortLabel: tr('wardrobeEngine.accPinlockShort', {}, 'Pinlock'),
        emoji: '🪖',
        title: tr('wardrobeEngine.accPinlockTitle', {}, 'Pinlock anti-condens vizier'),
        reason: tr('wardrobeEngine.accPinlockReason', {}, 'Voorkomt beslaan tijdens regen en vochtige lucht'),
        status: extras.extra_pinlock ? 'owned' : 'missing',
        missingHint: extras.extra_pinlock ? null : tr('wardrobeEngine.accPinlockHint', {}, 'Pinlock aanbevolen bij regen'),
      });
    } else if (hasGlare || maxTemp > rules.sunvisorAdviceMinTempC) {
      items.push({
        zoneId: 'extra_sunvisor',
        isAccessory: true,
        shortLabel: tr('wardrobeEngine.accSunShort', {}, 'Zonnevizier'),
        emoji: '🕶️',
        title: tr('wardrobeEngine.accSunTitle', {}, 'Zonnevizier / donker vizier'),
        reason: hasGlare ? tr('wardrobeEngine.accSunReasonGlare', {}, 'Laagstaande zon recht in je rijrichting!') : tr('wardrobeEngine.accSunReasonBright', {}, 'Helder weer onderweg'),
        status: extras.extra_sunvisor ? 'owned' : 'warn',
        missingHint: extras.extra_sunvisor ? null : tr('wardrobeEngine.accSunHint', {}, 'Laagstaande zon gedetecteerd'),
      });
    }

    if (minTemp <= rules.collarAdviceMaxTempC) {
      items.push({
        zoneId: 'extra_collar',
        isAccessory: true,
        shortLabel: tr('wardrobeEngine.accCollarShort', {}, 'Windkol'),
        emoji: '🧣',
        title: tr('wardrobeEngine.accCollarTitle', {}, 'Windkol / nekwarmer'),
        reason: tr('wardrobeEngine.accCollarReason', { temp: trFmt(minTemp, 1) }, `Houdt tocht uit je jas bij ${trFmt(minTemp, 1)} °C`),
        status: extras.extra_collar ? 'owned' : 'warn',
        missingHint: extras.extra_collar ? null : tr('wardrobeEngine.accCollarHint', { max: rules.collarAdviceMaxTempC }, `Windkol aangeraden onder ${rules.collarAdviceMaxTempC} °C`),
      });
    }

    if (minTemp < wardrobe.tempThresholds.winterMaxC) {
      if (extras.thermal_baselayer) {
        items.push({
          zoneId: 'thermal_baselayer',
          isAccessory: true,
          shortLabel: tr('wardrobeEngine.accThermalShort', {}, 'Thermokleding'),
          emoji: '🧶',
          title: tr('wardrobeEngine.accThermalTitle', {}, 'Thermokleding / merino onderlaag'),
          reason: tr('wardrobeEngine.accThermalReason', { temp: trFmt(minTemp, 1) }, `Extra basiswarmte bij ${trFmt(minTemp, 1)} °C`),
          status: 'owned',
          missingHint: null,
        });
      }
      if (extras.heated_grips) {
        items.push({
          zoneId: 'heated_grips',
          isAccessory: true,
          shortLabel: tr('wardrobeEngine.accGripsShort', {}, 'Handvatverwarming'),
          emoji: '🔥',
          title: tr('wardrobeEngine.accGripsTitle', {}, 'Handvatverwarming aan'),
          reason: tr('wardrobeEngine.accGripsReason', {}, 'Verwarmt handpalmen bij koud weer'),
          status: 'owned',
          missingHint: null,
        });
      }
    }

    return {
      requirementSummary,
      splitNotice,
      items,
      worstExposure,
      tripSummary: { minTemp, maxTemp },
    };
  }

  function computeWardrobeCoverage(wardrobeInput) {
    const wardrobe = getNormalizedWardrobe({ wardrobe: wardrobeInput });
    const t = wardrobe.tempThresholds;
    const seasonTemps = [
      { id: 'summer', label: tr('wardrobe.seasonSummerLabel', { max: t.midMaxC }, `Zomer (> ${t.midMaxC} °C)`), temp: t.midMaxC + 4 },
      { id: 'mid', label: tr('wardrobe.seasonMidLabel', { min: t.winterMaxC, max: t.midMaxC }, `Mid-season (${t.winterMaxC}–${t.midMaxC} °C)`), temp: Math.round((t.winterMaxC + t.midMaxC) / 2) },
      { id: 'winter', label: tr('wardrobe.seasonWinterLabel', { min: t.winterMaxC }, `Winter (< ${t.winterMaxC} °C)`), temp: t.winterMaxC - 4 },
    ];
    const rainModes = [
      { id: 'DRY', label: tr('wardrobe.covDry', {}, '☀️ Droog') },
      { id: 'LIGHT_RAIN', label: tr('wardrobe.covLight', {}, '🌦️ Klein buitje') },
      { id: 'REAL_RAIN', label: tr('wardrobe.covReal', {}, '🌧️ Echte regen') },
    ];

    const statusRank = { optimal: 3, layered: 2, compromise: 1, missing: 0 };

    return seasonTemps.map((s) => {
      const cells = {};
      for (const r of rainModes) {
        const zoneResults = WARDROBE_CONFIG.zones.map((z) =>
          selectBestItemForZone(z.id, wardrobe, s.temp, s.temp, r.id)
        );
        let worstStatus = 'optimal';
        const missingLabels = [];
        for (let i = 0; i < zoneResults.length; i++) {
          const zr = zoneResults[i];
          if (statusRank[zr.status] < statusRank[worstStatus]) {
            worstStatus = zr.status;
          }
          if (zr.status === 'missing' || zr.status === 'compromise') {
            missingLabels.push(getZoneText(WARDROBE_CONFIG.zones[i]).singular);
          }
        }
        cells[r.id] = {
          status: worstStatus,
          coveredCount: zoneResults.filter((z) => z.status === 'optimal' || z.status === 'layered').length,
          missingLabels,
        };
      }
      return {
        seasonId: s.id,
        label: s.label,
        cells,
      };
    });
  }

  global.GRIP = global.GRIP || {};
  global.GRIP.WardrobeEngine = {
    EXPOSURE_RANK,
    getNormalizedWardrobe,
    normalizeRainMm15,
    classifyRainExposure,
    getSeasonForTemp,
    getItemEffectiveTempRange,
    evaluateItemForConditions,
    selectBestItemForZone,
    getWardrobeCapabilities,
    evaluateWardrobeForTrip,
    evaluateWardrobeForSlot,
    evaluateWardrobeForDay,
    computeWardrobeCoverage,
  };
})(window);
