/* ==========================================================================
   Grip - Ride Or Die — Guide, Score Breakdown & Data Sources View
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    API_CONFIG,
    DEDUCTION_RULES,
    GRIP_LEVELS,
    ROUTE_CONFIG,
    THRESHOLDS,
    VALIDATION_BOUNDS,
    VERDICT_META,
    WARDROBE_CONFIG,
  } = global.GRIP.Config;
  const {
    badgeClass,
    displayName,
    escapeHtml,
    fmtDate,
    fmtNum,
    getExpressive,
    getI18n,
    tr,
  } = global.GRIP.UICore;

  function formatCacheBadge(status) {
    const map = {
      memory: { cls: 'status-green', label: tr('guide.cacheMemory', {}, '⚡ Geheugencache (L1)') },
      storage: { cls: 'status-blue', label: tr('guide.cacheStorage', {}, '💾 Lokale cache (L2 · 0 API calls)') },
      network: { cls: 'status-neutral', label: tr('guide.cacheNetwork', {}, '🌐 Live opgehaald') },
      local: { cls: 'status-neutral', label: tr('guide.cacheLocal', {}, '📍 Lokaal traject') },
      fallback: { cls: 'status-yellow', label: tr('guide.cacheFallback', {}, '🛡️ Offline fallback') },
    };
    const info = map[status] || map.network;
    return `<span class="status-badge ${info.cls}">${escapeHtml(info.label)}</span>`;
  }

  function formatGranularityLabel(rawGran) {
    if (rawGran === '15-min') return tr('guide.gran15', {}, '15-min (kwartier)');
    if (rawGran === '1-uur') return tr('guide.granHourly', {}, '1-uur (uurs)');
    if (rawGran === 'fallback') return tr('guide.granFallback', {}, 'Offline fallback');
    return String(rawGran || '--');
  }

  function renderGuideView(ctx, options = {}) {
    const { dayScore, profile, originForecast, fuelData, state } = ctx;
    const { morningTrip, eveningTrip } = dayScore;
    const category = options.category || 'all';
    const rawQuery = String(options.query || '').trim();
    const qLower = rawQuery.toLowerCase();
    const i18nInst = getI18n();
    const lang = i18nInst ? i18nInst.getLanguage() : 'nl';

    document.querySelectorAll('#guide-category-bar [data-guide-category]').forEach((btn) => {
      const isActive = btn.dataset.guideCategory === category;
      btn.classList.toggle('selected', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    const clearBtn = document.getElementById('btn-guide-search-clear');
    if (clearBtn) clearBtn.hidden = rawQuery.length === 0;

    const contentEl = document.getElementById('guide-content');
    const countEl = document.getElementById('guide-search-count');
    if (!contentEl) return;

    const renderTripBreakdownCard = (trip) => {
      const deductions = trip.deductions || [];
      const tolLabel = trip.toleranceInfo?.label || '';
      const expLabel = trip.rainExposure?.label || '';
      const bestAlt = (trip.alternatives || []).find((a) => a.bestAlternative && a.shiftMin !== 0);
      const searchKeywords = [
        trip.label,
        tolLabel,
        expLabel,
        ...deductions.map((d) => `${d.title} ${d.desc} ${d.contextLabel || ''}`),
      ]
        .join(' ')
        .toLowerCase();

      return {
        searchText: searchKeywords,
        html: `
          <div class="m3-card filled" style="padding:16px; gap:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <div>
                <strong>${escapeHtml(trip.label)} (${escapeHtml(trip.departureClock)} → ${escapeHtml(trip.arrivalClock)})</strong>
                <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(tolLabel)} · ${escapeHtml(expLabel)}</div>
              </div>
              <span class="status-badge ${badgeClass(trip.verdict)} mono">${trip.score} / 100</span>
            </div>
            ${
              deductions.length
                ? deductions
                    .map(
                      (d) => `
                    <div class="deduction-row">
                      <div>
                        <div style="font-weight:700; font-size:0.86rem;">${d.isInstantNoGo ? '🛑 ' : ''}${escapeHtml(d.title)}</div>
                        <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(d.desc)}</div>
                        ${d.contextLabel ? `<div style="font-size:0.74rem; opacity:0.75;">${escapeHtml(tr('guide.checkpointPrefix', { label: d.contextLabel }, `Checkpoint: ${d.contextLabel}`))}</div>` : ''}
                      </div>
                      <strong class="mono" style="color:var(--m3-status-red-main);">${escapeHtml(tr('guide.ptsSuffix', { pts: Number(d.points) }, `${Number(d.points)} pt`))}</strong>
                    </div>`
                    )
                    .join('')
                : `<div class="deduction-row"><span>${escapeHtml(tr('guide.noDeductions', {}, '✓ Geen aftrekposten op het zwakste 15-minuten punt.'))}</span><strong class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: 0 }, '0 pt'))}</strong></div>`
            }
            ${
              bestAlt
                ? `<div style="font-size:0.8rem; padding-top:4px; color:var(--md-sys-color-primary); font-weight:600;">${escapeHtml(tr('guide.altTip', { time: bestAlt.clockTime, label: bestAlt.label, score: bestAlt.score }, `💡 Uitwijktip: vertrek om ${bestAlt.clockTime} (${bestAlt.label}) voor ${bestAlt.score} / 100.`))}</div>`
                : ''
            }
          </div>
        `,
      };
    };

    const r = DEDUCTION_RULES;
    const t = THRESHOLDS;
    const wt = WARDROBE_CONFIG.defaultTempThresholds;
    const toff = WARDROBE_CONFIG.thermalOffsets;
    const re = r.WARDROBE.rainExposure;
    const weatherTtlMin = Math.round(API_CONFIG.cache.weatherTtlMs / 60000);
    const routeTtlDays = Math.round(API_CONFIG.cache.routeTtlMs / 86400000);
    const fuelTtlHours = Math.round(API_CONFIG.cache.fuelTtlMs / 3600000);
    const altOffsets = ROUTE_CONFIG.departureAlternativeOffsets;
    const altSpanLabel =
      lang === 'en'
        ? `${altOffsets[0]} to +${altOffsets[altOffsets.length - 1]} min`
        : `${altOffsets[0]} tot +${altOffsets[altOffsets.length - 1]} min`;

    const wp = dayScore.weakestTrip?.weakestCheckpoint;
    const modelUsed =
      originForecast?._modelKind === 'fallback'
        ? tr('weatherService.modelFallback', {}, API_CONFIG.weatherModelLabels.fallback)
        : originForecast?._modelKind === 'primary'
          ? tr('weatherService.modelPrimary', {}, API_CONFIG.weatherModelLabels.primary)
          : originForecast?._modelUsed || tr('weatherService.modelPrimary', {}, API_CONFIG.weatherModelLabels.primary);
    const weatherCacheStatus = originForecast?._cacheStatus || 'network';
    const routeCacheStatus = morningTrip?.routeCacheStatus || 'network';
    const fuelCacheStatus = fuelData?._cacheStatus || 'network';
    const fuelSourceLabel = fuelData?.isFallback
      ? tr('fuelService.sourceFallback', {}, 'Referentie NL dagkoers (offline/fallback)')
      : tr('fuelService.sourceCbs', {}, fuelData?.source || 'CBS StatLine (80416NED)');
    const fetchedTimeLabel = originForecast?._fetchedAt ? fmtDate(new Date(originForecast._fetchedAt), 'clock') : '--:--';
    const firstSlotGranularity = formatGranularityLabel(morningTrip?.checkpoints?.[0]?.weather?.sourceGranularity);
    const fuelDate = fuelData?.latest?.date || '--';
    const hidePoints = Boolean(state?.settings?.hideIntermediateScores);
    const verdictMetaLoc = i18nInst ? i18nInst.tVerdict(dayScore.verdict) : VERDICT_META[dayScore.verdict];
    const weakPart = wp
      ? tr('guide.secBreakdownWeakPart', { time: wp.clockTime, area: wp.areaLabel }, ` · Zwakste checkpoint: ${wp.clockTime} (${wp.areaLabel})`)
      : '';
    const gripLevelLoc = (key, fallbackLabel) => (i18nInst ? i18nInst.tGrip(key) : fallbackLabel);

    const sections = [
      {
        id: 'breakdown',
        title: tr('guide.secBreakdownTitle', {}, '📊 Huidige score-opbouw (live ritberekening)'),
        subtitle: tr(
          'guide.secBreakdownSub',
          { score: dayScore.score, headline: verdictMetaLoc?.headline || '--', weakPart },
          `Dagscore ${dayScore.score} / 100 (${VERDICT_META[dayScore.verdict]?.headline || '--'})${weakPart}`
        ),
        layoutClass: 'grid-2',
        blocks: [renderTripBreakdownCard(morningTrip), renderTripBreakdownCard(eveningTrip)],
      },
      {
        id: 'how_it_works',
        title: tr('guide.secHowTitle', {}, '🧭 Hoe Grip werkt'),
        subtitle: tr('guide.secHowSub', {}, 'De zes pijlers achter woon-werkadvies, routering, kledingkast en lokale privacy'),
        layoutClass: 'info-guide-grid',
        blocks: [
          {
            searchText: tr('guide.how1Kw', {}, 'cockpit verkeerslicht'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how1Title', {}, '🚦 1. Cockpit en verkeerslicht'))}</strong>
                <p>${escapeHtml(tr('guide.how1Body', {}, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how2Kw', {}, 'osrm 15 minuten'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how2Title', {}, '🗺️ 2. 15-minuten route checkpoints'))}</strong>
                <p>${escapeHtml(tr('guide.how2Body', { interval: ROUTE_CONFIG.intervalMinutes }, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how3Kw', {}, 'zwakste schakel'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how3Title', {}, '⛓️ 3. Zwakste schakel en uitwijkvensters'))}</strong>
                <p>${escapeHtml(tr('guide.how3Body', { span: altSpanLabel }, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how4Kw', {}, 'kledingkast gore-tex'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how4Title', {}, '🧥 4. Kledingkast (regulier vs. Gore-Tex)'))}</strong>
                <p>${escapeHtml(tr('guide.how4Body', {}, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how5Kw', {}, 'garage brandstof cbs'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how5Title', {}, '⛽ 5. Garage en pompkoers'))}</strong>
                <p>${escapeHtml(tr('guide.how5Body', {}, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how6Kw', {}, 'privacy cache'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how6Title', {}, '🔒 6. Privacy, snelheid en slimme cache'))}</strong>
                <p>${escapeHtml(tr('guide.how6Body', { weatherMin: weatherTtlMin, routeDays: routeTtlDays, fuelHours: fuelTtlHours }, ''))}</p>
              </div>
            `,
          },
        ],
      },
      {
        id: 'point_system',
        title: tr('guide.secPointTitle', {}, '⚖️ Puntensysteem, drempelwaarden en wegdekgrip'),
        subtitle: tr('guide.secPointSub', {}, 'Elke rit start op 100 punten per checkpoint. Alle actieve drempels en strafpunten staan hieronder.'),
        layoutClass: 'guide-sections-stack',
        blocks: [
          {
            searchText: tr('guide.verdictIntroKw', {}, 'verdict'),
            html: `
              <div class="m3-card filled" style="padding:16px; font-size:0.85rem; gap:10px;">
                <strong>${escapeHtml(tr('guide.verdictIntroTitle', {}, 'Verdictindeling (start: 100 punten per checkpoint)'))}</strong>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <span class="status-badge status-green">${escapeHtml(tr('guide.verdictGreenBadge', { min: t.VERDICT.RIDE_ON_MIN }, `Ride On: ${t.VERDICT.RIDE_ON_MIN}–100 pt`))}</span>
                  <span class="status-badge status-yellow">${escapeHtml(tr('guide.verdictYellowBadge', { min: t.VERDICT.CAUTION_MIN, max: t.VERDICT.RIDE_ON_MIN - 1, rain: fmtNum(t.RAIN.LIGHT_MM, 2) }, ''))}</span>
                  <span class="status-badge status-red">${escapeHtml(tr('guide.verdictRedBadge', { min: t.VERDICT.CAUTION_MIN, cap: r.CAPS.instantNoGo }, ''))}</span>
                </div>
              </div>
            `,
          },
          {
            searchText: tr('guide.nogoTableKw', {}, 'instant no-go'),
            html: `
              <div class="m3-card filled" style="padding:16px; gap:10px;">
                <strong>${escapeHtml(tr('guide.nogoTableTitle', { cap: r.CAPS.instantNoGo }, ''))}</strong>
                <div class="guide-table-wrap">
                  <table class="threshold-table">
                    <caption class="visually-hidden">${escapeHtml(tr('guide.nogoTableTitle', { cap: r.CAPS.instantNoGo }, ''))}</caption>
                    <thead>
                      <tr><th scope="col">${escapeHtml(tr('guide.colCondition', {}, 'Voorwaarde'))}</th><th scope="col">${escapeHtml(tr('guide.colThreshold', {}, 'Drempelwaarde'))}</th><th scope="col">${escapeHtml(tr('guide.colDeduction', {}, 'Aftrek'))}</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>${escapeHtml(tr('guide.nogoFreeze', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.nogoFreezeThr', { temp: fmtNum(t.TEMP.FREEZING, 1) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.INSTANT_NOGO.freezing }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.nogoThunder', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.nogoThunderThr', {}, 'WMO 95–99'))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.INSTANT_NOGO.thunder }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.nogoStorm', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.nogoStormThr', { gusts: t.WIND.DANGEROUS_GUSTS }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.INSTANT_NOGO.stormGusts }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.nogoCloudburst', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.nogoCloudburstThr', { rain: fmtNum(t.RAIN.CLOUDBURST_MM, 1) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsRange', { a: r.INSTANT_NOGO.cloudburst.all_weather, b: r.INSTANT_NOGO.cloudburst.avoid }, ''))}</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `,
          },
          {
            searchText: tr('guide.dedTableKw', {}, 'aftrekregels'),
            html: `
              <div class="m3-card filled" style="padding:16px; gap:10px;">
                <strong>${escapeHtml(tr('guide.dedTableTitle', {}, 'Weer-, wind- en temperatuuraftrek'))}</strong>
                <div class="guide-table-wrap">
                  <table class="threshold-table">
                    <caption class="visually-hidden">${escapeHtml(tr('guide.dedTableTitle', {}, 'Weer-, wind- en temperatuuraftrek'))}</caption>
                    <thead>
                      <tr><th scope="col">${escapeHtml(tr('guide.colFactor', {}, 'Factor'))}</th><th scope="col">${escapeHtml(tr('guide.colThreshold', {}, 'Drempelwaarde'))}</th><th scope="col">${escapeHtml(tr('guide.colDeduction', {}, 'Aftrek'))}</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>${escapeHtml(tr('guide.dedRain', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.RAIN.SEVERE_MM, 1)} / ${fmtNum(t.RAIN.MODERATE_MM, 1)} / ${fmtNum(t.RAIN.LIGHT_MM, 2)} mm</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: `${r.RAIN_TIERS.severe.flexible} / ${r.RAIN_TIERS.moderate.flexible} / ${r.RAIN_TIERS.light.flexible}` }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedWindUser', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedWindUserThr', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: `${r.WIND_TIERS.overUser} (${r.WIND_TIERS.overUserPlus10})` }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedWindFixed', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedWindFixedThr', { strong: t.WIND.STRONG_GUSTS, mod: t.WIND.MODERATE_GUSTS }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: `${r.WIND_TIERS.over50} / ${r.WIND_TIERS.over40}` }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedColdWet', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedColdWetThr', { temp: fmtNum(t.TEMP.COMPOUND_COLD_WET, 1), rain: fmtNum(t.RAIN.TRACE_MM, 2) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.COMPOUND.coldWet }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedMinTemp', { floor: fmtNum(t.TEMP.HEATED_GLOVES_FLOOR, 0) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedMinTempThr', {}, '< minTemp'))}</td><td class="mono">${escapeHtml(tr('guide.dedMinTempPts', { gloves: r.COMPOUND.coldHeatedGloves, grips: r.COMPOUND.coldHeatedGrips, none: r.COMPOUND.coldNoHeatedGloves }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedAutumn', { mod: t.WIND.MODERATE_GUSTS }, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedAutumnThr', {}, 'Seizoen'))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.COMPOUND.autumnLeaves }, ''))}</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `,
          },
          {
            searchText: tr('guide.gripTableKw', {}, 'wegdek grip'),
            html: `
              <div class="m3-card filled" style="padding:16px; gap:10px;">
                <strong>${escapeHtml(tr('guide.gripTableTitle', {}, 'Wegdekgrip-niveaus'))}</strong>
                <div class="guide-table-wrap">
                  <table class="threshold-table">
                    <caption class="visually-hidden">${escapeHtml(tr('guide.gripTableTitle', {}, 'Wegdekgrip-niveaus'))}</caption>
                    <thead>
                      <tr><th scope="col">${escapeHtml(tr('guide.colStatus', {}, 'Status'))}</th><th scope="col">${escapeHtml(tr('guide.colGrip', {}, 'Grip'))}</th><th scope="col">${escapeHtml(tr('guide.colWhenActive', {}, 'Wanneer actief'))}</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>${escapeHtml(gripLevelLoc('dry', GRIP_LEVELS.dry.label))}</td><td class="mono">${GRIP_LEVELS.dry.percent}%</td><td>${escapeHtml(tr('guide.gripDryWhen', {}, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('trace', GRIP_LEVELS.trace.label))}</td><td class="mono">${GRIP_LEVELS.trace.percent}%</td><td>${escapeHtml(tr('guide.gripTraceWhen', { rain: fmtNum(t.RAIN.TRACE_MM, 2) }, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('damp', GRIP_LEVELS.damp.label))}</td><td class="mono">${GRIP_LEVELS.damp.percent}%</td><td>${escapeHtml(tr('guide.gripDampWhen', { rain: fmtNum(t.RAIN.DAMP_MM, 1) }, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('autumnLeaves', GRIP_LEVELS.autumnLeaves.label))}</td><td class="mono">${GRIP_LEVELS.autumnLeaves.percent}%</td><td>${escapeHtml(tr('guide.gripAutumnWhen', {}, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('heavyRain', GRIP_LEVELS.heavyRain.label))}</td><td class="mono">${GRIP_LEVELS.heavyRain.percent}%</td><td>${escapeHtml(tr('guide.gripHeavyWhen', { rain: fmtNum(t.RAIN.SEVERE_MM, 1) }, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('coldWet', GRIP_LEVELS.coldWet.label))}</td><td class="mono">${GRIP_LEVELS.coldWet.percent}%</td><td>${escapeHtml(tr('guide.gripColdWetWhen', { temp: fmtNum(t.TEMP.COMPOUND_COLD_WET, 1) }, ''))}</td></tr>
                      <tr><td>${escapeHtml(gripLevelLoc('freezing', GRIP_LEVELS.freezing.label))}</td><td class="mono">${GRIP_LEVELS.freezing.percent}%</td><td>${escapeHtml(tr('guide.gripFreezingWhen', { temp: fmtNum(t.TEMP.FREEZING, 1) }, ''))}</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `,
          },
        ],
      },
      {
        id: 'wardrobe_guide',
        title: tr('guide.secWardrobeTitle', {}, '🧥 Kledingkast 3.0, regenniveaus en thermolagen'),
        subtitle: tr(
          'guide.secWardrobeSub',
          { w: wt.winterMaxC, m: wt.midMaxC },
          `Standaardgrenzen: Winter < ${wt.winterMaxC} °C · Mid-season ${wt.winterMaxC}–${wt.midMaxC} °C · Zomer > ${wt.midMaxC} °C (per profiel instelbaar)`
        ),
        layoutClass: 'info-guide-grid',
        blocks: [
          {
            searchText: tr('guide.wRainKw', {}, 'regenniveaus'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wRainCardTitle', {}, '🌦️ Vier regenniveaus (per 15 min)'))}</strong>
                <p>${tr('guide.wRainDry', { trace: fmtNum(t.RAIN.TRACE_MM, 2) }, '')}</p>
                <p>${tr('guide.wRainLight', { lightMax: fmtNum(re.lightMaxMm15, 2) }, '')}</p>
                <p>${tr('guide.wRainReal', { realMax: fmtNum(re.realMaxMm15, 1), wetCnt: re.realMaxWetCount }, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wSoakKw', {}, 'gore-tex doorslag'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wSoakCardTitle', {}, '💧 Doorslag en natte sokken'))}</strong>
                <p>${escapeHtml(tr('guide.wSoakBody1', { j: r.WARDROBE.soakRealRain.jacket, p: r.WARDROBE.soakRealRain.pants, b: r.WARDROBE.soakRealRain.boots, g: r.WARDROBE.soakRealRain.gloves }, ''))}</p>
                <p>${tr('guide.wSoakBody2', {}, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wThermalKw', {}, 'thermovoering'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wThermalCardTitle', {}, '🌡️ Warmtelagen en seizoensrek'))}</strong>
                <p>${tr('guide.wThermalBody', { th: toff.removableThermalGainC, bl: toff.baselayerGainC, ve: toff.heatedVestGainC, grC: toff.heatedGripsColdGainC, grS: toff.heatedGripsSummerGainC }, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wTolKw', {}, 'regentolerantie'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wTolCardTitle', {}, '🧭 Heen- vs. terugrit regentolerantie'))}</strong>
                <p>${tr('guide.wTolBody', {}, '')}</p>
              </div>
            `,
          },
        ],
      },
      {
        id: 'sources',
        title: tr('guide.secSourcesTitle', {}, '🛰️ Databronnen, cache-efficiëntie en systeemstatus'),
        subtitle: tr('guide.secSourcesSub', {}, 'Live overzicht van gebruikte modellen, caching (L1 geheugen + L2 browseropslag) en profielgegevens'),
        layoutClass: 'guide-sections-stack',
        blocks: [
          {
            searchText: tr('guide.sourcesKw', {}, 'databronnen cache'),
            html: `
              <div class="m3-card filled" style="padding:16px; font-size:0.85rem; gap:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <strong>${escapeHtml(tr('guide.sourcesCardTitle', {}, 'Actuele databronnen en cachestatus'))}</strong>
                  <button class="m3-btn m3-btn-tonal m3-btn-compact" type="button" data-guide-action="refresh">${escapeHtml(tr('guide.sourcesRefreshBtn', {}, 'Ververs alle bronnen'))}</button>
                </div>
                <div class="tech-meta-grid">
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcWeatherLabel', {}, 'Weermodel (Open-Meteo)'))}</span>
                    <span>${escapeHtml(modelUsed)}</span>
                    <div style="margin-top:4px;">${formatCacheBadge(weatherCacheStatus)}</div>
                    <span style="opacity:0.75;">${escapeHtml(tr('guide.srcWeatherMeta', { gran: firstSlotGranularity, time: fetchedTimeLabel, ttl: weatherTtlMin }, `Resolutie: ${firstSlotGranularity} · Opgehaald: ${fetchedTimeLabel} · TTL ${weatherTtlMin}m`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcRouteLabel', {}, 'Routeberekening (OSRM)'))}</span>
                    <span>${escapeHtml(morningTrip.routeSource)}</span>
                    <div style="margin-top:4px;">${formatCacheBadge(routeCacheStatus)}</div>
                    <span style="opacity:0.75;">${escapeHtml(tr('guide.srcRouteMeta', { km: fmtNum(morningTrip.distanceKm, 1), cnt: morningTrip.checkpoints.length, ttl: routeTtlDays }, `${fmtNum(morningTrip.distanceKm, 1)} km · ${morningTrip.checkpoints.length} checkpoints · TTL ${routeTtlDays}d`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcFuelLabel', {}, 'Brandstofdata (CBS 80416NED)'))}</span>
                    <span>${escapeHtml(fuelSourceLabel)}</span>
                    <div style="margin-top:4px;">${formatCacheBadge(fuelCacheStatus)}</div>
                    <span style="opacity:0.75;">${escapeHtml(tr('guide.srcFuelMeta', { date: fuelDate, ttl: fuelTtlHours }, `Peildatum: ${fuelDate} · TTL ${fuelTtlHours}u`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcProfileLabel', {}, 'Actief profiel en opslag'))}</span>
                    <span>${escapeHtml(displayName(profile.name))} (${escapeHtml(hidePoints ? tr('guide.srcProfileModeHidden', {}, 'schone weergave') : tr('guide.srcProfileModeFull', {}, 'volledige punten'))})</span>
                    <span style="opacity:0.75;">${escapeHtml(tr('guide.srcProfileMeta1', { minT: profile.preferences.minTemp, maxG: profile.preferences.maxGusts, items: (profile.wardrobe?.items || []).length, wp: (profile.wardrobe?.items || []).filter((i) => i.rainRating === 'waterproof').length }, ''))}</span>
                    <span style="opacity:0.75;">${escapeHtml(tr('guide.srcProfileMeta2', { maxP: VALIDATION_BOUNDS.maxProfiles }, `Max ${VALIDATION_BOUNDS.maxProfiles} lokale profielen · XSS-gefilterd`))}</span>
                  </div>
                </div>
              </div>
            `,
          },
        ],
      },
    ];

    const candidateSections = category === 'all' ? sections : sections.filter((s) => s.id === category);
    const renderedSections = [];
    let matchedBlockTotal = 0;

    for (const sec of candidateSections) {
      const secHeaderMatches =
        !qLower || sec.title.toLowerCase().includes(qLower) || sec.subtitle.toLowerCase().includes(qLower);
      const matchedBlocks = qLower
        ? sec.blocks.filter((b) => secHeaderMatches || b.searchText.includes(qLower))
        : sec.blocks;
      if (!matchedBlocks.length) continue;

      matchedBlockTotal += matchedBlocks.length;
      renderedSections.push(`
        <article class="m3-card elevated guide-section-card" data-guide-section="${escapeHtml(sec.id)}">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(sec.title)}</h2>
              <p class="card-subtitle">${escapeHtml(sec.subtitle)}</p>
            </div>
          </div>
          <div class="${sec.layoutClass}">
            ${matchedBlocks.map((b) => b.html).join('')}
          </div>
        </article>
      `);
    }

    if (countEl) {
      const sPlural = renderedSections.length === 1 ? '' : 's';
      const mPlural = lang === 'en' ? (matchedBlockTotal === 1 ? '' : 'es') : matchedBlockTotal === 1 ? '' : 's';
      countEl.textContent = qLower
        ? tr('guide.countMatches', { m: matchedBlockTotal, mPlural, s: renderedSections.length, sPlural }, `${matchedBlockTotal} treffers in ${renderedSections.length} secties`)
        : tr('guide.countSections', { n: renderedSections.length, plural: sPlural }, `${renderedSections.length} sectie${sPlural}`);
    }

    if (!renderedSections.length) {
      contentEl.innerHTML = `
        <article class="m3-card guide-empty-state">
          <strong style="font-size:1.05rem;">${escapeHtml(tr('guide.emptyTitle', { query: rawQuery }, `Geen resultaten voor "${rawQuery}"`))}</strong>
          <p class="card-subtitle">${escapeHtml(tr('guide.emptyBody', {}, 'Probeer een andere zoekterm zoals Gore-Tex, zijwind, OSRM of onweer.'))}</p>
          <button class="m3-btn m3-btn-filled" type="button" data-guide-action="reset-search">${escapeHtml(tr('guide.emptyResetBtn', {}, 'Toon alle documentatie'))}</button>
        </article>
      `;
      return;
    }

    contentEl.innerHTML = renderedSections.join('');
    const shouldAnimate = options.animate ?? (ctx?.animate !== false);
    if (shouldAnimate) {
      getExpressive()?.animateContainerChildren(contentEl, '.guide-section-card');
    }
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderGuideView,
  });
})(window);
