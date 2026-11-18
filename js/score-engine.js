/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Unified ScoreEngine 2.0 (Single Source of Truth)
   Conform reference_point_system.md incl. Section 6 opschoning
   ========================================================================== */

import {
  DEDUCTION_RULES,
  THRESHOLDS,
  THUNDER_CODES,
  WINTER_CODES,
  WMO_CODES,
} from './config.js';

export function getWmoInfo(code) {
  return WMO_CODES[code] || { label: 'Wisselend weer', emoji: '🌤️' };
}

export function kmhToBeaufort(kmh) {
  const limits = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];
  for (let b = 0; b < limits.length; b++) {
    if (kmh <= limits[b]) return b;
  }
  return 12;
}

export function computeGrip(slot) {
  const temp = Number(slot.temp ?? 10);
  const rainMm = Number(slot.rainMm ?? 0);
  const gusts = Number(slot.gustsKmh ?? 0);
  const dateObj = slot.dateObj instanceof Date ? slot.dateObj : new Date();
  const month = dateObj.getMonth();
  const isAutumn = month >= 8 && month <= 11;

  if (temp <= THRESHOLDS.TEMP.FREEZING || WINTER_CODES.has(slot.wmoCode)) {
    return { percent: 25, label: 'Glad & vorstrisico', level: 'red' };
  }
  if (temp <= THRESHOLDS.TEMP.COMPOUND_COLD_WET && rainMm >= THRESHOLDS.RAIN.TRACE_MM) {
    return { percent: 50, label: 'Koud & spekglad (< 7 °C)', level: 'yellow' };
  }
  if (rainMm > THRESHOLDS.RAIN.SEVERE_MM) {
    return { percent: 55, label: 'Glad & nat (zware regen)', level: 'yellow' };
  }
  if (isAutumn && (rainMm >= THRESHOLDS.RAIN.TRACE_MM || gusts >= THRESHOLDS.WIND.MODERATE_GUSTS) && rainMm > 0) {
    return { percent: 65, label: 'Nat herfstbladerdek', level: 'yellow' };
  }
  if (rainMm > 0.3) {
    return { percent: 75, label: 'Vochtig asfalt', level: 'yellow' };
  }
  if (rainMm >= THRESHOLDS.RAIN.TRACE_MM) {
    return { percent: 85, label: 'Licht vochtig wegdek', level: 'green' };
  }
  return { percent: 100, label: 'Optimaal droog', level: 'green' };
}

