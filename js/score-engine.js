/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Unified ScoreEngine 3.0 (Kledingkast 3.0 & Ochtend/Avond)
   Conform reference_point_system.md incl. WardrobeEngine 3.0
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    BEAUFORT_LIMITS,
    DEDUCTION_RULES,
    GRIP_LEVELS,
    THRESHOLDS,
    THUNDER_CODES,
    TRIP_RAIN_TOLERANCES,
    WARDROBE_CONFIG,
    WINTER_CODES,
    WMO_CODES,
    createDefaultProfile,
  } = global.GRIP.Config;

  const WardrobeEngine = global.GRIP.WardrobeEngine;

  const DEFAULT_PROFILE_REF = createDefaultProfile();

  function getWmoInfo(code) {
  return WMO_CODES[code] || { label: 'Wisselend weer', emoji: '🌤️' };
}

  function kmhToBeaufort(kmh) {
  for (let b = 0; b < BEAUFORT_LIMITS.length; b++) {
    if (kmh <= BEAUFORT_LIMITS[b]) return b;
  }
  return 12;
}

  function getTripToleranceInfo(profile, direction = 'morning') {
  const prefs = profile?.preferences || {};
  const tolId = direction === 'evening' ? prefs.eveningRainTolerance : prefs.morningRainTolerance;
  if (tolId && TRIP_RAIN_TOLERANCES[tolId]) {
    return TRIP_RAIN_TOLERANCES[tolId];
  }
  const defKey =
    direction === 'evening'
      ? DEFAULT_PROFILE_REF.preferences.eveningRainTolerance
      : DEFAULT_PROFILE_REF.preferences.morningRainTolerance;
  return TRIP_RAIN_TOLERANCES[defKey];
}

  function computeGrip(slot) {
  const temp = Number(slot.temp ?? 10);
  const rainMm = Math.max(0, Number(slot.rainMm ?? 0));
  const gusts = Number(slot.gustsKmh ?? 0);
  const dateObj = slot.dateObj instanceof Date ? slot.dateObj : new Date();
  const month = dateObj.getMonth();
  const isAutumn = month >= 8 && month <= 11;

  if (temp <= THRESHOLDS.TEMP.FREEZING || WINTER_CODES.has(slot.wmoCode)) {
    return GRIP_LEVELS.freezing;
  }
  if (temp <= THRESHOLDS.TEMP.COMPOUND_COLD_WET && rainMm >= THRESHOLDS.RAIN.TRACE_MM) {
    return GRIP_LEVELS.coldWet;
  }
  if (rainMm > THRESHOLDS.RAIN.SEVERE_MM) {
    return GRIP_LEVELS.heavyRain;
  }
  if (isAutumn && (rainMm >= THRESHOLDS.RAIN.TRACE_MM || gusts >= THRESHOLDS.WIND.MODERATE_GUSTS) && rainMm > 0) {
    return GRIP_LEVELS.autumnLeaves;
  }
  if (rainMm > 0.3) {
    return GRIP_LEVELS.damp;
  }
  if (rainMm >= THRESHOLDS.RAIN.TRACE_MM) {
    return GRIP_LEVELS.trace;
  }
  return GRIP_LEVELS.dry;
}

  function scoreSlot(slot, profile, contextLabel = '', options = {}) {
  const temp = Number(slot.temp ?? 12);
  const apparentTemp = Number(slot.apparentTemp ?? temp);
  const rainMm = WardrobeEngine.normalizeRainMm15(slot);
  const rainProb = Math.max(0, Number(slot.rainProb ?? 0));
  const gustsKmh = Math.max(0, Number(slot.gustsKmh ?? 0));
  const windSpeedKmh = Math.max(0, Number(slot.windSpeedKmh ?? 0));
  const wmoCode = Number(slot.wmoCode ?? 0);
  const dateObj = slot.dateObj instanceof Date ? slot.dateObj : new Date();

  const tolInfo = options.toleranceId && TRIP_RAIN_TOLERANCES[options.toleranceId]
    ? TRIP_RAIN_TOLERANCES[options.toleranceId]
    : getTripToleranceInfo(profile, options.direction || 'morning');
  const tolerance = tolInfo.baseProfile;

  const minTemp = Number(profile?.preferences?.minTemp ?? THRESHOLDS.TEMP.DEFAULT_MIN);
  const userMaxGusts = Number(profile?.preferences?.maxGusts ?? THRESHOLDS.WIND.DEFAULT_MAX_GUSTS);

  const wardrobe = WardrobeEngine.getNormalizedWardrobe(profile);
  const gearCaps = WardrobeEngine.getWardrobeCapabilities(wardrobe, temp);
  const hasHeatedGloves = gearCaps.hasHeatedGloves;
  const hasHeatedGrips = gearCaps.hasHeatedGrips && gearCaps.hasWinterOrMidGloves;
  const hasMeshJacket = gearCaps.hasSummerVentilation;

  let score = 100;
  let hasInstantNoGo = false;
  const deductions = [];

  const addDeduction = (category, points, isInstantNoGo, title, desc) => {
    if (points >= 0) return;
    score += points;
    if (isInstantNoGo) hasInstantNoGo = true;
    deductions.push({
      category,
      points,
      isInstantNoGo,
      title,
      desc,
      contextLabel,
    });
  };

  // 1. Instant No-Go checks
  const isFreezing = temp <= THRESHOLDS.TEMP.FREEZING || WINTER_CODES.has(wmoCode);
  if (isFreezing) {
    addDeduction(
      'surface_hazard',
      DEDUCTION_RULES.INSTANT_NOGO.freezing,
      true,
      'IJzel, vorst of sneeuw',
      `${temp.toFixed(1).replace('.', ',')} °C (${getWmoInfo(wmoCode).label}) — direct levensgevaar voor motorrijders.`
    );
  }

  if (THUNDER_CODES.has(wmoCode)) {
    addDeduction(
      'storm',
      DEDUCTION_RULES.INSTANT_NOGO.thunder,
      true,
      'Onweer of hagel',
      `WMO-code ${wmoCode}: ${getWmoInfo(wmoCode).label}.`
    );
  }

  if (gustsKmh > THRESHOLDS.WIND.DANGEROUS_GUSTS) {
    addDeduction(
      'wind',
      DEDUCTION_RULES.INSTANT_NOGO.stormGusts,
      true,
      'Stormstoten (> 75 km/u)',
      `Windstoten tot ${Math.round(gustsKmh)} km/u (Bft ${kmhToBeaufort(gustsKmh)}).`
    );
  }

  if (rainMm > THRESHOLDS.RAIN.CLOUDBURST_MM) {
    const pts = DEDUCTION_RULES.INSTANT_NOGO.cloudburst[tolerance] ?? -55;
    addDeduction(
      'precipitation',
      pts,
      true,
      'Wolkbreuk / stortregen',
      `${rainMm.toFixed(1).replace('.', ',')} mm neerslag — zeer slecht zicht en aquaplaning.`
    );
  }

  // 2. Rain tiers (mutually exclusive when not cloudburst)
  if (rainMm <= THRESHOLDS.RAIN.CLOUDBURST_MM) {
    let tierKey = null;
    if (rainMm > THRESHOLDS.RAIN.SEVERE_MM || (rainMm > THRESHOLDS.RAIN.HEAVY_MM && rainProb > THRESHOLDS.RAIN.SEVERE_PROB_PERCENT)) {
      tierKey = 'severe';
    } else if (rainMm > THRESHOLDS.RAIN.MODERATE_MM || (rainMm > 0.3 && rainProb > THRESHOLDS.RAIN.HIGH_PROB_PERCENT)) {
      tierKey = 'moderate';
    } else if (rainMm > THRESHOLDS.RAIN.LIGHT_MM) {
      tierKey = 'light';
    } else if (rainMm > THRESHOLDS.RAIN.TRACE_MM) {
      tierKey = 'trace';
    } else if (rainMm <= THRESHOLDS.RAIN.TRACE_MM && rainProb > 65) {
      tierKey = 'probOnly';
    }

    if (tierKey) {
      const pts = DEDUCTION_RULES.RAIN_TIERS[tierKey][tolerance] ?? 0;
      if (pts < 0) {
        const labels = {
          severe: 'Zware regenval',
          moderate: 'Matige bui',
          light: 'Lichte regen / motregen',
          trace: 'Spatje neerslag / vochtig wegdek',
          probOnly: 'Hoge regenkans (> 65%)',
        };
        addDeduction(
          'precipitation',
          pts,
          false,
          labels[tierKey],
          `${rainMm.toFixed(2).replace('.', ',')} mm (${Math.round(rainProb)}% kans) bij '${tolInfo.label}'.`
        );
      }
    }
  }

  if (!options.skipSlotGearPenalty) {
    const slotWardrobe = WardrobeEngine.evaluateWardrobeForSlot({ temp, rainMm, rainProb }, profile);
    const wRules = DEDUCTION_RULES.WARDROBE;
    if (rainMm >= THRESHOLDS.RAIN.MODERATE_MM && slotWardrobe.missingRainZones.length > 0) {
      addDeduction(
        'gear_soak',
        wRules.waterproofOkMissingPenalty,
        false,
        'Waterdichte kleding ontbreekt',
        `Echte regen: Gore-Tex of regenlaag ontbreekt voor ${slotWardrobe.missingRainZones.join(', ')}.`
      );
    } else if (rainMm > THRESHOLDS.RAIN.LIGHT_MM && slotWardrobe.missingRainZones.length > 0) {
      addDeduction(
        'precipitation',
        DEDUCTION_RULES.COMPOUND.noRainProtection,
        false,
        'Regenbescherming onvolledig',
        `Geen waterdichte laag voor ${slotWardrobe.missingRainZones.join(', ')}.`
      );
    }
    if (!isFreezing && slotWardrobe.coldMismatchZones.length > 0) {
      let coldGearPts = 0;
      for (const zCfg of WARDROBE_CONFIG.zones) {
        if (slotWardrobe.zones[zCfg.id].tempStatus === 'too_cold') {
          coldGearPts += wRules.wrongSeasonCold[zCfg.id] || 0;
        }
      }
      coldGearPts = Math.max(wRules.wrongSeasonCold.maxTotal, coldGearPts);
      if (coldGearPts < 0) {
        addDeduction(
          'temperature',
          coldGearPts,
          false,
          'Kleding te fris voor temperatuur',
          `Geen geschikte koudebescherming voor ${slotWardrobe.coldMismatchZones.join(', ')}.`
        );
      }
    }
  }

  // 3. Wind gusts (mutually exclusive when <= 75 km/u)
  if (gustsKmh <= THRESHOLDS.WIND.DANGEROUS_GUSTS) {
    const crossInfo = slot.crosswindKmh != null ? ` (waarvan ~${Math.round(slot.crosswindKmh)} km/u zijwind)` : '';
    if (gustsKmh > userMaxGusts + 10) {
      addDeduction(
        'wind',
        DEDUCTION_RULES.WIND_TIERS.overUserPlus10,
        false,
        'Flink over persoonlijke windlimiet',
        `Windstoten ${Math.round(gustsKmh)} km/u vs. limiet ${userMaxGusts} km/u${crossInfo}.`
      );
    } else if (gustsKmh > userMaxGusts) {
      addDeduction(
        'wind',
        DEDUCTION_RULES.WIND_TIERS.overUser,
        false,
        'Boven persoonlijke windlimiet',
        `Windstoten ${Math.round(gustsKmh)} km/u vs. limiet ${userMaxGusts} km/u${crossInfo}.`
      );
    } else if (gustsKmh > THRESHOLDS.WIND.STRONG_GUSTS) {
      addDeduction(
        'wind',
        DEDUCTION_RULES.WIND_TIERS.over50,
        false,
        'Felle windstoten (> 50 km/u)',
        `Windstoten ${Math.round(gustsKmh)} km/u${crossInfo}.`
      );
    } else if (gustsKmh > THRESHOLDS.WIND.MODERATE_GUSTS) {
      addDeduction(
        'wind',
        DEDUCTION_RULES.WIND_TIERS.over40,
        false,
        'Matige windstoten (> 40 km/u)',
        `Windstoten ${Math.round(gustsKmh)} km/u${crossInfo}.`
      );
    }
  }

  // 4. Temperature, compound cold/wet & seasonal hazards (only if !isFreezing)
  const isColdWet = !isFreezing && temp <= THRESHOLDS.TEMP.COMPOUND_COLD_WET && rainMm >= THRESHOLDS.RAIN.TRACE_MM;
  if (!isFreezing) {
    if (isColdWet) {
      addDeduction(
        'cold_wet',
        DEDUCTION_RULES.COMPOUND.coldWet,
        false,
        'Koud & nat wegdek (≤ 7 °C)',
        `${temp.toFixed(1).replace('.', ',')} °C met nat asfalt — verminderde bandengrip.`
      );
    }

    const month = dateObj.getMonth();
    const isAutumn = month >= 8 && month <= 11;
    if (isAutumn && (rainMm >= THRESHOLDS.RAIN.TRACE_MM || gustsKmh >= THRESHOLDS.WIND.MODERATE_GUSTS)) {
      addDeduction(
        'seasonal',
        DEDUCTION_RULES.COMPOUND.autumnLeaves,
        false,
        'Herfstbladerdek & gladheid',
        'Sept–dec + neerslag of wind: let op natte bladeren in bochten.'
      );
    }

    if (temp < minTemp || temp < THRESHOLDS.TEMP.HEATED_GLOVES_FLOOR) {
      if (hasHeatedGloves && temp >= THRESHOLDS.TEMP.HEATED_GLOVES_FLOOR) {
        addDeduction(
          'temperature',
          DEDUCTION_RULES.COMPOUND.coldHeatedGloves,
          false,
          'Kou gecompenseerd door verwarmde handschoenen',
          `${temp.toFixed(1).replace('.', ',')} °C (< ${minTemp} °C), maar verwarmde handschoenen actief.`
        );
      } else if (hasHeatedGrips && temp >= THRESHOLDS.TEMP.COLD_RISK) {
        addDeduction(
          'temperature',
          DEDUCTION_RULES.COMPOUND.coldHeatedGrips,
          false,
          'Kou deels gecompenseerd door handvatverwarming',
          `${temp.toFixed(1).replace('.', ',')} °C (< ${minTemp} °C), handvatverwarming actief.`
        );
      } else {
        addDeduction(
          'temperature',
          DEDUCTION_RULES.COMPOUND.coldNoHeatedGloves,
          false,
          'Onder persoonlijke minimumtemperatuur',
          `${temp.toFixed(1).replace('.', ',')} °C (jouw ondergrens: ${minTemp} °C).`
        );
      }
    } else if (temp >= minTemp && temp < THRESHOLDS.TEMP.FRESH_UPPER && !isColdWet) {
      addDeduction(
        'temperature',
        DEDUCTION_RULES.COMPOUND.fresh,
        false,
        'Fris rijweer (< 8 °C)',
        `${temp.toFixed(1).replace('.', ',')} °C — kleed je warm aan.`
      );
    }

    if (temp > THRESHOLDS.TEMP.EXTREME_HEAT) {
      const heatPts = hasMeshJacket
        ? DEDUCTION_RULES.COMPOUND.extremeHeatWithMesh
        : DEDUCTION_RULES.COMPOUND.extremeHeat;
      addDeduction(
        'temperature',
        heatPts,
        false,
        'Extreme hitte (> 31 °C)',
        `${temp.toFixed(1).replace('.', ',')} °C${hasMeshJacket ? ' (verlicht door doorwaaijas)' : ' — oververhittingsrisico in motorpak'}.`
      );
    }
  }

  // 5. Verdict & Caps
  const isWetForAvoid = tolerance === 'avoid' && (rainMm >= THRESHOLDS.RAIN.LIGHT_MM || isColdWet);
  const isRed = hasInstantNoGo || score < 50 || isWetForAvoid;
  const isYellow = !isRed && (score < 80 || rainMm >= THRESHOLDS.RAIN.LIGHT_MM || isColdWet);

  if (hasInstantNoGo) {
    score = Math.min(score, DEDUCTION_RULES.CAPS.instantNoGo);
  } else if (isRed) {
    score = Math.min(score, DEDUCTION_RULES.CAPS.red);
  } else if (isYellow || isColdWet) {
    score = Math.min(score, DEDUCTION_RULES.CAPS.yellowOrColdWet);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = isRed ? 'red' : isYellow ? 'yellow' : 'green';
  const grip = computeGrip({ temp, rainMm, gustsKmh, wmoCode, dateObj });

  return {
    score,
    verdict,
    hasInstantNoGo,
    isFreezing,
    isColdWet,
    deductions,
    grip,
    metrics: {
      temp,
      apparentTemp,
      rainMm,
      rainProb,
      gustsKmh,
      windSpeedKmh,
      wmoCode,
      beaufort: kmhToBeaufort(windSpeedKmh),
      gustBeaufort: kmhToBeaufort(gustsKmh),
    },
  };
}

  function classifyRainExposure(checkpoints) {
  return WardrobeEngine.classifyRainExposure(checkpoints);
}

  function classifyCorridorScenario(checkpoints) {
  if (!checkpoints || checkpoints.length === 0) return 'FULLY_DRY';
  const rainThreshold = THRESHOLDS.RAIN.LIGHT_MM;
  const startWet = WardrobeEngine.normalizeRainMm15(checkpoints[0].weather) >= rainThreshold;
  const laterWet = checkpoints.slice(1).some((cp) => WardrobeEngine.normalizeRainMm15(cp.weather) >= rainThreshold);

  if (!startWet && !laterWet) return 'FULLY_DRY';
  if (!startWet && laterWet) return 'RIDING_INTO_RAIN';
  if (startWet && !laterWet) return 'CLEARING_UP';
  return 'RAIN_THROUGHOUT';
}

  const CORRIDOR_SCENARIO_LABELS = {
  FULLY_DRY: { label: 'Volledig droog traject', badge: 'status-green' },
  RIDING_INTO_RAIN: { label: 'Je rijdt een bui in', badge: 'status-yellow' },
  CLEARING_UP: { label: 'Nat vertrek, klaart op', badge: 'status-yellow' },
  RAIN_THROUGHOUT: { label: 'Regen over het hele traject', badge: 'status-red' },
};

  function scoreCommuteTrip(tripData, profile) {
  const { checkpoints = [] } = tripData;
  const direction = tripData.direction || 'morning';
  const tolInfo = getTripToleranceInfo(profile, direction);

  if (checkpoints.length === 0) {
    const emptyExposure = classifyRainExposure([]);
    const emptyWardrobeEval = WardrobeEngine.evaluateWardrobeForTrip({ minTemp: 12, maxTemp: 12 }, emptyExposure, profile);
    return {
      ...tripData,
      toleranceInfo: tolInfo,
      score: 100,
      verdict: 'green',
      hasInstantNoGo: false,
      isColdWet: false,
      deductions: [],
      weakestCheckpoint: null,
      corridorScenario: 'FULLY_DRY',
      rainExposure: emptyExposure,
      wardrobeEval: emptyWardrobeEval,
      summary: {
        minTemp: 12,
        maxTemp: 12,
        minApparentTemp: 10,
        maxRainMm: 0,
        maxRainProb: 0,
        maxGustsKmh: 0,
        maxCrosswindKmh: 0,
        minGripPercent: 100,
        gripLabel: 'Optimaal droog',
        hasSolarGlare: false,
      },
    };
  }

  const scoredCheckpoints = checkpoints.map((cp) => {
    const slotEval = scoreSlot(
      {
        ...cp.weather,
        dateObj: cp.arrivalDate,
        crosswindKmh: cp.crosswindKmh,
      },
      profile,
      `${cp.clockTime} (+${cp.offsetMin}m · ${cp.areaLabel})`,
      { direction, toleranceId: tolInfo.id, skipSlotGearPenalty: true }
    );
    return {
      ...cp,
      evaluation: slotEval,
    };
  });

  // Weakest link across all 15-minute checkpoints
  const rank = { red: 0, yellow: 1, green: 2 };
  const weakest = scoredCheckpoints.reduce((worst, cur) => {
    if (!worst) return cur;
    if (rank[cur.evaluation.verdict] < rank[worst.evaluation.verdict]) return cur;
    if (rank[cur.evaluation.verdict] === rank[worst.evaluation.verdict] && cur.evaluation.score < worst.evaluation.score) {
      return cur;
    }
    return worst;
  }, null);

  const minTemp = Math.min(...scoredCheckpoints.map((c) => c.weather.temp));
  const maxTemp = Math.max(...scoredCheckpoints.map((c) => c.weather.temp));
  const minApparentTemp = Math.min(...scoredCheckpoints.map((c) => c.weather.apparentTemp));
  const maxRainMm = Math.max(...scoredCheckpoints.map((c) => WardrobeEngine.normalizeRainMm15(c.weather)));
  const maxRainProb = Math.max(...scoredCheckpoints.map((c) => c.weather.rainProb));
  const maxGustsKmh = Math.max(...scoredCheckpoints.map((c) => c.weather.gustsKmh));
  const maxCrosswindKmh = Math.max(...scoredCheckpoints.map((c) => c.crosswindKmh || 0));
  const hasSolarGlare = scoredCheckpoints.some((c) => c.solarGlare?.hasGlare);
  const minGripObj = scoredCheckpoints.reduce(
    (m, c) => (c.evaluation.grip.percent < m.percent ? c.evaluation.grip : m),
    scoredCheckpoints[0].evaluation.grip
  );

  const rainExposure = classifyRainExposure(scoredCheckpoints);
  const wardrobeEval = WardrobeEngine.evaluateWardrobeForTrip({ minTemp, maxTemp }, rainExposure, profile);

  let tripScore = weakest.evaluation.score;
  let tripVerdict = weakest.evaluation.verdict;
  const tripDeductions = [...weakest.evaluation.deductions];

  const addTripDeduction = (category, points, title, desc) => {
    if (points >= 0) return;
    tripScore += points;
    tripDeductions.push({
      category,
      points,
      isInstantNoGo: false,
      title,
      desc,
      contextLabel: `${tripData.label || direction} · ${rainExposure.label}`,
    });
  };

  const wRules = DEDUCTION_RULES.WARDROBE;
  const isRealOrHeavyRain = rainExposure.key === 'REAL_RAIN' || rainExposure.key === 'HEAVY_RAIN';
  const hasInstantNoGo = scoredCheckpoints.some((c) => c.evaluation.hasInstantNoGo);
  const isColdWet = scoredCheckpoints.some((c) => c.evaluation.isColdWet);
  let effectiveYellowCap = DEDUCTION_RULES.CAPS.yellowOrColdWet;

  // Regentolerantie vs. kledingkast-evaluatie
  if (tolInfo.id === 'strict_dry' && rainExposure.key !== 'DRY') {
    if (rainExposure.maxRainMm >= THRESHOLDS.RAIN.TRACE_MM) {
      addTripDeduction(
        'precipitation',
        wRules.strictDryPenalty,
        'Voorkeur: Alleen droog rijden',
        `Neerslag onderweg (${rainExposure.label}).`
      );
      tripVerdict = 'red';
    }
  } else if (tolInfo.id === 'light_rain_ok') {
    if (rainExposure.key === 'LIGHT_RAIN' && wardrobeEval.allRainCovered) {
      tripScore = Math.min(wRules.lightRainOkCap, tripScore + wRules.lightRainOkBonus);
      if (!isColdWet) {
        effectiveYellowCap = Math.max(effectiveYellowCap, wRules.lightRainOkCap);
      }
    } else if (isRealOrHeavyRain) {
      addTripDeduction(
        'precipitation',
        wRules.lightRainOkRealRainPenalty,
        'Echte regen overschrijdt limiet',
        `Past niet bij jouw voorkeur '${tolInfo.label}' (${rainExposure.label}).`
      );
    }
  } else if (tolInfo.id === 'waterproof_ok' && isRealOrHeavyRain) {
    if (wardrobeEval.allRainCovered) {
      tripScore = Math.min(wRules.waterproofOkCap, tripScore + wRules.waterproofOkRelief);
    } else {
      addTripDeduction(
        'precipitation',
        wRules.waterproofOkMissingPenalty,
        'Waterdichte kleding ontbreekt',
        `Echte regen: Gore-Tex of regenlaag ontbreekt voor ${wardrobeEval.missingRainZones.join(', ')}.`
      );
    }
  }

  // Zone-specifieke regendoorslag & natte-sokken aftrek
  if (rainExposure.key !== 'DRY') {
    const penaltyFactor = tolInfo.id === 'all_weather' ? wRules.allWeatherFactor : 1;
    const isLight = rainExposure.key === 'LIGHT_RAIN';
    const soakTable = isLight ? wRules.soakLightRain : wRules.soakRealRain;
    const targetStatus = isLight ? 'borderline' : 'soaked';

    for (const zCfg of WARDROBE_CONFIG.zones) {
      const zEval = wardrobeEval.zones[zCfg.id];
      if (zEval.rainStatus === targetStatus) {
        const rawPts = soakTable[zCfg.id] || 0;
        const pts = Math.round(rawPts * penaltyFactor);
        if (pts < 0) {
          const title = isLight
            ? `${zCfg.singular} wordt vochtig`
            : zCfg.id === 'boots'
              ? 'Risico op natte sokken!'
              : `${zCfg.singular} slaat door`;
          addTripDeduction('gear_soak', pts, title, zEval.missingHint || zEval.reason);
        }
      }
    }
  }

  // Zone-specifieke seizoens- / thermische mismatch
  if (!hasInstantNoGo) {
    let coldPts = 0;
    const coldZones = [];
    let hotPts = 0;
    const hotZones = [];

    for (const zCfg of WARDROBE_CONFIG.zones) {
      const zEval = wardrobeEval.zones[zCfg.id];
      if (zEval.tempStatus === 'too_cold') {
        coldPts += wRules.wrongSeasonCold[zCfg.id] || 0;
        coldZones.push(zCfg.singular);
      } else if (zEval.tempStatus === 'too_warm') {
        hotPts += wRules.wrongSeasonHot[zCfg.id] || 0;
        hotZones.push(zCfg.singular);
      }
    }

    coldPts = Math.max(wRules.wrongSeasonCold.maxTotal, coldPts);
    if (coldPts < 0) {
      addTripDeduction(
        'temperature',
        coldPts,
        'Kleding te koud voor rit',
        `Winterkleding of thermolaag ontbreekt voor ${coldZones.join(', ')} (${minTemp.toFixed(1).replace('.', ',')} °C).`
      );
    }

    hotPts = Math.max(wRules.wrongSeasonHot.maxTotal, hotPts);
    if (hotPts < 0) {
      addTripDeduction(
        'temperature',
        hotPts,
        'Kleding te warm voor rit',
        `Luchtiger alternatief ontbreekt voor ${hotZones.join(', ')} (${maxTemp.toFixed(1).replace('.', ',')} °C).`
      );
    }
  }

  if (hasInstantNoGo) {
    tripScore = Math.min(tripScore, DEDUCTION_RULES.CAPS.instantNoGo);
    tripVerdict = 'red';
  } else if (tripVerdict === 'red' || tripScore < 50) {
    tripScore = Math.min(tripScore, DEDUCTION_RULES.CAPS.red);
    tripVerdict = 'red';
  } else if (tripVerdict === 'yellow' || tripScore < 80 || isColdWet) {
    tripScore = Math.min(tripScore, effectiveYellowCap);
    tripVerdict = 'yellow';
  } else {
    tripVerdict = 'green';
  }
  tripScore = Math.max(0, Math.min(100, Math.round(tripScore)));

  const corridorScenario = classifyCorridorScenario(scoredCheckpoints);

  return {
    ...tripData,
    toleranceInfo: tolInfo,
    checkpoints: scoredCheckpoints,
    weakestCheckpoint: weakest,
    score: tripScore,
    verdict: tripVerdict,
    hasInstantNoGo,
    isColdWet,
    deductions: tripDeductions,
    corridorScenario,
    rainExposure,
    wardrobeEval,
    summary: {
      minTemp,
      maxTemp,
      minApparentTemp,
      maxRainMm,
      maxRainProb,
      maxGustsKmh,
      maxCrosswindKmh,
      minGripPercent: minGripObj.percent,
      gripLabel: minGripObj.label,
      hasSolarGlare,
    },
  };
}

  function scoreDay(morningTrip, eveningTrip, profile) {
  const minScore = Math.min(morningTrip.score, eveningTrip.score);
  const hasInstantNoGo = morningTrip.hasInstantNoGo || eveningTrip.hasInstantNoGo;
  const isColdWet = morningTrip.isColdWet || eveningTrip.isColdWet;

  let verdict = 'green';
  if (hasInstantNoGo || minScore < 50 || morningTrip.verdict === 'red' || eveningTrip.verdict === 'red') {
    verdict = 'red';
  } else if (
    minScore < 80 ||
    morningTrip.verdict === 'yellow' ||
    eveningTrip.verdict === 'yellow' ||
    isColdWet
  ) {
    verdict = 'yellow';
  }

  const weakestTrip = morningTrip.score <= eveningTrip.score ? morningTrip : eveningTrip;
  const sublineByVerdict = {
    green: {
      headline: 'RIDE ON!',
      subline: 'Groen licht voor heen- en terugrit passend bij jouw kledingkast.',
      badge: 'Groen Licht',
    },
    yellow: {
      headline: 'OPLETTEN',
      subline: 'Te doen met jouw kledingkast, let wel op wind, kou of neerslag.',
      badge: 'Opletten',
    },
    red: {
      headline: 'DIE HARD ONLY · KOEKBLIK DAG',
      subline: 'Overschrijdt jouw comfort- of veiligheidsgrens. Pak bij voorkeur de auto.',
      badge: 'No-Go / Auto',
    },
  };
  const verdictMeta = { ...sublineByVerdict[verdict] };

  if (morningTrip.verdict !== eveningTrip.verdict) {
    verdictMeta.subline = `Heen (${morningTrip.toleranceInfo.label}) en terug (${eveningTrip.toleranceInfo.label}) wijken onderling af — open Score & Info voor details.`;
  }

  const gearAdvice = WardrobeEngine.evaluateWardrobeForDay(morningTrip, eveningTrip, profile);

  return {
    score: minScore,
    verdict,
    verdictMeta,
    hasInstantNoGo,
    isColdWet,
    weakestTrip,
    morningTrip,
    eveningTrip,
    gearAdvice,
  };
}

  global.GRIP = global.GRIP || {};
  global.GRIP.ScoreEngine = {
    getWmoInfo,
    kmhToBeaufort,
    getTripToleranceInfo,
    computeGrip,
    scoreSlot,
    classifyRainExposure,
    classifyCorridorScenario,
    CORRIDOR_SCENARIO_LABELS,
    scoreCommuteTrip,
    scoreDay,
  };
})(window);
