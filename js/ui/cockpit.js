/* ==========================================================================
   Grip - Ride Or Die — Cockpit, Hourly/Daily Forecast & Simple Mode View
   ========================================================================== */

(function (global) {
  'use strict';

  const { GRIP_LEVELS, ROUTE_CONFIG, THRESHOLDS, UI_CONFIG, WEATHER_DEFAULTS } = global.GRIP.Config;
  const { CORRIDOR_SCENARIO_LABELS, getWmoInfo, kmhToBeaufort, scoreSlot } = global.GRIP.ScoreEngine;
  const {
    badgeClass,
    buildMonotoneSvgPath,
    displayName,
    escapeHtml,
    fmtDate,
    fmtEur,
    fmtNum,
    getExpressive,
    getI18n,
    renderGlobalChrome,
    tr,
    triggerBarFill,
    verdictLabel,
  } = global.GRIP.UICore;

  let heroScoreRaf = null;

  function animateHeroScore(targetScore, animate = true) {
    const ring = document.getElementById('hero-score-ring');
    const valEl = document.getElementById('hero-score-value');
    if (!ring || !valEl) return;

    const circumference = UI_CONFIG.scoreRingCircumference;
    const targetOffset = circumference * (1 - targetScore / 100);

    if (heroScoreRaf) {
      cancelAnimationFrame(heroScoreRaf);
      heroScoreRaf = null;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reducedMotion) {
      ring.style.strokeDashoffset = String(targetOffset);
      valEl.textContent = String(targetScore);
      return;
    }

    const expressive = getExpressive();
    if (expressive?.animateHeroRingSpring) {
      expressive.animateHeroRingSpring(ring, circumference, targetOffset);
    } else {
      ring.style.strokeDashoffset = String(targetOffset);
    }

    const startTime = performance.now();
    const duration = UI_CONFIG.scoreAnimDurationMs;

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      valEl.textContent = String(Math.round(targetScore * eased));
      if (progress < 1) {
        heroScoreRaf = requestAnimationFrame(step);
      } else {
        valEl.textContent = String(targetScore);
        heroScoreRaf = null;
      }
    };
    heroScoreRaf = requestAnimationFrame(step);
  }

  function renderMiniFuelSparkline(series, currentModePrice) {
    const spCfg = UI_CONFIG.miniSparkline;
    const slice = Array.isArray(series) ? series.slice(-spCfg.days) : [];
    if (slice.length < 2) return '';

    const vals = slice.map((pt) => Number(pt.euro95 ?? 0));
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = Math.max(0.02, maxVal - minVal);

    const W = spCfg.width;
    const H = spCfg.height;
    const padX = spCfg.padX;
    const padY = spCfg.padY;
    const pts = vals.map((v, i) => ({
      x: padX + (i / (vals.length - 1)) * (W - padX * 2),
      y: padY + ((maxVal - v) / span) * (H - padY * 2),
    }));

    const lineD = buildMonotoneSvgPath(pts);
    const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${H} L${pts[0].x.toFixed(1)},${H} Z`;
    const delta = vals[vals.length - 1] - vals[0];
    const deltaCls = delta < -0.004 ? 'down' : delta > 0.004 ? 'up' : 'flat';
    const arrow = delta < -0.004 ? '↓' : delta > 0.004 ? '↑' : '→';
    const deltaTxt =
      Math.abs(delta) < 0.005
        ? tr('cockpit.sparklineStable', {}, '14d: stabiel')
        : `14d: ${arrow} ${delta > 0 ? '+' : '-'}${fmtEur(Math.abs(delta), 2)}`;

    const sparkLabel = tr('cockpit.sparklineLabel', { price: fmtEur(currentModePrice, 3) }, `Prijstrend Euro 95 (${fmtEur(currentModePrice, 3)}/L)`);
    const sparkTitle = tr('cockpit.sparklineTitle', {}, 'Open Garage en brandstofprijstrend');

    return `
      <button class="cockpit-sparkline-row" type="button" data-cockpit-goto-garage="true" title="${escapeHtml(sparkTitle)}">
        <div class="cockpit-sparkline-meta">
          <span style="font-size:0.75rem; color:var(--md-sys-color-on-surface-variant); font-weight:600;">${escapeHtml(sparkLabel)}</span>
          <span class="fuel-delta-badge ${deltaCls} mono">${deltaTxt}</span>
        </div>
        <svg class="mini-sparkline-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="cockpit-spark-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--fuel-color-e95)" stop-opacity="0.28" />
              <stop offset="100%" stop-color="var(--fuel-color-e95)" stop-opacity="0.02" />
            </linearGradient>
          </defs>
          <path d="${areaD}" fill="url(#cockpit-spark-grad)" />
          <path d="${lineD}" fill="none" stroke="var(--fuel-color-e95)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
        </svg>
      </button>
    `;
  }

  function renderHourlyStrip(forecast, profile, animate = true) {
    const container = document.getElementById('hourly-strip');
    const h = forecast?.hourly;
    if (!h?.time?.length) {
      container.innerHTML = `<p class="card-subtitle">${escapeHtml(tr('cockpit.noHourlyData', {}, 'Geen uurdata beschikbaar.'))}</p>`;
      return;
    }

    const now = new Date();
    const nowHourMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()).getTime();
    const morningH = Number((profile.route.morningTime || ROUTE_CONFIG.defaultMorningTime).split(':')[0]);
    const eveningH = Number((profile.route.eveningTime || ROUTE_CONFIG.defaultEveningTime).split(':')[0]);

    const startIdx = Math.max(
      0,
      h.time.findIndex((t) => new Date(t).getTime() >= nowHourMs - UI_CONFIG.hourlyLookbackHours * 3600 * 1000)
    );
    const slice = [];
    for (let i = startIdx; i < Math.min(h.time.length, startIdx + UI_CONFIG.hourlyStripHours); i++) {
      const dt = new Date(h.time[i]);
      const isNow = Math.abs(dt.getTime() - nowHourMs) < 30 * 60 * 1000;
      const hr = dt.getHours();
      const isCommute = hr === morningH || hr === eveningH;
      const wmoCode = Number(h.weather_code?.[i] ?? 1);
      const wmo = getWmoInfo(wmoCode);
      const rain = Number(h.precipitation?.[i] ?? 0);
      const rainProb = Number(h.precipitation_probability?.[i] ?? 0);
      const timeStr = `${String(hr).padStart(2, '0')}.00`;

      let topBadge = '';
      if (isNow) {
        topBadge = `<span class="hour-badge-top nu">${escapeHtml(tr('cockpit.hourlyNow', {}, 'NU'))}</span>`;
      } else if (isCommute) {
        const badgeLabel = hr === morningH ? tr('cockpit.hourlyMorning', {}, 'HEEN') : tr('cockpit.hourlyEvening', {}, 'TERUG');
        topBadge = `<span class="hour-badge-top commute">${escapeHtml(badgeLabel)}</span>`;
      }

      let precipHtml = '';
      if (rain >= 0.05) {
        precipHtml = `<span class="hour-precip mono">💧 ${fmtNum(rain, 1)}m</span>`;
      } else if (rainProb > 0 || wmoCode >= 2) {
        precipHtml = '<span class="hour-precip muted mono">⛅ 0m</span>';
      } else {
        precipHtml = '<span class="hour-precip muted mono">☀️ 0%</span>';
      }

      slice.push(`
        <div class="hour-pill ${isNow ? 'now' : ''} ${isCommute ? 'commute-mark' : ''}">
          ${topBadge}
          <span class="hour-time mono">${timeStr}</span>
          <span class="hour-icon" title="${escapeHtml(wmo.label)}">${wmo.emoji}</span>
          <strong class="hour-temp mono">${Math.round(h.temperature_2m?.[i] ?? 0)}°</strong>
          ${precipHtml}
        </div>
      `);
    }
    container.innerHTML = slice.join('');
    if (animate) {
      getExpressive()?.animateContainerChildren(container, '.hour-pill');
    }
  }

  function renderDailyForecast(forecast, profile, animate = true, hidePoints = true) {
    const container = document.getElementById('daily-forecast-list');
    const d = forecast?.daily;
    if (!d?.time?.length) {
      container.innerHTML = `<p class="card-subtitle">${escapeHtml(tr('cockpit.noDailyData', {}, 'Geen 7-daagse data beschikbaar.'))}</p>`;
      return;
    }

    const dailyCfg = UI_CONFIG.dailyEstimateFactors;
    const mins = d.temperature_2m_min.map((v) => Number(v ?? dailyCfg.defaultMinTempC));
    const maxs = d.temperature_2m_max.map((v) => Number(v ?? dailyCfg.defaultMaxTempC));
    const weekMin = Math.min(...mins);
    const weekMax = Math.max(...maxs);
    const weekSpan = Math.max(dailyCfg.minTempSpanC, weekMax - weekMin);

    container.innerHTML = d.time
      .map((dateStr, i) => {
        const dt = new Date(dateStr + 'T12:00:00');
        const dayName =
          i === 0
            ? tr('cockpit.todayShort', {}, 'Vandaag')
            : i === 1
              ? tr('cockpit.tomorrowShort', {}, 'Morgen')
              : fmtDate(dt, 'dayShort');
        const wmo = getWmoInfo(d.weather_code?.[i] ?? 1);
        const tMin = mins[i];
        const tMax = maxs[i];
        const rain = Number(d.precipitation_sum?.[i] ?? 0);
        const gusts = Number(d.wind_gusts_10m_max?.[i] ?? WEATHER_DEFAULTS.gustsKmh);

        const leftPct = ((tMin - weekMin) / weekSpan) * 100;
        const widthPct = Math.max(12, ((tMax - tMin) / weekSpan) * 100);

        const estEval = scoreSlot(
          {
            temp: (tMin + tMax) / 2,
            apparentTemp: tMin,
            rainMm: rain / dailyCfg.rainDivisor,
            rainProb: Number(d.precipitation_probability_max?.[i] ?? dailyCfg.defaultRainProb),
            gustsKmh: gusts,
            windSpeedKmh: gusts * dailyCfg.windSpeedFromGustRatio,
            wmoCode: d.weather_code?.[i] ?? 1,
            dateObj: dt,
          },
          profile
        );

        return `
          <div class="daily-row ${i === 0 ? 'today' : ''}" style="--row-idx:${i};">
            <strong>${escapeHtml(dayName)}</strong>
            <span class="daily-weather-icon" title="${escapeHtml(wmo.label)}">${wmo.emoji}</span>
            <div class="temp-range-cell">
              <span class="mono" style="text-align:right; color:var(--md-sys-color-on-surface-variant);">${Math.round(tMin)}°</span>
              <div class="temp-range-track">
                <div class="temp-range-fill ${animate ? 'bar-animate' : ''}" style="left:${leftPct.toFixed(1)}%; width:${Math.min(100 - leftPct, widthPct).toFixed(1)}%;"></div>
              </div>
              <span class="mono" style="font-weight:700;">${Math.round(tMax)}°</span>
            </div>
            <span class="daily-rain status-badge ${rain >= 0.1 ? 'status-blue' : 'status-neutral'} mono">
              ${rain >= 0.1 ? `💧 ${fmtNum(rain, 1)} mm` : '☀️ 0%'}
            </span>
            ${hidePoints ? '' : `<span class="status-badge ${badgeClass(estEval.verdict)} mono">${escapeHtml(tr('cockpit.scorePts', { score: estEval.score }, `${estEval.score} pt`))}</span>`}
          </div>
        `;
      })
      .join('');
  }

  function renderCockpit(ctx) {
    const { dayScore, originForecast, fuelData, fuelComparison, effectivePrices, profile, targetDate, dayMode, animate = true } = ctx;
    const { score, verdictMeta, morningTrip, eveningTrip, weakestTrip, gearAdvice } = dayScore;

    renderGlobalChrome(ctx);
    const dateLabel = fmtDate(targetDate, 'dayLong');

    animateHeroScore(score, animate);
    const dayWord = dayMode === 'next_workday' ? tr('cockpit.dayNextWorkday', {}, 'VOLGENDE WERKDAG') : tr('cockpit.dayToday', {}, 'VANDAAG');
    document.getElementById('hero-day-label').textContent = `${dayWord} · ${dateLabel.toUpperCase()}`;
    document.getElementById('hero-verdict-headline').textContent = verdictMeta.headline;

    const wp = weakestTrip?.weakestCheckpoint;
    const weakestDirLabel =
      weakestTrip.direction === 'morning' ? tr('cockpit.dirMorning', {}, 'Heenrit') : tr('cockpit.dirEvening', {}, 'Terugrit');
    const summaryText =
      wp && score < 80
        ? tr(
            'cockpit.weakestSummary',
            { dir: weakestDirLabel, time: wp.clockTime, area: wp.areaLabel },
            `Aandachtspunt: ${weakestDirLabel} rond ${wp.clockTime} (${wp.areaLabel}).`
          )
        : verdictMeta.subline;
    document.getElementById('hero-verdict-summary').textContent = summaryText;

    const hidePoints = Boolean(ctx.state?.settings?.hideIntermediateScores);
    const formatScorePill = (trip) =>
      hidePoints ? verdictLabel(trip.verdict) : tr('cockpit.scorePts', { score: trip.score }, `${trip.score} pt`);

    document.getElementById('hero-trip-pills').innerHTML = `
      <span class="trip-pill">
        <span>🌅 ${escapeHtml(tr('cockpit.tripMorning', {}, 'Heen'))} ${escapeHtml(morningTrip.departureClock)}</span>
        <span class="status-badge ${badgeClass(morningTrip.verdict)} mono">${escapeHtml(formatScorePill(morningTrip))}</span>
      </span>
      <span class="trip-pill">
        <span>🌆 ${escapeHtml(tr('cockpit.tripEvening', {}, 'Terug'))} ${escapeHtml(eveningTrip.departureClock)}</span>
        <span class="status-badge ${badgeClass(eveningTrip.verdict)} mono">${escapeHtml(formatScorePill(eveningTrip))}</span>
      </span>
      <span class="trip-pill">
        <span>🏍️ ${escapeHtml(displayName(profile.garage.motorcycle.name))}</span>
        <span class="mono">${escapeHtml(tr('cockpit.perDay', { eur: fmtEur(fuelComparison.moto.roundTripCost) }, `${fmtEur(fuelComparison.moto.roundTripCost)}/dag`))}</span>
      </span>
    `;

    const kmhUnit = tr('cockpit.unitKmh', {}, 'km/u');
    const kmUnit = tr('cockpit.unitKm', {}, 'km');
    const maxGusts = Math.max(morningTrip.summary.maxGustsKmh, eveningTrip.summary.maxGustsKmh);
    const maxCross = Math.max(morningTrip.summary.maxCrosswindKmh, eveningTrip.summary.maxCrosswindKmh);
    const bft = kmhToBeaufort(maxGusts);
    const windLevel = maxGusts > THRESHOLDS.WIND.DANGEROUS_GUSTS ? 'red' : maxGusts > profile.preferences.maxGusts ? 'yellow' : 'green';
    document.getElementById('val-wind').textContent = `${Math.round(maxGusts)} ${kmhUnit}`;
    document.getElementById('badge-wind').className = `status-badge ${badgeClass(windLevel)}`;
    document.getElementById('badge-wind').textContent = `Bft ${bft}`;
    const barWind = document.getElementById('bar-wind');
    if (barWind) {
      barWind.style.width = `${Math.min(100, Math.max(8, Math.round((maxGusts / UI_CONFIG.windGaugeMaxKmh) * 100)))}%`;
      barWind.style.background =
        windLevel === 'red'
          ? 'var(--m3-status-red-main)'
          : windLevel === 'yellow'
            ? 'var(--m3-status-yellow-main)'
            : 'linear-gradient(90deg, var(--m3-status-green-main), var(--md-sys-color-tertiary))';
      triggerBarFill(barWind, animate);
    }
    document.getElementById('detail-wind').textContent = tr(
      'cockpit.windDetail',
      { kmh: Math.round(maxCross) },
      `Max. zijwind ~${Math.round(maxCross)} km/u`
    );

    const minGrip = Math.min(morningTrip.summary.minGripPercent, eveningTrip.summary.minGripPercent);
    const gripLevel = minGrip <= GRIP_LEVELS.freezing.percent ? 'red' : minGrip < 80 ? 'yellow' : 'green';
    const gripLabel = morningTrip.summary.minGripPercent <= eveningTrip.summary.minGripPercent
      ? morningTrip.summary.gripLabel
      : eveningTrip.summary.gripLabel;
    document.getElementById('val-grip').textContent = `${minGrip}%`;
    document.getElementById('badge-grip').className = `status-badge ${badgeClass(gripLevel)}`;
    document.getElementById('badge-grip').textContent =
      minGrip >= 85
        ? tr('cockpit.gripGood', {}, 'Goed')
        : minGrip >= 55
          ? tr('cockpit.gripCaution', {}, 'Let op')
          : tr('cockpit.gripSlip', {}, 'Glad');
    const barGrip = document.getElementById('bar-grip');
    barGrip.style.width = `${minGrip}%`;
    barGrip.style.background =
      gripLevel === 'red'
        ? 'var(--m3-status-red-main)'
        : gripLevel === 'yellow'
          ? 'var(--m3-status-yellow-main)'
          : 'var(--m3-status-green-main)';
    triggerBarFill(barGrip, animate);
    document.getElementById('detail-grip').textContent = gripLabel;

    const maxRain = Math.max(morningTrip.summary.maxRainMm, eveningTrip.summary.maxRainMm);
    const maxRainProb = Math.max(morningTrip.summary.maxRainProb, eveningTrip.summary.maxRainProb);
    const rainLevel = maxRain > THRESHOLDS.RAIN.CLOUDBURST_MM ? 'red' : maxRain >= THRESHOLDS.RAIN.LIGHT_MM ? 'yellow' : 'green';
    document.getElementById('val-rain').textContent = `${fmtNum(maxRain, 1)} mm`;
    document.getElementById('badge-rain').className = `status-badge ${rainLevel === 'green' ? 'status-blue' : badgeClass(rainLevel)}`;
    document.getElementById('badge-rain').textContent = tr(
      'cockpit.rainProbBadge',
      { pct: Math.round(maxRainProb) },
      `${Math.round(maxRainProb)}% kans`
    );
    const barRain = document.getElementById('bar-rain');
    if (barRain) {
      barRain.style.width = `${Math.min(100, Math.max(8, Math.round(maxRainProb)))}%`;
      barRain.style.background =
        rainLevel === 'red'
          ? 'var(--m3-status-red-main)'
          : rainLevel === 'yellow'
            ? 'var(--m3-status-yellow-main)'
            : 'linear-gradient(90deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary))';
      triggerBarFill(barRain, animate);
    }
    const i18nInst = getI18n();
    const scenText = i18nInst
      ? i18nInst.tCorridorScenario(weakestTrip.corridorScenario)
      : (CORRIDOR_SCENARIO_LABELS[weakestTrip.corridorScenario] || CORRIDOR_SCENARIO_LABELS.FULLY_DRY).label;
    document.getElementById('detail-rain').textContent = scenText;

    const minT = Math.min(morningTrip.summary.minTemp, eveningTrip.summary.minTemp);
    const maxT = Math.max(morningTrip.summary.maxTemp, eveningTrip.summary.maxTemp);
    const minApp = Math.min(morningTrip.summary.minApparentTemp, eveningTrip.summary.minApparentTemp);
    const hasGlare = morningTrip.summary.hasSolarGlare || eveningTrip.summary.hasSolarGlare;
    const tempLevel = minT <= THRESHOLDS.TEMP.FREEZING ? 'red' : minT < profile.preferences.minTemp ? 'yellow' : 'green';
    document.getElementById('val-temp').textContent = `${fmtNum(minT, 1)} – ${fmtNum(maxT, 1)} °C`;
    document.getElementById('badge-temp').className = `status-badge ${badgeClass(tempLevel)}`;
    document.getElementById('badge-temp').textContent = hasGlare
      ? tr('cockpit.tempSolarBadge', {}, '☀️ Laagstaande zon')
      : tr('cockpit.tempApparentBadge', { temp: fmtNum(minApp, 0) }, `Gevoel ${fmtNum(minApp, 0)}°`);
    const barTemp = document.getElementById('bar-temp');
    if (barTemp) {
      barTemp.style.width = `${Math.min(100, Math.max(12, Math.round(((minT - UI_CONFIG.tempGaugeMinC) / UI_CONFIG.tempGaugeSpanC) * 100)))}%`;
      barTemp.style.background =
        tempLevel === 'red'
          ? 'var(--m3-status-red-main)'
          : tempLevel === 'yellow'
            ? 'var(--m3-status-yellow-main)'
            : 'linear-gradient(90deg, var(--md-sys-color-secondary), var(--md-sys-color-tertiary))';
      triggerBarFill(barTemp, animate);
    }
    document.getElementById('detail-temp').textContent = hasGlare
      ? tr('cockpit.tempSolarDetail', {}, '☀️ Laagstaande zon op route')
      : tr('cockpit.tempApparentDetail', { temp: fmtNum(minApp, 1) }, `Gevoelstemp tot ${fmtNum(minApp, 1)} °C`);

    const req = gearAdvice?.requirementSummary;
    const gearItems = Array.isArray(gearAdvice?.items) ? gearAdvice.items : Array.isArray(gearAdvice) ? gearAdvice : [];
    const mainGear = gearItems.filter((g) => !g.isAccessory);
    const extraGear = gearItems.filter((g) => g.isAccessory);

    const bannerEl = document.getElementById('cockpit-gear-banner');
    if (bannerEl) {
      if (req) {
        const closetBadgeLabel =
          req.closetStatus === 'green'
            ? tr('cockpit.closetCovered', {}, 'Gedekt')
            : req.closetStatus === 'yellow'
              ? tr('cockpit.closetCaution', {}, 'Let op')
              : tr('cockpit.closetMissing', {}, 'Ontbreekt');
        bannerEl.innerHTML = `
          <div class="gear-requirement-banner ${escapeHtml(req.closetStatus)}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:0.88rem;">${escapeHtml(req.weatherHeadline)}</strong>
              <span class="status-badge ${badgeClass(req.closetStatus)}">${escapeHtml(closetBadgeLabel)}</span>
            </div>
            <div style="font-size:0.8rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(req.closetVerdict)}</div>
            ${
              gearAdvice.splitNotice
                ? `<div class="gear-split-notice">↔️ ${escapeHtml(gearAdvice.splitNotice)}</div>`
                : ''
            }
          </div>
        `;
      } else {
        bannerEl.replaceChildren();
      }
    }

    const rowBadgeMap = {
      owned: `<span class="status-badge status-green">${escapeHtml(tr('cockpit.gearBadgeOwned', {}, '✓ Gedekt'))}</span>`,
      layered: `<span class="status-badge status-blue">${escapeHtml(tr('cockpit.gearBadgeLayered', {}, 'Met laag'))}</span>`,
      warn: `<span class="status-badge status-yellow">${escapeHtml(tr('cockpit.gearBadgeWarn', {}, 'Compromis'))}</span>`,
      missing: `<span class="status-badge status-red">${escapeHtml(tr('cockpit.gearBadgeMissing', {}, 'Ontbreekt'))}</span>`,
    };

    document.getElementById('cockpit-gear-list').innerHTML = mainGear
      .map(
        (g) => `
        <div class="gear-row ${g.status || 'owned'}" title="${escapeHtml(g.missingHint || g.reason)}">
          <span class="gear-row-icon">${g.emoji}</span>
          <div class="gear-row-main">
            <div class="gear-row-title">${escapeHtml(g.title)}</div>
            <div class="gear-row-note">${escapeHtml(g.shortNote || g.reason)}</div>
          </div>
          ${rowBadgeMap[g.status] || ''}
        </div>`
      )
      .join('');

    const extrasEl = document.getElementById('cockpit-gear-extras');
    if (extrasEl) {
      if (extraGear.length > 0) {
        extrasEl.innerHTML = `
          <span class="gear-extras-label">${escapeHtml(tr('cockpit.extrasLabel', {}, "Extra's onderweg:"))}</span>
          <div class="gear-extras-chips">
            ${extraGear
              .map((g) => {
                const label = g.shortLabel || g.title;
                const suffix = g.status === 'owned' ? ' ✓' : ` · ${tr('cockpit.extraRecommended', {}, 'aanbevolen')}`;
                return `<span class="gear-extra-chip ${g.status || 'owned'}" title="${escapeHtml(g.missingHint || g.reason)}">${g.emoji} ${escapeHtml(label)}${escapeHtml(suffix)}</span>`;
              })
              .join('')}
          </div>
        `;
      } else {
        extrasEl.replaceChildren();
      }
    }

    const cur = originForecast?.current || {};
    const curWmo = getWmoInfo(cur.weather_code ?? 1);
    const curHourVis = originForecast?.hourly?.visibility?.[0];
    const curTempVal = cur.temperature_2m ?? minT;
    const curAppVal = cur.apparent_temperature ?? minApp;
    document.getElementById('live-city-subtitle').textContent = tr(
      'cockpit.liveSubtitle',
      { city: profile.route.origin.name, mode: effectivePrices.modeLabel },
      `${profile.route.origin.name} nu · ${effectivePrices.modeLabel}`
    );

    const dryShort = tr('wardrobeEngine.expDryShort', {}, 'Droog');
    const renderLegMini = (dirLabel, emoji, trip) => `
      <div class="commute-leg-card">
        <div class="commute-leg-top">
          <span>${emoji} ${escapeHtml(dirLabel)} <span class="mono">${escapeHtml(trip.departureClock)}</span></span>
          <span class="status-badge ${badgeClass(trip.verdict)} mono">${escapeHtml(formatScorePill(trip))}</span>
        </div>
        <div class="commute-leg-detail">
          <strong class="mono">${fmtNum(trip.summary.minTemp, 0)}–${fmtNum(trip.summary.maxTemp, 0)} °C</strong>
          <span>· ${escapeHtml(trip.rainExposure?.shortLabel || dryShort)}${trip.summary.maxRainMm >= 0.1 ? ` (${fmtNum(trip.summary.maxRainMm, 1)} mm)` : ''}</span>
        </div>
      </div>
    `;

    const mAlt = (morningTrip.alternatives || []).find((a) => a.bestAlternative && a.shiftMin !== 0);
    const eAlt = (eveningTrip.alternatives || []).find((a) => a.bestAlternative && a.shiftMin !== 0);
    let bestAltEntry = null;
    if (weakestTrip?.direction === 'evening') {
      if (eAlt) bestAltEntry = { dir: 'evening', alt: eAlt };
      else if (mAlt) bestAltEntry = { dir: 'morning', alt: mAlt };
    } else {
      if (mAlt) bestAltEntry = { dir: 'morning', alt: mAlt };
      else if (eAlt) bestAltEntry = { dir: 'evening', alt: eAlt };
    }

    const motoCheaper = fuelComparison.dailyDiff >= 0;
    const savingsText = motoCheaper
      ? tr('cockpit.motoCheaper', { eur: fmtEur(fuelComparison.dailyDiff, 2) }, `Motor ${fmtEur(fuelComparison.dailyDiff, 2)}/dag goedkoper`)
      : tr('cockpit.carCheaper', { eur: fmtEur(Math.abs(fuelComparison.dailyDiff), 2) }, `Auto ${fmtEur(Math.abs(fuelComparison.dailyDiff), 2)}/dag goedkoper`);

    const altTipHtml = bestAltEntry
      ? `<button class="cockpit-alt-tip" type="button" data-cockpit-apply-alt="${bestAltEntry.dir}:${Number(bestAltEntry.alt.shiftMin)}">
           <span>💡 ${escapeHtml(
             tr(
               'cockpit.altTip',
               {
                 dir: bestAltEntry.dir === 'morning' ? tr('cockpit.altDirMorning', {}, 'heen') : tr('cockpit.altDirEvening', {}, 'terug'),
                 time: bestAltEntry.alt.clockTime,
                 label: bestAltEntry.alt.label,
               },
               `Tip: vertrek ${bestAltEntry.dir === 'morning' ? 'heen' : 'terug'} om ${bestAltEntry.alt.clockTime} (${bestAltEntry.alt.label}) voor een betere rit`
             )
           )}</span>
           <span style="font-weight:800;">${escapeHtml(tr('cockpit.applyAlt', {}, 'Pas aan →'))}</span>
         </button>`
      : '';

    document.getElementById('cockpit-live-fuel-wrap').innerHTML = `
      <div class="live-weather-hero">
        <div class="live-weather-primary">
          <span class="live-weather-emoji" aria-hidden="true">${curWmo.emoji}</span>
          <div>
            <div class="m3-display-kpi mono">${fmtNum(curTempVal, 1)} °C</div>
            <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">
              ${escapeHtml(curWmo.label)} · ${escapeHtml(tr('cockpit.feelsLikeInline', {}, 'Gevoel'))} <strong class="mono">${fmtNum(curAppVal, 0)} °C</strong>
            </div>
          </div>
        </div>
        <div class="live-specs-strip">
          <div class="live-spec-item">
            <span class="live-spec-label">${escapeHtml(tr('cockpit.windGustLabel', {}, 'Wind / stoot'))}</span>
            <strong class="mono">${Math.round(cur.wind_speed_10m ?? WEATHER_DEFAULTS.fallbackCurrentWindKmh)} / ${Math.round(cur.wind_gusts_10m ?? WEATHER_DEFAULTS.fallbackCurrentGustsKmh)} ${escapeHtml(kmhUnit)}</strong>
          </div>
          <div class="live-spec-item">
            <span class="live-spec-label">${escapeHtml(tr('cockpit.visPressureLabel', {}, 'Zicht / druk'))}</span>
            <strong class="mono">${curHourVis ? Math.round(curHourVis / 1000) : '>10'} ${escapeHtml(kmUnit)} · ${Math.round(cur.surface_pressure ?? WEATHER_DEFAULTS.fallbackPressureHpa)} hPa</strong>
          </div>
        </div>
      </div>

      <div class="commute-compare-panel">
        <div class="commute-leg-grid">
          ${renderLegMini(tr('cockpit.tripMorning', {}, 'Heen'), '🌅', morningTrip)}
          ${renderLegMini(tr('cockpit.tripEvening', {}, 'Terug'), '🌆', eveningTrip)}
        </div>
        ${altTipHtml}
      </div>

      <div class="cockpit-fuel-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <span style="font-weight:700; font-size:0.86rem;">⛽ ${escapeHtml(effectivePrices.modeLabel)}</span>
          <span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'} mono">${escapeHtml(savingsText)}</span>
        </div>
        <div class="cockpit-fuel-grid">
          <div class="cockpit-vehicle-box">
            <div class="cockpit-vehicle-name">🏍️ ${escapeHtml(displayName(fuelComparison.moto.name))}</div>
            <strong class="mono">${escapeHtml(tr('cockpit.fullTankLabel', { price: fmtEur(fuelComparison.moto.fullTankCost) }, `Volle tank ${fmtEur(fuelComparison.moto.fullTankCost)}`))}</strong>
            <div class="cockpit-vehicle-sub">${escapeHtml(tr('cockpit.roundTripLabel', {}, 'Dagretour'))} <span class="mono">${fmtEur(fuelComparison.moto.roundTripCost)}</span> · ~${fuelComparison.moto.rangeKm} ${escapeHtml(kmUnit)}</div>
          </div>
          <div class="cockpit-vehicle-box">
            <div class="cockpit-vehicle-name">🚗 ${escapeHtml(displayName(fuelComparison.car.name))}</div>
            <strong class="mono">${escapeHtml(tr('cockpit.fullTankLabel', { price: fmtEur(fuelComparison.car.fullTankCost) }, `Volle tank ${fmtEur(fuelComparison.car.fullTankCost)}`))}</strong>
            <div class="cockpit-vehicle-sub">${escapeHtml(tr('cockpit.roundTripLabel', {}, 'Dagretour'))} <span class="mono">${fmtEur(fuelComparison.car.roundTripCost)}</span> · ~${fuelComparison.car.rangeKm} ${escapeHtml(kmUnit)}</div>
          </div>
        </div>
        ${renderMiniFuelSparkline(fuelData?.series, effectivePrices.euro95)}
      </div>
    `;

    renderHourlyStrip(originForecast, profile, animate);
    renderDailyForecast(originForecast, profile, animate, hidePoints);
    if (animate) {
      getExpressive()?.animateContainerChildren(document.getElementById('hero-trip-pills'), '.trip-pill');
      getExpressive()?.animateContainerChildren(document.getElementById('cockpit-gear-list'), '.gear-row');
    }
  }

  function renderSimpleMode(ctx) {
    const { dayScore, profile, fuelComparison, dayMode, state } = ctx;
    const hidePoints = Boolean(state?.settings?.hideIntermediateScores);
    const kmhUnit = tr('cockpit.unitKmh', {}, 'km/u');
    const dayWord =
      dayMode === 'next_workday'
        ? tr('topbar.nextWorkday', {}, 'Volgende werkdag')
        : tr('topbar.today', {}, 'Vandaag');
    document.getElementById('simple-route-label').textContent =
      `${profile.route.origin.name} → ${profile.route.destination.name} · ${dayWord}`;

    const wp = dayScore.weakestTrip?.weakestCheckpoint;
    const morningScore = hidePoints
      ? verdictLabel(dayScore.morningTrip.verdict)
      : tr('cockpit.scorePts', { score: dayScore.morningTrip.score }, `${dayScore.morningTrip.score} pt`);
    const eveningScore = hidePoints
      ? verdictLabel(dayScore.eveningTrip.verdict)
      : tr('cockpit.scorePts', { score: dayScore.eveningTrip.score }, `${dayScore.eveningTrip.score} pt`);

    document.getElementById('simple-hero-content').innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:24px; flex-wrap:wrap;">
        <div>
          <div style="font-size:0.9rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; opacity:0.8;">${escapeHtml(tr('simple.scoreLabel', {}, 'Grip Score'))}</div>
          <div class="simple-hero-score mono">${dayScore.score}<span style="font-size:0.32em; opacity:0.7;">/100</span></div>
        </div>
        <div style="flex:1; min-width:240px;">
          <h2 class="simple-hero-headline">${escapeHtml(dayScore.verdictMeta.headline)}</h2>
          <p style="font-size:1.05rem; margin-top:8px;">${escapeHtml(dayScore.verdictMeta.subline)}</p>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
        <div class="m3-card elevated">
          <strong>${escapeHtml(tr('simple.morningTitle', { time: dayScore.morningTrip.departureClock }, `Heenrit (${dayScore.morningTrip.departureClock})`))}</strong>
          <div class="mono" style="font-size:1.4rem; font-weight:800;">${escapeHtml(morningScore)} · ${fmtNum(dayScore.morningTrip.summary.maxRainMm, 1)} mm</div>
          <span class="card-subtitle">${escapeHtml(tr('simple.minGustStats', { temp: fmtNum(dayScore.morningTrip.summary.minTemp, 1), gusts: Math.round(dayScore.morningTrip.summary.maxGustsKmh) }, `Min ${fmtNum(dayScore.morningTrip.summary.minTemp, 1)} °C · Stoot ${Math.round(dayScore.morningTrip.summary.maxGustsKmh)} ${kmhUnit}`))}</span>
        </div>
        <div class="m3-card elevated">
          <strong>${escapeHtml(tr('simple.eveningTitle', { time: dayScore.eveningTrip.departureClock }, `Terugrit (${dayScore.eveningTrip.departureClock})`))}</strong>
          <div class="mono" style="font-size:1.4rem; font-weight:800;">${escapeHtml(eveningScore)} · ${fmtNum(dayScore.eveningTrip.summary.maxRainMm, 1)} mm</div>
          <span class="card-subtitle">${escapeHtml(tr('simple.minGustStats', { temp: fmtNum(dayScore.eveningTrip.summary.minTemp, 1), gusts: Math.round(dayScore.eveningTrip.summary.maxGustsKmh) }, `Min ${fmtNum(dayScore.eveningTrip.summary.minTemp, 1)} °C · Stoot ${Math.round(dayScore.eveningTrip.summary.maxGustsKmh)} ${kmhUnit}`))}</span>
        </div>
        <div class="m3-card elevated">
          <strong>${escapeHtml(tr('simple.weakestTitle', {}, 'Zwakste 15m punt'))}</strong>
          <div style="font-size:1.05rem; font-weight:800;">${wp ? `${escapeHtml(wp.clockTime)} (${escapeHtml(wp.areaLabel)})` : '--'}</div>
          <span class="card-subtitle">${escapeHtml(tr('simple.gripTripCost', { pct: dayScore.weakestTrip.summary.minGripPercent, cost: fmtEur(fuelComparison.moto.roundTripCost) }, `Grip ${dayScore.weakestTrip.summary.minGripPercent}% · Ritkosten ${fmtEur(fuelComparison.moto.roundTripCost)}/dag`))}</span>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        ${
          dayScore.gearAdvice?.requirementSummary
            ? `<div style="font-size:0.88rem; font-weight:700;">🧥 ${escapeHtml(dayScore.gearAdvice.requirementSummary.weatherHeadline)} · ${escapeHtml(dayScore.gearAdvice.requirementSummary.closetVerdict)}</div>`
            : ''
        }
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${(dayScore.gearAdvice?.items || [])
            .map((g) => `<span class="trip-pill">${g.emoji} ${escapeHtml(g.title)}</span>`)
            .join('')}
        </div>
      </div>
    `;
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderCockpit,
    renderSimpleMode,
  });
})(window);
