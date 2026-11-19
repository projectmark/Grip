/* ==========================================================================
   Grip - Ride Or Die — WardrobeEngine 3.0
   Regulier vs. Waterdicht (Gore-Tex), Seizoensgrenzen & Kast-matching
   ========================================================================== */

(function (global) {
  'use strict';

  const { DEDUCTION_RULES, THRESHOLDS, WARDROBE_CONFIG } = global.GRIP.Config;

  const EXPOSURE_RANK = { DRY: 0, LIGHT_RAIN: 1, REAL_RAIN: 2, HEAVY_RAIN: 3 };

  const RAIN_COVER_BY_ZONE = {
    jacket: [
      { key: 'rain_jacket', label: 'losse regenjas' },
      { key: 'rain_suit_onepiece', label: 'eendelig regenpak' },
    ],
    pants: [
      { key: 'rain_pants', label: 'losse regenbroek' },
      { key: 'rain_suit_onepiece', label: 'eendelig regenpak' },
    ],
    boots: [{ key: 'rain_overshoes', label: 'regenoverschoenen' }],
    gloves: [{ key: 'rain_overgloves', label: 'overhandschoenen' }],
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
        label: 'Volledig droog traject',
        shortLabel: 'Droog',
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
        label: 'Volledig droog traject',
        shortLabel: 'Droog',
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
        label: isMereTrace ? 'Spatje / lichte motregen (~5 min)' : 'Klein buitje (~5–15 min)',
        shortLabel: isMereTrace ? 'Spatje / motregen' : 'Klein buitje (5–15m)',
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
        label: `Echte regen (~${estMinutes} min)`,
        shortLabel: 'Echte regen',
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
      label: `Zware / langdurige regen (~${estMinutes} min)`,
      shortLabel: 'Zware / lange regen',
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
      extraHints.push('thermokleding');
    }

    if (ex.heated_vest && item.zone === 'jacket') {
      layeredMin -= offsets.heatedVestGainC;
      extraHints.push('verwarmd vest');
    }

    if (ex.heated_grips && item.zone === 'gloves') {
      const gripGain = item.season === 'summer' ? offsets.heatedGripsSummerGainC : offsets.heatedGripsColdGainC;
      layeredMin -= gripGain;
      extraHints.push('handvatverwarming');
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
      if (extras?.[opt.key]) return opt;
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

    const hints = [];
    if (rainStatus === 'soaked') {
      hints.push(
        zoneCfg.id === 'boots'
          ? 'Gore-Tex laarzen of regenoverschoenen ontbreken (risico op natte sokken).'
          : `Waterdicht (Gore-Tex) of ${RAIN_COVER_BY_ZONE[zoneCfg.id]?.[0]?.label || 'regenlaag'} ontbreekt.`
      );
    } else if (rainStatus === 'borderline') {
      hints.push('Wordt licht vochtig bij een buitje (niet waterdicht).');
    }

    if (tempStatus === 'too_cold') {
      hints.push(`Te fris voor ${minTempC.toFixed(0)} °C — winteruitvoering of extra thermolaag ontbreekt.`);
    } else if (tempStatus === 'too_warm') {
      hints.push(`Warm bij ${maxTempC.toFixed(0)} °C — luchtiger ${zoneCfg.singular.toLowerCase()} is comfortabeler.`);
    }

    const parts = [];
    if (item.rainRating === 'waterproof') {
      parts.push(isRainy ? 'Gore-Tex houdt je droog' : 'Gore-Tex (waterdicht)');
    } else if (usedRainCover) {
      parts.push(`Droog met ${rainCoverLabel}`);
    } else if (item.rainRating === 'light_shower') {
      parts.push(rainNeed === 'LIGHT_RAIN' ? 'Kort buitje (5–10m) prima te doen' : isHeavy ? 'Slaat door bij echte regen' : 'Kort buitje oké');
    } else {
      parts.push(isRainy ? 'Niet waterdicht' : 'Ademend / regulier');
    }

    if (tempStatus === 'layered') {
      if (range.usesRemovableThermal && minTempC < range.nativeMin) {
        parts.push('met thermovoering');
      } else if (range.extraHints.length) {
        parts.push(`met ${range.extraHints[0]}`);
      } else if (item.heated) {
        parts.push('verwarmd actief');
      }
    } else if (tempStatus === 'ok') {
      if (item.heated && minTempC < 10) {
        parts.push('verwarmd');
      } else if (!isRainy) {
        parts.push(`past bij ${minTempC.toFixed(0)}–${maxTempC.toFixed(0)} °C`);
      }
    }

    let shortNote = parts.join(' · ');
    if (rainStatus === 'soaked' && tempStatus === 'too_cold') {
      shortNote = `Slaat door · te fris voor ${minTempC.toFixed(0)} °C`;
    } else if (rainStatus === 'soaked' && tempStatus === 'too_warm') {
      shortNote = `Slaat door · warm bij ${maxTempC.toFixed(0)} °C`;
    } else if (rainStatus === 'soaked') {
      shortNote = zoneCfg.id === 'boots' ? 'Risico op natte sokken (niet waterdicht)' : 'Slaat door bij echte regen';
    } else if (rainStatus === 'borderline') {
      shortNote = 'Wordt licht vochtig bij een buitje';
    } else if (tempStatus === 'too_cold') {
      shortNote = `Te fris voor ${minTempC.toFixed(0)} °C`;
    } else if (tempStatus === 'too_warm') {
      shortNote = `Warm bij ${maxTempC.toFixed(0)} °C`;
    }

    return {
      reason: parts.join(' · '),
      shortNote,
      missingHint: hints.length ? hints.join(' ') : null,
    };
  }

  function selectBestItemForZone(zoneId, wardrobe, minTempC, maxTempC, rainNeed) {
    const zoneCfg = WARDROBE_CONFIG.zones.find((z) => z.id === zoneId) || { id: zoneId, emoji: '🧥', singular: zoneId };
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
          title: `${zoneCfg.singular}: ontbreekt in kast`,
          reason: `Wel ${rainCover.label}, maar geen basis-${zoneCfg.singular.toLowerCase()} ingesteld`,
          shortNote: `Geen basis-${zoneCfg.singular.toLowerCase()} in je kast`,
          missingHint: `Voeg een ${zoneCfg.singular.toLowerCase()} toe in je Kledingkast.`,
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
        title: `${zoneCfg.singular}: ontbreekt in kast`,
        reason: `Geen ${zoneCfg.singular.toLowerCase()} in je kledingkast`,
        shortNote: `Geen ${zoneCfg.singular.toLowerCase()} in je kast`,
        missingHint: `Voeg een ${zoneCfg.singular.toLowerCase()} toe via Kledingkast.`,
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
      title: `${best.item.label}${titleSuffix}`,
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
      zones[zCfg.id] = sel;
      if (!sel.selectedItem) {
        emptyZones.push(zCfg.singular);
      }
      if (sel.rainStatus === 'soaked') {
        missingRainZones.push(zCfg.singular);
      } else if (sel.rainStatus === 'borderline') {
        lightRainBorderlineZones.push(zCfg.singular);
      }
      if (sel.tempStatus === 'too_cold') {
        coldMismatchZones.push(zCfg.singular);
      } else if (sel.tempStatus === 'too_warm') {
        warmMismatchZones.push(zCfg.singular);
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

    let weatherHeadline = 'Droog weer — reguliere kleding volstaat';
    if (key === 'LIGHT_RAIN') {
      weatherHeadline = `${worstExposure.label} — waterafstotend (kort buitje oké) volstaat`;
    } else if (key === 'REAL_RAIN') {
      weatherHeadline = `${worstExposure.label} — waterdichte (Gore-Tex) kleding of regenpak nodig`;
    } else if (key === 'HEAVY_RAIN') {
      weatherHeadline = `${worstExposure.label} — volledig waterdichte (Gore-Tex) uitrusting vereist`;
    }

    let closetStatus = 'green';
    let closetVerdict = 'Jouw kledingkast dekt dit volledig.';

    if (emptyZones.length > 0) {
      closetStatus = 'red';
      closetVerdict = `Nog geen kleding ingesteld voor: ${emptyZones.join(', ')}.`;
    } else if (key === 'REAL_RAIN' || key === 'HEAVY_RAIN') {
      if (missingRainZones.length > 0) {
        closetStatus = 'red';
        closetVerdict = `Waterdichte (Gore-Tex) laag ontbreekt voor: ${missingRainZones.join(', ')}.`;
      } else if (anyLayered) {
        closetStatus = 'yellow';
        closetVerdict = 'Gedekt door een losse regenlaag mee te nemen.';
      } else {
        closetStatus = 'green';
        closetVerdict = 'Volledig gedekt door jouw Gore-Tex kleding.';
      }
    } else if (key === 'LIGHT_RAIN') {
      if (lightRainBorderlineZones.length > 0) {
        closetStatus = 'yellow';
        closetVerdict = `Let op: wordt licht vochtig (${lightRainBorderlineZones.join(', ')}).`;
      } else if (anyLayered) {
        closetStatus = 'yellow';
        closetVerdict = 'Droog te houden met losse regenlaag.';
      } else {
        closetStatus = 'green';
        closetVerdict = 'Jouw kleding kan dit buitje prima aan.';
      }
    }

    if (closetStatus === 'green' && (coldMismatchZones.length > 0 || warmMismatchZones.length > 0)) {
      closetStatus = 'yellow';
      if (coldMismatchZones.length > 0) {
        closetVerdict = `Temperatuur (${minTemp.toFixed(0)} °C): warmere laag ontbreekt voor ${coldMismatchZones.join(', ')}.`;
      } else {
        closetVerdict = `Warmte (${maxTemp.toFixed(0)} °C): lichtere kleding mist voor ${warmMismatchZones.join(', ')}.`;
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
      splitNotice = 'Heen droog, terug echte regen — trek je Gore-Tex aan of neem je losse regenlaag mee voor de terugrit.';
    } else if (mNeedsWp && eExp.key === 'DRY') {
      splitNotice = 'Heen echte regen, terug droog — rijd heen in Gore-Tex of met je regenlaag.';
    } else if (maxTemp - minTemp >= rules.splitTempDiffThresholdC) {
      splitNotice = `Groot temperatuurverschil (${minTemp.toFixed(0)} °C → ${maxTemp.toFixed(0)} °C) — laagjes of uitneembare thermovoering aangeraden.`;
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
        shortLabel: 'Pinlock',
        emoji: '🪖',
        title: 'Pinlock anti-condens vizier',
        reason: 'Voorkomt beslaan tijdens regen en vochtige lucht',
        status: extras.extra_pinlock ? 'owned' : 'missing',
        missingHint: extras.extra_pinlock ? null : 'Pinlock aanbevolen bij regen',
      });
    } else if (hasGlare || maxTemp > rules.sunvisorAdviceMinTempC) {
      items.push({
        zoneId: 'extra_sunvisor',
        isAccessory: true,
        shortLabel: 'Zonnevizier',
        emoji: '🕶️',
        title: 'Zonnevizier / donker vizier',
        reason: hasGlare ? 'Laagstaande zon recht in je rijrichting!' : 'Helder weer onderweg',
        status: extras.extra_sunvisor ? 'owned' : 'warn',
        missingHint: extras.extra_sunvisor ? null : 'Laagstaande zon gedetecteerd',
      });
    }

    if (minTemp <= rules.collarAdviceMaxTempC) {
      items.push({
        zoneId: 'extra_collar',
        isAccessory: true,
        shortLabel: 'Windkol',
        emoji: '🧣',
        title: 'Windkol / nekwarmer',
        reason: `Houdt tocht uit je jas bij ${minTemp.toFixed(1).replace('.', ',')} °C`,
        status: extras.extra_collar ? 'owned' : 'warn',
        missingHint: extras.extra_collar ? null : 'Windkol aangeraden onder 11 °C',
      });
    }

    if (minTemp < wardrobe.tempThresholds.winterMaxC) {
      if (extras.thermal_baselayer) {
        items.push({
          zoneId: 'thermal_baselayer',
          isAccessory: true,
          shortLabel: 'Thermokleding',
          emoji: '🧶',
          title: 'Thermokleding / merino onderlaag',
          reason: `Extra basiswarmte bij ${minTemp.toFixed(1).replace('.', ',')} °C`,
          status: 'owned',
          missingHint: null,
        });
      }
      if (extras.heated_grips) {
        items.push({
          zoneId: 'heated_grips',
          isAccessory: true,
          shortLabel: 'Handvatverwarming',
          emoji: '🔥',
          title: 'Handvatverwarming aan',
          reason: 'Verwarmt handpalmen bij koud weer',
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
      { id: 'summer', label: `Zomer (> ${t.midMaxC} °C)`, temp: t.midMaxC + 4 },
      { id: 'mid', label: `Mid-season (${t.winterMaxC}–${t.midMaxC} °C)`, temp: Math.round((t.winterMaxC + t.midMaxC) / 2) },
      { id: 'winter', label: `Winter (< ${t.winterMaxC} °C)`, temp: t.winterMaxC - 4 },
    ];
    const rainModes = [
      { id: 'DRY', label: 'Droog' },
      { id: 'LIGHT_RAIN', label: 'Klein buitje' },
      { id: 'REAL_RAIN', label: 'Echte regen' },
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
            missingLabels.push(WARDROBE_CONFIG.zones[i].singular);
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