export function scoreSlot(slot, profile, contextLabel = '') {
  const temp = Number(slot.temp ?? 12);
  const apparentTemp = Number(slot.apparentTemp ?? temp);
  const rainMm = Math.max(0, Number(slot.rainMm ?? 0));
  const rainProb = Math.max(0, Number(slot.rainProb ?? 0));
  const gustsKmh = Math.max(0, Number(slot.gustsKmh ?? 0));
  const windSpeedKmh = Math.max(0, Number(slot.windSpeedKmh ?? 0));
  const wmoCode = Number(slot.wmoCode ?? 0);
  const dateObj = slot.dateObj instanceof Date ? slot.dateObj : new Date();

  const tolerance = profile?.preferences?.rainTolerance || 'flexible';
  const minTemp = Number(profile?.preferences?.minTemp ?? THRESHOLDS.TEMP.DEFAULT_MIN);
  const userMaxGusts = Number(profile?.preferences?.maxGusts ?? THRESHOLDS.WIND.DEFAULT_MAX_GUSTS);

  const gear = profile?.gear || {};
  const hasHeatedGloves = Boolean(gear.gloves_heated);
  const hasRainProtection = Boolean(gear.extra_rainsuit || gear.jacket_goretex);
  const hasMeshJacket = Boolean(gear.jacket_mesh);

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
          `${rainMm.toFixed(2).replace('.', ',')} mm (${Math.round(rainProb)}% kans) bij profiel '${tolerance}'.`
        );
      }
    }
  }

  if (rainMm > THRESHOLDS.RAIN.LIGHT_MM && !hasRainProtection) {
    addDeduction(
      'precipitation',
      DEDUCTION_RULES.COMPOUND.noRainProtection,
      false,
      'Geen regenpak / waterdicht pak',
      'Je kledingkast bevat geen los regenpak of waterdicht Gore-Tex pak.'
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
          'Kou gecompenseerd door handvat-/handschoenverwarming',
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

export function classifyCorridorScenario(checkpoints, tolerance) {
  if (!checkpoints || checkpoints.length === 0) return 'FULLY_DRY';
  const rainThreshold = THRESHOLDS.RAIN.LIGHT_MM;
  const startWet = checkpoints[0].weather.rainMm >= rainThreshold;
  const laterWet = checkpoints.slice(1).some((cp) => cp.weather.rainMm >= rainThreshold);

  if (!startWet && !laterWet) return 'FULLY_DRY';
  if (!startWet && laterWet) return 'RIDING_INTO_RAIN';
  if (startWet && !laterWet) return 'CLEARING_UP';
  return 'RAIN_THROUGHOUT';
}

export const CORRIDOR_SCENARIO_LABELS = {
  FULLY_DRY: { label: 'Volledig droog traject', badge: 'status-green' },
  RIDING_INTO_RAIN: { label: 'Je rijdt een bui in', badge: 'status-yellow' },
  CLEARING_UP: { label: 'Nat vertrek, klaart op', badge: 'status-yellow' },
  RAIN_THROUGHOUT: { label: 'Regen over het hele traject', badge: 'status-red' },
};

export function scoreCommuteTrip(tripData, profile) {
  const { checkpoints = [] } = tripData;
  if (checkpoints.length === 0) {
    return {
      ...tripData,
      score: 100,
      verdict: 'green',
      hasInstantNoGo: false,
      isColdWet: false,
      deductions: [],
      weakestCheckpoint: null,
      corridorScenario: 'FULLY_DRY',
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
      `${cp.clockTime} (+${cp.offsetMin}m · ${cp.areaLabel})`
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
  const maxRainMm = Math.max(...scoredCheckpoints.map((c) => c.weather.rainMm));
  const maxRainProb = Math.max(...scoredCheckpoints.map((c) => c.weather.rainProb));
  const maxGustsKmh = Math.max(...scoredCheckpoints.map((c) => c.weather.gustsKmh));
  const maxCrosswindKmh = Math.max(...scoredCheckpoints.map((c) => c.crosswindKmh || 0));
  const hasSolarGlare = scoredCheckpoints.some((c) => c.solarGlare?.hasGlare);
  const minGripObj = scoredCheckpoints.reduce(
    (m, c) => (c.evaluation.grip.percent < m.percent ? c.evaluation.grip : m),
    scoredCheckpoints[0].evaluation.grip
  );

  const corridorScenario = classifyCorridorScenario(scoredCheckpoints, profile?.preferences?.rainTolerance);

  return {
    ...tripData,
    checkpoints: scoredCheckpoints,
    weakestCheckpoint: weakest,
    score: weakest.evaluation.score,
    verdict: weakest.evaluation.verdict,
    hasInstantNoGo: scoredCheckpoints.some((c) => c.evaluation.hasInstantNoGo),
    isColdWet: scoredCheckpoints.some((c) => c.evaluation.isColdWet),
    deductions: weakest.evaluation.deductions,
    corridorScenario,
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

export function scoreDay(morningTrip, eveningTrip, profile) {
  const tolerance = profile?.preferences?.rainTolerance || 'flexible';
  const minScore = Math.min(morningTrip.score, eveningTrip.score);
  const hasInstantNoGo = morningTrip.hasInstantNoGo || eveningTrip.hasInstantNoGo;
  const isColdWet = morningTrip.isColdWet || eveningTrip.isColdWet;
  const maxRain = Math.max(morningTrip.summary.maxRainMm, eveningTrip.summary.maxRainMm);

  let verdict = 'green';
  if (
    hasInstantNoGo ||
    minScore < 50 ||
    morningTrip.verdict === 'red' ||
    eveningTrip.verdict === 'red' ||
    (tolerance === 'avoid' &&
      (morningTrip.verdict !== 'green' || eveningTrip.verdict !== 'green' || maxRain >= THRESHOLDS.RAIN.LIGHT_MM))
  ) {
    verdict = 'red';
  } else if (
    minScore < 80 ||
    morningTrip.verdict === 'yellow' ||
    eveningTrip.verdict === 'yellow' ||
    maxRain >= THRESHOLDS.RAIN.LIGHT_MM ||
    isColdWet
  ) {
    verdict = 'yellow';
  }

  const weakestTrip = morningTrip.score <= eveningTrip.score ? morningTrip : eveningTrip;
  const verdictMeta = {
    green: {
      headline: 'RIDE ON!',
      subline: 'Groen licht voor heen- en terugrit over alle 15-minuten checkpoints.',
      badge: 'Groen Licht',
    },
    yellow: {
      headline: 'OPLETTEN',
      subline: 'Prima te doen, maar let op regen, wind of fris wegdek onderweg.',
      badge: 'Opletten',
    },
    red: {
      headline: 'DIE HARD ONLY · KOEKBLIK DAG',
      subline: 'Zware omstandigheden of No-Go drempel geraakt. Pak bij voorkeur de auto.',
      badge: 'No-Go / Auto',
    },
  }[verdict];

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

export function computeGearAdvice(morningTrip, eveningTrip, profile) {
  const minTemp = Math.min(morningTrip.summary.minTemp, eveningTrip.summary.minTemp);
  const maxTemp = Math.max(morningTrip.summary.maxTemp, eveningTrip.summary.maxTemp);
  const maxRain = Math.max(morningTrip.summary.maxRainMm, eveningTrip.summary.maxRainMm);
  const hasGlare = morningTrip.summary.hasSolarGlare || eveningTrip.summary.hasSolarGlare;
  const gear = profile?.gear || {};

  const items = [];

  // 1. Handschoenen
  if (gear.gloves_heated && minTemp < 12) {
    items.push({
      emoji: '🔥',
      title: 'Verwarmde handschoenen / handvatverwarming',
      reason: `Minimale rit-temp is ${minTemp.toFixed(1).replace('.', ',')} °C`,
      owned: true,
    });
  } else if (minTemp < 7) {
    items.push({
      emoji: '🧤',
      title: 'Winterhandschoenen',
      reason: `Koud (${minTemp.toFixed(1).replace('.', ',')} °C) — dikke isolatie nodig`,
      owned: Boolean(gear.gloves_winter),
      missingHint: 'Tip: vink winterhandschoenen of handvatverwarming aan in je profiel',
    });
  } else if (minTemp < 15) {
    items.push({
      emoji: '🧤',
      title: 'Mid-season handschoenen',
      reason: `Tussen ${minTemp.toFixed(0)} en ${maxTemp.toFixed(0)} °C optimaal gevoel aan de koppeling`,
      owned: Boolean(gear.gloves_mid || gear.gloves_winter),
      missingHint: 'Niet in kledingkast aangevinkt',
    });
  } else if (maxTemp > 24) {
    items.push({
      emoji: '🧤',
      title: 'Zomerhandschoenen',
      reason: `Warm (${maxTemp.toFixed(0)} °C) — maximale ventilatie`,
      owned: Boolean(gear.gloves_summer || gear.gloves_mid),
      missingHint: 'Voeg zomerhandschoenen toe aan je profiel',
    });
  } else {
    items.push({
      emoji: '🧤',
      title: 'Allround / Mid-season handschoenen',
      reason: 'Comfortabele temperatuurzone',
      owned: Boolean(gear.gloves_mid || gear.gloves_summer),
    });
  }

  // 2. Jas / Pak
  if (minTemp < 8) {
    items.push({
      emoji: '🧥',
      title: gear.jacket_goretex ? 'Gelamineerd pak + thermovoering' : 'Textieljas met thermovoering',
      reason: `Beschermt tegen rijwind bij ${minTemp.toFixed(1).replace('.', ',')} °C`,
      owned: Boolean(gear.jacket_textile || gear.jacket_goretex),
      missingHint: 'Overweeg een textielpak met thermovoering',
    });
    items.push({
      emoji: '🧣',
      title: 'Windkol / nekwarmer',
      reason: 'Houdt rijwind uit je kraag onder 8 °C',
      owned: Boolean(gear.extra_collar),
      missingHint: 'Niet aangevinkt in profiel',
    });
  } else if (maxTemp > 24) {
    items.push({
      emoji: '🌬️',
      title: gear.jacket_mesh ? 'Doorwaaijas (Mesh)' : 'Leren of geventileerd motorpak',
      reason: `Warmste rit bereikt ${maxTemp.toFixed(1).replace('.', ',')} °C`,
      owned: Boolean(gear.jacket_mesh || gear.jacket_leather),
      missingHint: 'Een doorwaaijas voorkomt oververhitting',
    });
  } else {
    items.push({
      emoji: '🧥',
      title: gear.jacket_goretex ? 'Gelamineerd Gore-Tex pak' : gear.jacket_leather ? 'Leren motorpak' : 'Textiel motorpak',
      reason: 'Ideaal voor dit temperatuurbereik',
      owned: Boolean(gear.jacket_textile || gear.jacket_goretex || gear.jacket_leather),
    });
  }

  // 3. Regen & Vizier
  if (maxRain >= THRESHOLDS.RAIN.LIGHT_MM) {
    items.push({
      emoji: gear.jacket_goretex ? '🛡️' : '☔',
      title: gear.jacket_goretex ? 'Waterdichte laag sluiten (Gore-Tex)' : 'Los regenpak meenemen',
      reason: `Max. ${maxRain.toFixed(1).replace('.', ',')} mm neerslag op de route`,
      owned: Boolean(gear.extra_rainsuit || gear.jacket_goretex),
      missingHint: 'Je hebt geen regenpak of waterdicht pak aangevinkt!',
    });
    items.push({
      emoji: '🪖',
      title: 'Pinlock anti-condens vizier',
      reason: 'Voorkomt beslagen vizier bij regen en vocht',
      owned: Boolean(gear.extra_pinlock),
      missingHint: 'Pinlock wordt sterk aangeraden bij regen',
    });
  } else if (hasGlare || maxTemp > 20) {
    items.push({
      emoji: '🕶️',
      title: 'Zonnevizier / donker vizier',
      reason: hasGlare ? 'Laagstaande zon recht in rijrichting gedetecteerd!' : 'Helder weer onderweg',
      owned: Boolean(gear.extra_sunvisor),
      missingHint: 'Laagstaande zon: zonnevizier aanbevolen',
    });
  } else {
    items.push({
      emoji: '🪖',
      title: minTemp < 10 ? 'Helder vizier + Pinlock' : 'Helder vizier',
      reason: 'Droog zicht verwacht',
      owned: true,
    });
  }

  return items;
}
