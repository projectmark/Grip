/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Unified ScoreEngine 2.0 (Zone Gear & Ochtend/Avond)
   Conform reference_point_system.md incl. Section 6 + Kledingkast & Duur-analyse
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
    WATERPROOF_LEVELS,
    WINTER_CODES,
    WMO_CODES,
    createDefaultProfile,
  } = global.GRIP.Config;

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

  function getEffectiveGear(profile) {
  const zones = profile?.gearZones || {};
  const extras = profile?.gear || {};
  const defZones = DEFAULT_PROFILE_REF.gearZones;

  const jacket = zones.jacket || defZones.jacket;
  const pants = zones.pants || defZones.pants;
  const gloves = zones.gloves || defZones.gloves;
  const boots = zones.boots || defZones.boots;

  return {
    jacketWarmth: jacket.warmth,
    pantsWarmth: pants.warmth,
    glovesWarmth: gloves.warmth,
    hasHeatedGloves: gloves.warmth === 'heated',
    hasMeshJacket: jacket.warmth === 'mesh',
    effectiveWaterproof: {
      jacket: extras.rain_jacket ? 'waterproof' : jacket.waterproof,
      pants: extras.rain_pants ? 'waterproof' : pants.waterproof,
      gloves: gloves.waterproof,
      boots: extras.rain_overshoes ? 'waterproof' : boots.waterproof,
    },
    rawZones: { jacket, pants, gloves, boots },
    extras,
  };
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
  const rainMm = Math.max(0, Number(slot.rainMm ?? 0));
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

  const gear = getEffectiveGear(profile);
  const hasHeatedGloves = gear.hasHeatedGloves;
  const hasMeshJacket = gear.hasMeshJacket;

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

  if (rainMm > THRESHOLDS.RAIN.LIGHT_MM && gear.effectiveWaterproof.jacket === 'none' && !options.skipSlotGearPenalty) {
    addDeduction(
      'precipitation',
      DEDUCTION_RULES.COMPOUND.noRainProtection,
      false,
      'Jas is niet waterdicht',
      'Je jas biedt geen regenbescherming en er is geen losse regenjas aangevinkt.'
    );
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
  if (!checkpoints || checkpoints.length === 0) {
    return { key: 'DRY', label: 'Volledig droog', wetCount: 0, maxRainMm: 0, totalRainMm: 0, estMinutes: 0 };
  }

  const wetCheckpoints = checkpoints.filter(
    (c) => c.weather.rainMm >= THRESHOLDS.RAIN.LIGHT_MM || (c.weather.rainMm >= THRESHOLDS.RAIN.TRACE_MM && c.weather.rainProb >= 60)
  );
  const maxRainMm = Math.max(...checkpoints.map((c) => c.weather.rainMm));
  const totalRainMm = checkpoints.reduce((s, c) => s + c.weather.rainMm, 0);

  const expRules = DEDUCTION_RULES.TRIP_EXPOSURE;
  if (wetCheckpoints.length === 0 && maxRainMm < THRESHOLDS.RAIN.TRACE_MM) {
    return { key: 'DRY', label: 'Volledig droog traject', wetCount: 0, maxRainMm, totalRainMm, estMinutes: 0 };
  }
  if (wetCheckpoints.length <= 1 && maxRainMm < expRules.briefMaxMm) {
    return {
      key: 'BRIEF_SHOWER',
      label: 'Kort licht buitje (~5–15 min)',
      wetCount: wetCheckpoints.length,
      maxRainMm,
      totalRainMm,
      estMinutes: 10,
    };
  }
  if (wetCheckpoints.length <= 2 && maxRainMm < expRules.intermittentMaxMm) {
    return {
      key: 'INTERMITTENT_WET',
      label: 'Incidenteel nat / matige bui',
      wetCount: wetCheckpoints.length,
      maxRainMm,
      totalRainMm,
      estMinutes: wetCheckpoints.length * 15,
    };
  }
  return {
    key: 'SUSTAINED_DOWNPOUR',
    label: `Langdurige of stevige regen (~${Math.max(15, wetCheckpoints.length * 15)} min)`,
    wetCount: wetCheckpoints.length,
    maxRainMm,
    totalRainMm,
    estMinutes: Math.max(15, wetCheckpoints.length * 15),
  };
}

  function evaluateZoneWaterproofStatus(zoneId, effectiveWp, exposureKey) {
  if (exposureKey === 'DRY') {
    return { zoneId, effectiveWp, status: 'dry', label: 'Blijft droog' };
  }
  if (effectiveWp === 'waterproof') {
    return { zoneId, effectiveWp, status: 'dry', label: 'Blijft droog (waterdicht)' };
  }
  if (effectiveWp === 'shower_ok') {
    if (exposureKey === 'BRIEF_SHOWER') {
      return { zoneId, effectiveWp, status: 'dry', label: 'Kort buitje (5–10 min) goed te doen' };
    }
    if (exposureKey === 'INTERMITTENT_WET') {
      return {
        zoneId,
        effectiveWp,
        status: 'borderline',
        label: zoneId === 'boots' ? 'Op het randje — let op natte sokken' : 'Op het randje — kans op doorslaan',
      };
    }
    return {
      zoneId,
      effectiveWp,
      status: 'soaked',
      label: zoneId === 'boots' ? 'Risico op natte sokken bij lange bui!' : 'Slaat door bij gietende/lange regen!',
    };
  }
  // effectiveWp === 'none'
  if (exposureKey === 'BRIEF_SHOWER') {
    return {
      zoneId,
      effectiveWp,
      status: 'borderline',
      label: zoneId === 'boots' ? 'Vochtige sokken risico bij spatwater' : 'Wordt vochtig (niet waterdicht)',
    };
  }
  return {
    zoneId,
    effectiveWp,
    status: 'soaked',
    label: zoneId === 'boots' ? 'Natte sokken risico! (niet waterdicht)' : 'Wordt kletsnat (niet waterdicht)',
  };
}

  function evaluateAllZonesForExposure(profile, exposureKey) {
  const gear = getEffectiveGear(profile);
  const wp = gear.effectiveWaterproof;
  return {
    jacket: evaluateZoneWaterproofStatus('jacket', wp.jacket, exposureKey),
    pants: evaluateZoneWaterproofStatus('pants', wp.pants, exposureKey),
    gloves: evaluateZoneWaterproofStatus('gloves', wp.gloves, exposureKey),
    boots: evaluateZoneWaterproofStatus('boots', wp.boots, exposureKey),
  };
}

  function classifyCorridorScenario(checkpoints) {
  if (!checkpoints || checkpoints.length === 0) return 'FULLY_DRY';
  const rainThreshold = THRESHOLDS.RAIN.LIGHT_MM;
  const startWet = checkpoints[0].weather.rainMm >= rainThreshold;
  const laterWet = checkpoints.slice(1).some((cp) => cp.weather.rainMm >= rainThreshold);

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
      rainExposure: classifyRainExposure([]),
      zoneStatuses: evaluateAllZonesForExposure(profile, 'DRY'),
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

  const rainExposure = classifyRainExposure(scoredCheckpoints);
  const zoneStatuses = evaluateAllZonesForExposure(profile, rainExposure.key);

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

  // Duur & Kledingkast-doorslag evaluatie
  const expRules = DEDUCTION_RULES.TRIP_EXPOSURE;
  if (tolInfo.id === 'strict_dry' && rainExposure.key !== 'DRY') {
    if (rainExposure.maxRainMm >= THRESHOLDS.RAIN.TRACE_MM) {
      addTripDeduction(
        'precipitation',
        expRules.strictDryPenalty,
        'Voorkeur: Droog aankomen',
        `Neerslag onderweg (${rainExposure.label}).`
      );
      tripVerdict = 'red';
    }
  } else if (tolInfo.id === 'short_shower') {
    if (rainExposure.key === 'BRIEF_SHOWER' && zoneStatuses.jacket.status === 'dry' && zoneStatuses.boots.status !== 'soaked') {
      // Korte bui van 5-10 min kan prima met redelijke kleding -> verzacht score licht
      tripScore = Math.min(expRules.briefShowerCap, tripScore + expRules.briefShowerBonus);
    } else if (rainExposure.key === 'SUSTAINED_DOWNPOUR') {
      addTripDeduction(
        'precipitation',
        expRules.sustainedOnShort,
        'Langdurige / gietende regen',
        `Past niet bij jouw limiet '${tolInfo.label}' (${rainExposure.label}).`
      );
    }
  } else if (tolInfo.id === 'moderate_rain' && rainExposure.key === 'SUSTAINED_DOWNPOUR') {
    addTripDeduction(
      'precipitation',
      expRules.sustainedOnModerate,
      'Aanhoudende / gietende regen',
      `${rainExposure.label} — zwaarder dan incidenteel nat.`
    );
  }

  // Zone-specifieke doorslag & natte-sokken aftrek
  if (rainExposure.key !== 'DRY') {
    const penaltyFactor = tolInfo.id === 'all_weather' ? expRules.allWeatherFactor : 1;
    const soakSpecs = [
      { key: 'jacket', pts: expRules.jacketSoak, title: 'Motorjas slaat door', hint: ' Tip: neem een losse regenjas mee.' },
      { key: 'pants', pts: expRules.pantsSoak, title: 'Motorbroek wordt nat', hint: ' Tip: losse regenbroek meenemen.' },
      { key: 'boots', pts: expRules.bootsSoak, title: 'Risico op natte sokken!', hint: ' Tip: regenoverschoenen of waterdichte laarzen.' },
      { key: 'gloves', pts: expRules.glovesSoak, title: 'Handschoenen worden nat', hint: '' },
    ];
    for (const spec of soakSpecs) {
      if (zoneStatuses[spec.key].status === 'soaked') {
        addTripDeduction(
          'gear_soak',
          Math.round(spec.pts * penaltyFactor),
          spec.title,
          `${zoneStatuses[spec.key].label}${spec.hint}`
        );
      }
    }
  }

  const hasInstantNoGo = scoredCheckpoints.some((c) => c.evaluation.hasInstantNoGo);
  const isColdWet = scoredCheckpoints.some((c) => c.evaluation.isColdWet);

  if (hasInstantNoGo) {
    tripScore = Math.min(tripScore, DEDUCTION_RULES.CAPS.instantNoGo);
    tripVerdict = 'red';
  } else if (tripVerdict === 'red' || tripScore < 50) {
    tripScore = Math.min(tripScore, DEDUCTION_RULES.CAPS.red);
    tripVerdict = 'red';
  } else if (tripVerdict === 'yellow' || tripScore < 80 || isColdWet) {
    tripScore = Math.min(tripScore, DEDUCTION_RULES.CAPS.yellowOrColdWet);
    tripVerdict = 'yellow';
  } else {
    tripVerdict = 'green';
  }
  tripScore = Math.max(0, Math.min(100, Math.round(tripScore)));

  const minTemp = Math.min(...scoredCheckpoints.map((c) => c.weather.temp));
  const maxTemp = Math.max(...scoredCheckpoints.map((c) => c.weather.temp));
  const minApparentTemp = Math.min(...scoredCheckpoints.map((c) => c.weather.apparentTemp));
  const maxRainMm = Math.max(...scoredCheckpoints.map((c) => c.weather.rainMm));
  const maxRainProb = Math.max(...scoredCheckpoints.map((c) => c.weather.rainProb));
  const maxGustsKmh = Math.max(...scoredCheckpoints.map((c) => c.weather.gustsKmh));
  const maxCrosswindKmh = Math.max(...scoredCheckpoints.map((c) => c.crosswindKmh || 0));
  const hasSolarGlare = scoredCheckpoints.some((c) => c.solarGlare?.hasGlare);
  const minGripObj = scoredCheckpoints.reduce(
    (m, c) => (c.evaluation.grip.percent < m.percent ? c.evaluation.grip : m),
    scoredCheckpoints[0].evaluation.grip
  );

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
    zoneStatuses,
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
      subline: 'Te doen met jouw kledingkast, let wel op wind, kou of een natte zone.',
      badge: 'Opletten',
    },
    red: {
      headline: 'DIE HARD ONLY · KOEKBLIK DAG',
      subline: 'Overschrijdt jouw comfort- of veiligheidsgrens. Pak bij voorkeur de auto.',
      badge: 'No-Go / Auto',
    },
  };
  const verdictMeta = { ...sublineByVerdict[verdict] };

  // Voeg directe duiding toe als ochtend en avond sterk verschillen (zonder tussentijdse punten te lekken)
  if (morningTrip.verdict !== eveningTrip.verdict) {
    verdictMeta.subline = `Heen (${morningTrip.toleranceInfo.label}) en terug (${eveningTrip.toleranceInfo.label}) wijken onderling af — open Score & Info voor details.`;
  }

  const gearAdvice = computeGearAdvice(morningTrip, eveningTrip, profile);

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

  function computeGearAdvice(morningTrip, eveningTrip, profile) {
  const minTemp = Math.min(morningTrip.summary.minTemp, eveningTrip.summary.minTemp);
  const maxTemp = Math.max(morningTrip.summary.maxTemp, eveningTrip.summary.maxTemp);
  const maxRain = Math.max(morningTrip.summary.maxRainMm, eveningTrip.summary.maxRainMm);
  const hasGlare = morningTrip.summary.hasSolarGlare || eveningTrip.summary.hasSolarGlare;
  const gear = getEffectiveGear(profile);

  // Kies de zwaarste blootstelling van de dag voor de zone-check
  const exposureRank = { DRY: 0, BRIEF_SHOWER: 1, INTERMITTENT_WET: 2, SUSTAINED_DOWNPOUR: 3 };
  const worstExposure =
    exposureRank[morningTrip.rainExposure?.key || 'DRY'] >= exposureRank[eveningTrip.rainExposure?.key || 'DRY']
      ? morningTrip.rainExposure
      : eveningTrip.rainExposure;
  const zones = evaluateAllZonesForExposure(profile, worstExposure?.key || 'DRY');

  const items = [];

  // 1. Jas
  const jacketLabels = { mesh: 'Doorwaaijas', allround: '3-seizoenen jas', winter: 'Warme motorjas' };
  const jacketWpLabel = WATERPROOF_LEVELS[gear.effectiveWaterproof.jacket]?.shortLabel || '';
  items.push({
    emoji: '🧥',
    title: `${jacketLabels[gear.jacketWarmth] || 'Motorjas'} · ${jacketWpLabel}`,
    reason:
      maxRain >= THRESHOLDS.RAIN.TRACE_MM
        ? `${zones.jacket.label} (${worstExposure.label})`
        : minTemp < 8
          ? `Beschermt goed bij ${minTemp.toFixed(1).replace('.', ',')} °C`
          : `Prima voor ${minTemp.toFixed(0)}–${maxTemp.toFixed(0)} °C`,
    status: zones.jacket.status === 'soaked' ? 'missing' : zones.jacket.status === 'borderline' ? 'warn' : 'owned',
    missingHint: zones.jacket.status === 'soaked' ? 'Neem losse regenjas mee tegen doorslaan!' : null,
  });

  // 2. Broek
  const pantsLabels = { jeans: 'Motorjeans', allround: 'Motorbroek', winter: 'Warme motorbroek' };
  const pantsWpLabel = WATERPROOF_LEVELS[gear.effectiveWaterproof.pants]?.shortLabel || '';
  items.push({
    emoji: '👖',
    title: `${pantsLabels[gear.pantsWarmth] || 'Motorbroek'} · ${pantsWpLabel}`,
    reason:
      maxRain >= THRESHOLDS.RAIN.TRACE_MM
        ? zones.pants.label
        : minTemp < 8 && gear.pantsWarmth === 'jeans'
          ? `Fris (${minTemp.toFixed(1).replace('.', ',')} °C) — thermolegging of warme broek aangeraden`
          : `Comfortabel bij ${minTemp.toFixed(0)}–${maxTemp.toFixed(0)} °C`,
    status: zones.pants.status === 'soaked' ? 'missing' : zones.pants.status === 'borderline' ? 'warn' : 'owned',
    missingHint:
      zones.pants.status !== 'dry' && !gear.extras.rain_pants
        ? 'Niet waterdicht — losse regenbroek meenemen'
        : null,
  });

  // 3. Handschoenen
  const glovesLabels = {
    summer: 'Zomerhandschoenen',
    mid: 'Mid-season handschoenen',
    winter: 'Winterhandschoenen',
    heated: 'Verwarmde handschoenen',
  };
  const glovesWpLabel = WATERPROOF_LEVELS[gear.effectiveWaterproof.gloves]?.shortLabel || '';
  const glovesTooCold = minTemp < 8 && (gear.glovesWarmth === 'summer' || gear.glovesWarmth === 'mid');
  items.push({
    emoji: gear.hasHeatedGloves ? '🔥' : '🧤',
    title: `${glovesLabels[gear.glovesWarmth] || 'Handschoenen'} · ${glovesWpLabel}`,
    reason:
      maxRain >= THRESHOLDS.RAIN.TRACE_MM
        ? `${zones.gloves.label} · Min. ${minTemp.toFixed(1).replace('.', ',')} °C`
        : gear.hasHeatedGloves && minTemp < 12
          ? `Ideaal bij ${minTemp.toFixed(1).replace('.', ',')} °C (compenseert kou)`
          : `Min. rit-temp ${minTemp.toFixed(1).replace('.', ',')} °C`,
    status: zones.gloves.status === 'soaked' || glovesTooCold ? 'missing' : zones.gloves.status === 'borderline' ? 'warn' : 'owned',
    missingHint: glovesTooCold ? 'Te fris voor zomer/mid-handschoenen onder 8 °C' : null,
  });

  // 4. Laarzen & Natte Sokken check
  const bootsWpLabel = WATERPROOF_LEVELS[gear.effectiveWaterproof.boots]?.shortLabel || '';
  items.push({
    emoji: '🥾',
    title: `Laarzen / Schoenen · ${bootsWpLabel}`,
    reason:
      maxRain >= THRESHOLDS.RAIN.TRACE_MM
        ? zones.boots.label
        : 'Droge voeten en sokken verwacht',
    status: zones.boots.status === 'soaked' ? 'missing' : zones.boots.status === 'borderline' ? 'warn' : 'owned',
    missingHint:
      zones.boots.status !== 'dry' && !gear.extras.rain_overshoes
        ? 'Tip: regenoverschoenen voorkomen natte sokken!'
        : null,
  });

  // 5. Vizier
  if (maxRain >= THRESHOLDS.RAIN.LIGHT_MM) {
    items.push({
      emoji: '🪖',
      title: 'Pinlock anti-condens vizier',
      reason: 'Voorkomt beslaan tijdens regen',
      status: gear.extras.extra_pinlock ? 'owned' : 'missing',
      missingHint: gear.extras.extra_pinlock ? null : 'Pinlock aanbevolen bij regen',
    });
  } else if (hasGlare || maxTemp > 20) {
    items.push({
      emoji: '🕶️',
      title: 'Zonnevizier / donker vizier',
      reason: hasGlare ? 'Laagstaande zon recht in rijrichting!' : 'Helder weer onderweg',
      status: gear.extras.extra_sunvisor ? 'owned' : 'warn',
      missingHint: gear.extras.extra_sunvisor ? null : 'Laagstaande zon gedetecteerd',
    });
  }

  return items;
}

  global.GRIP = global.GRIP || {};
  global.GRIP.ScoreEngine = {
    getWmoInfo,
    kmhToBeaufort,
    getTripToleranceInfo,
    getEffectiveGear,
    computeGrip,
    scoreSlot,
    classifyRainExposure,
    evaluateZoneWaterproofStatus,
    evaluateAllZonesForExposure,
    classifyCorridorScenario,
    CORRIDOR_SCENARIO_LABELS,
    scoreCommuteTrip,
    scoreDay,
    computeGearAdvice,
  };
})(window);
