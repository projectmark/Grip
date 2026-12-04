/* ==========================================================================
   Grip - Ride Or Die — Guide, Score Breakdown, Data Sources & Changelog View
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    API_CONFIG,
    APP_META,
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
    if (rawGran === '15-min' || rawGran === '15-min KNMI') return tr('guide.gran15', {}, '15-min (kwartier)');
    if (rawGran === '1-uur' || rawGran === 'Uurdata') return tr('guide.granHourly', {}, '1-uur (uurs)');
    if (rawGran === 'fallback' || rawGran === 'Standaard') return tr('guide.granFallback', {}, 'Offline fallback');
    return String(rawGran || '--');
  }

  function formatReleaseDate(isoDate) {
    if (!isoDate) return '';
    const formatted = fmtDate(`${isoDate}T12:00:00`, 'chartLong');
    return formatted || isoDate;
  }

  function renderChangelogBlocks(lang, activeType = 'all') {
    const changelogApi = global.GRIP.Changelog;
    if (!changelogApi?.RELEASES?.length) return [];

    const changeTypes = Array.isArray(changelogApi.CHANGE_TYPES) && changelogApi.CHANGE_TYPES.length
      ? changelogApi.CHANGE_TYPES
      : [
          { key: 'added', tone: 'green', badgeClass: 'status-green', symbol: '+', i18nKey: 'guide.changelogCatAdded', fallback: { nl: 'Toegevoegd', en: 'Added' } },
          { key: 'changed', tone: 'orange', badgeClass: 'status-yellow', symbol: '~', i18nKey: 'guide.changelogCatChanged', fallback: { nl: 'Gewijzigd', en: 'Changed' } },
          { key: 'fixed', tone: 'red', badgeClass: 'status-red', symbol: '✓', i18nKey: 'guide.changelogCatFixed', fallback: { nl: 'Opgelost', en: 'Fixed' } },
          { key: 'removed', tone: 'red', badgeClass: 'status-red', symbol: '−', i18nKey: 'guide.changelogCatRemoved', fallback: { nl: 'Verwijderd', en: 'Removed' } },
        ];
    const releaseStages = changelogApi.RELEASE_STAGES || {
      beta: { badgeClass: 'status-blue', i18nKey: 'guide.stageBeta', fallback: { nl: 'Beta', en: 'Beta' } },
      alpha: { badgeClass: 'status-neutral', i18nKey: 'guide.stageAlpha', fallback: { nl: 'Alpha', en: 'Alpha' } },
    };

    const getTypeLabel = (type) => tr(type.i18nKey, {}, type.fallback?.[lang] || type.fallback?.nl || type.key);

    // Tel wijzigingen per gestandaardiseerd type over alle releases voor de legenda/filterbalk
    const countsByType = {};
    let totalEntries = 0;
    for (const type of changeTypes) countsByType[type.key] = 0;
    for (const rel of changelogApi.RELEASES) {
      const loc = rel[lang] || rel.nl;
      if (!loc) continue;
      for (const type of changeTypes) {
        const items = loc[type.key];
        if (Array.isArray(items) && items.length) {
          countsByType[type.key] += items.length;
          totalEntries += items.length;
        }
      }
    }

    const normalizedType = countsByType[activeType] > 0 ? activeType : 'all';
    const policyText = changelogApi.SEMVER_POLICY?.[lang] || changelogApi.SEMVER_POLICY?.nl || '';
    const blocks = [];

    if (policyText) {
      blocks.push({
        searchText: tr('guide.changelogSemverKw', {}, 'changelog semver beta alpha versie'),
        html: `<div class="guide-callout">${escapeHtml(policyText)}</div>`,
      });
    }

    // Gestandaardiseerde groen / oranje / rood legenda & filterbalk
    const filterAllLabel = tr('guide.changelogFilterAll', {}, 'Alle wijzigingen');
    const filterButtons = [
      `
        <button
          class="changelog-filter-pill changelog-tone--neutral ${normalizedType === 'all' ? 'is-active' : ''}"
          type="button"
          data-guide-action="changelog-type"
          data-changelog-type="all"
          aria-pressed="${normalizedType === 'all' ? 'true' : 'false'}"
        >
          <span>${escapeHtml(filterAllLabel)}</span>
          <span class="changelog-filter-count mono">${totalEntries}</span>
        </button>
      `,
    ];

    for (const type of changeTypes) {
      const count = countsByType[type.key] || 0;
      if (!count) continue;
      const isSelected = normalizedType === type.key;
      const label = getTypeLabel(type);
      filterButtons.push(`
        <button
          class="changelog-filter-pill changelog-tone--${escapeHtml(type.tone)} ${isSelected ? 'is-active' : ''}"
          type="button"
          data-guide-action="changelog-type"
          data-changelog-type="${escapeHtml(type.key)}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >
          <span class="changelog-type-symbol" aria-hidden="true">${escapeHtml(type.symbol)}</span>
          <span>${escapeHtml(label)}</span>
          <span class="changelog-filter-count mono">${count}</span>
        </button>
      `);
    }

    blocks.push({
      alwaysShow: true,
      searchText: changeTypes.map((t) => getTypeLabel(t)).join(' ').toLowerCase(),
      html: `
        <div class="changelog-filter-bar" role="toolbar" aria-label="${escapeHtml(tr('guide.changelogFilterAria', {}, 'Filter changelog op wijzigingstype'))}">
          ${filterButtons.join('')}
        </div>
      `,
    });

    const latestLabel = tr('guide.changelogLatest', {}, 'Actueel');
    const hasExactLatest = changelogApi.RELEASES.some((rel) => rel.version === APP_META.version);

    changelogApi.RELEASES.forEach((rel, idx) => {
      const loc = rel[lang] || rel.nl;
      if (!loc) return;

      const stageKey = rel.stage || 'alpha';
      const stageMeta = releaseStages[stageKey] || releaseStages.alpha;
      const stageLabel = tr(
        stageMeta.i18nKey,
        {},
        stageMeta.fallback?.[lang] || stageMeta.fallback?.nl || stageKey
      );
      const isLatest = hasExactLatest ? rel.version === APP_META.version : idx === 0;
      const formattedDate = formatReleaseDate(rel.date);

      const groupParts = [];
      const statPills = [];
      const searchParts = [
        rel.version,
        `v${rel.version}`,
        rel.date,
        formattedDate,
        stageLabel,
        isLatest ? latestLabel : '',
        loc.title,
        loc.summary,
      ];

      for (const type of changeTypes) {
        const items = loc[type.key];
        if (!Array.isArray(items) || !items.length) continue;
        const typeLabel = getTypeLabel(type);
        statPills.push(`
          <span
            class="changelog-mini-pill changelog-tone--${escapeHtml(type.tone)} ${normalizedType === type.key ? 'is-emphasized' : ''}"
            title="${escapeHtml(`${typeLabel}: ${items.length}`)}"
          ><span aria-hidden="true">${escapeHtml(type.symbol)}</span>${items.length}</span>
        `);

        if (normalizedType !== 'all' && normalizedType !== type.key) continue;

        searchParts.push(typeLabel, ...items);
        groupParts.push(`
          <div class="changelog-group changelog-tone--${escapeHtml(type.tone)}">
            <div class="changelog-group-head">
              <span class="status-badge ${escapeHtml(type.badgeClass)} changelog-type-badge changelog-tone--${escapeHtml(type.tone)}">
                <span class="changelog-type-symbol" aria-hidden="true">${escapeHtml(type.symbol)}</span>
                <span>${escapeHtml(typeLabel)}</span>
              </span>
              <span class="changelog-group-count mono">${items.length}</span>
            </div>
            <ul class="changelog-list">
              ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
            </ul>
          </div>
        `);
      }

      if (!groupParts.length) return;

      blocks.push({
        isTimeline: true,
        searchText: searchParts.join(' ').toLowerCase(),
        html: `
          <li class="changelog-timeline-item ${isLatest ? 'is-latest' : ''} stage-${escapeHtml(stageKey)}">
            <div class="changelog-rail-meta">
              <time class="changelog-date" datetime="${escapeHtml(rel.date)}">${escapeHtml(formattedDate)}</time>
              <strong class="changelog-version mono">v${escapeHtml(rel.version)}</strong>
              <div class="changelog-stage-row">
                ${isLatest ? `<span class="status-badge status-green changelog-latest-badge">${escapeHtml(latestLabel)}</span>` : ''}
                <span class="status-badge ${escapeHtml(stageMeta.badgeClass)}">${escapeHtml(stageLabel)}</span>
              </div>
            </div>
            <div class="changelog-axis" aria-hidden="true">
              <span class="changelog-node"></span>
            </div>
            <article class="m3-card filled card-pad-sm changelog-release-card">
              <div class="changelog-release-head">
                <div class="changelog-release-heading">
                  <div class="changelog-mobile-meta">
                    <strong class="changelog-version mono">v${escapeHtml(rel.version)}</strong>
                    <time class="changelog-date-inline" datetime="${escapeHtml(rel.date)}">${escapeHtml(formattedDate)}</time>
                    ${isLatest ? `<span class="status-badge status-green changelog-latest-badge">${escapeHtml(latestLabel)}</span>` : ''}
                    <span class="status-badge ${escapeHtml(stageMeta.badgeClass)}">${escapeHtml(stageLabel)}</span>
                  </div>
                  <h3 class="changelog-release-title">${escapeHtml(loc.title)}</h3>
                </div>
                <div class="changelog-summary-pills" aria-hidden="true">
                  ${statPills.join('')}
                </div>
              </div>
              <p class="changelog-summary text-xs text-muted">${escapeHtml(loc.summary)}</p>
              <div class="changelog-groups">
                ${groupParts.join('')}
              </div>
            </article>
          </li>
        `,
      });
    });

    return blocks;
  }

  function renderGuideView(ctx, options = {}) {
    const { dayScore, profile, originForecast, fuelData, state } = ctx;
    const { morningTrip, eveningTrip } = dayScore;
    const category = options.category || 'all';
    const changelogType = options.changelogType || 'all';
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

    const versionBadgeEl = document.getElementById('guide-version-badge');
    if (versionBadgeEl) {
      versionBadgeEl.textContent = `v${APP_META.version}`;
    }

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
          <div class="m3-card filled card-pad-sm">
            <div class="flex-row-between">
              <div>
                <strong>${escapeHtml(trip.label)} (${escapeHtml(trip.departureClock)} → ${escapeHtml(trip.arrivalClock)})</strong>
                <div class="text-xs text-muted">${escapeHtml(tolLabel)} · ${escapeHtml(expLabel)}</div>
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
                        <div class="fw-bold text-md">${d.isInstantNoGo ? '🛑 ' : ''}${escapeHtml(d.title)}</div>
                        <div class="text-xs text-muted">${escapeHtml(d.desc)}</div>
                        ${d.contextLabel ? `<div class="text-xs text-muted">${escapeHtml(tr('guide.checkpointPrefix', { label: d.contextLabel }, `Checkpoint: ${d.contextLabel}`))}</div>` : ''}
                      </div>
                      <strong class="mono text-danger">${escapeHtml(tr('guide.ptsSuffix', { pts: Number(d.points) }, `${Number(d.points)} pt`))}</strong>
                    </div>`
                    )
                    .join('')
                : `<div class="deduction-row"><span>${escapeHtml(tr('guide.noDeductions', {}, '✓ Geen aftrekposten op het zwakste 15-minuten punt.'))}</span><strong class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: 0 }, '0 pt'))}</strong></div>`
            }
            ${
              bestAlt
                ? `<div class="text-sm pt-xs text-primary fw-semibold">${escapeHtml(tr('guide.altTip', { time: bestAlt.clockTime, label: bestAlt.label, score: bestAlt.score }, `💡 Uitwijktip: vertrek om ${bestAlt.clockTime} (${bestAlt.label}) voor ${bestAlt.score} / 100.`))}</div>`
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
    const wr = r.WARDROBE;
    const weatherTtlMin = Math.round(API_CONFIG.cache.weatherTtlMs / 60000);
    const routeTtlDays = Math.round(API_CONFIG.cache.routeTtlMs / 86400000);
    const fuelTtlHours = Math.round(API_CONFIG.cache.fuelTtlMs / 3600000);
    const geoTtlDays = Math.round(API_CONFIG.cache.geocodeTtlMs / 86400000);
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
    const stageLabel = APP_META.releaseStage === 'beta' ? tr('guide.stageBeta', {}, 'Beta') : tr('guide.stageAlpha', {}, 'Alpha');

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
        subtitle: tr('guide.secHowSub', {}, 'Alle onderdelen van Cockpit, Route 15m, Kledingkast, Garage, Profielen en thema’s'),
        layoutClass: 'info-guide-grid',
        blocks: [
          {
            searchText: tr('guide.how1Kw', {}, 'cockpit verkeerslicht ochtendrit avondrit'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how1Title', {}, '🚦 1. Cockpit en ritkaarten'))}</strong>
                <p>${escapeHtml(tr('guide.how1Body', {}, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how2Kw', {}, 'osrm 15 minuten checkpoints zonnestand zijwind'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how2Title', {}, '🗺️ 2. Route 15m, zijwind en zonnestand'))}</strong>
                <p>${escapeHtml(tr('guide.how2Body', { interval: ROUTE_CONFIG.intervalMinutes, sunAlt: t.SOLAR.MAX_ALTITUDE_DEG, sunAz: t.SOLAR.MAX_AZIMUTH_DIFF_DEG }, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how3Kw', {}, 'zwakste schakel uitwijkvensters'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how3Title', {}, '⛓️ 3. Zwakste schakel en uitwijkvensters'))}</strong>
                <p>${escapeHtml(tr('guide.how3Body', { span: altSpanLabel }, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how4Kw', {}, 'kledingkast gore-tex matrix'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how4Title', {}, '🧥 4. Kledingkast (regulier vs. Gore-Tex)'))}</strong>
                <p>${escapeHtml(tr('guide.how4Body', { maxItems: VALIDATION_BOUNDS.maxWardrobeItems }, ''))}</p>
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
            searchText: tr('guide.how6Kw', {}, 'profielen backup regentolerantie'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how6Title', {}, '👤 6. Profielen en JSON-back-up'))}</strong>
                <p>${escapeHtml(tr('guide.how6Body', { maxProfiles: VALIDATION_BOUNDS.maxProfiles }, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how7Kw', {}, 'thema standaard material design 3 taal stuurmodus'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how7Title', {}, '🎨 7. Thema’s, talen en stuurmodus'))}</strong>
                <p>${escapeHtml(tr('guide.how7Body', {}, ''))}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.how8Kw', {}, 'privacy cache file:// offline'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.how8Title', {}, '🔒 8. Privacy, snelheid en uniforme cache'))}</strong>
                <p>${escapeHtml(tr('guide.how8Body', { weatherMin: weatherTtlMin, routeDays: routeTtlDays, fuelHours: fuelTtlHours, geoDays: geoTtlDays }, ''))}</p>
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
              <div class="m3-card filled card-pad-sm text-sm">
                <strong>${escapeHtml(tr('guide.verdictIntroTitle', {}, 'Verdictindeling (start: 100 punten per checkpoint)'))}</strong>
                <div class="flex-row-wrap">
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
              <div class="m3-card filled card-pad-sm">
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
              <div class="m3-card filled card-pad-sm">
                <strong>${escapeHtml(tr('guide.dedTableTitle', {}, 'Weer-, wind- en temperatuuraftrek'))}</strong>
                <div class="guide-table-wrap">
                  <table class="threshold-table">
                    <caption class="visually-hidden">${escapeHtml(tr('guide.dedTableTitle', {}, 'Weer-, wind- en temperatuuraftrek'))}</caption>
                    <thead>
                      <tr><th scope="col">${escapeHtml(tr('guide.colFactor', {}, 'Factor'))}</th><th scope="col">${escapeHtml(tr('guide.colThreshold', {}, 'Drempelwaarde'))}</th><th scope="col">${escapeHtml(tr('guide.colDeduction', {}, 'Aftrek'))}</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>${escapeHtml(tr('guide.dedRainSevere', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.RAIN.SEVERE_MM, 1)} mm (&gt; ${fmtNum(t.RAIN.HEAVY_MM, 1)} mm + &gt; ${t.RAIN.SEVERE_PROB_PERCENT}%)</td><td class="mono">${escapeHtml(tr('guide.ptsRange3', { a: r.RAIN_TIERS.severe.all_weather, b: r.RAIN_TIERS.severe.flexible, c: r.RAIN_TIERS.severe.avoid }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedRainModerate', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.RAIN.MODERATE_MM, 1)} mm (&gt; ${fmtNum(t.RAIN.DAMP_MM, 1)} mm + &gt; ${t.RAIN.HIGH_PROB_PERCENT}%)</td><td class="mono">${escapeHtml(tr('guide.ptsRange3', { a: r.RAIN_TIERS.moderate.all_weather, b: r.RAIN_TIERS.moderate.flexible, c: r.RAIN_TIERS.moderate.avoid }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedRainLight', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.RAIN.LIGHT_MM, 2)} mm</td><td class="mono">${escapeHtml(tr('guide.ptsRange3', { a: r.RAIN_TIERS.light.all_weather, b: r.RAIN_TIERS.light.flexible, c: r.RAIN_TIERS.light.avoid }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedRainTrace', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.RAIN.TRACE_MM, 2)} mm</td><td class="mono">${escapeHtml(tr('guide.ptsRange3', { a: r.RAIN_TIERS.trace.all_weather, b: r.RAIN_TIERS.trace.flexible, c: r.RAIN_TIERS.trace.avoid }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedRainProbOnly', {}, ''))}</td><td class="mono">≤ ${fmtNum(t.RAIN.TRACE_MM, 2)} mm + &gt; ${t.RAIN.PROB_ONLY_PERCENT}%</td><td class="mono">${escapeHtml(tr('guide.ptsRange3', { a: r.RAIN_TIERS.probOnly.all_weather, b: r.RAIN_TIERS.probOnly.flexible, c: r.RAIN_TIERS.probOnly.avoid }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedWindUser', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedWindUserThr', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: `${r.WIND_TIERS.overUser} (${r.WIND_TIERS.overUserPlus10})` }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedWindFixed', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedWindFixedThr', { strong: t.WIND.STRONG_GUSTS, mod: t.WIND.MODERATE_GUSTS }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: `${r.WIND_TIERS.over50} / ${r.WIND_TIERS.over40}` }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedColdWet', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedColdWetThr', { temp: fmtNum(t.TEMP.COMPOUND_COLD_WET, 1), rain: fmtNum(t.RAIN.TRACE_MM, 2) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.COMPOUND.coldWet }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedMinTemp', { floor: fmtNum(t.TEMP.HEATED_GLOVES_FLOOR, 0), gripsFloor: fmtNum(t.TEMP.COLD_RISK, 0) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedMinTempThr', { floor: fmtNum(t.TEMP.HEATED_GLOVES_FLOOR, 0) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedMinTempPts', { gloves: r.COMPOUND.coldHeatedGloves, grips: r.COMPOUND.coldHeatedGrips, none: r.COMPOUND.coldNoHeatedGloves }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedFresh', {}, ''))}</td><td class="mono">${escapeHtml(tr('guide.dedFreshThr', { upper: fmtNum(t.TEMP.FRESH_UPPER, 1) }, ''))}</td><td class="mono">${escapeHtml(tr('guide.ptsSuffix', { pts: r.COMPOUND.fresh }, ''))}</td></tr>
                      <tr><td>${escapeHtml(tr('guide.dedHeat', {}, ''))}</td><td class="mono">&gt; ${fmtNum(t.TEMP.EXTREME_HEAT, 0)} °C</td><td class="mono">${escapeHtml(tr('guide.dedHeatPts', { mesh: r.COMPOUND.extremeHeatWithMesh, closed: r.COMPOUND.extremeHeat }, ''))}</td></tr>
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
              <div class="m3-card filled card-pad-sm">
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
        title: tr('guide.secWardrobeTitle', {}, '🧥 Kledingkast, regenniveaus en thermolagen'),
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
                <p>${tr('guide.wRainLight', { lightMax: fmtNum(re.lightMaxMm15, 2), lightTotal: fmtNum(re.lightMaxTotalMm, 1) }, '')}</p>
                <p>${tr('guide.wRainReal', { realMax: fmtNum(re.realMaxMm15, 1), wetCnt: re.realMaxWetCount, realTotal: fmtNum(re.realMaxTotalMm, 1) }, '')}</p>
                <p>${tr('guide.wRainHeavy', {}, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wSoakKw', {}, 'gore-tex doorslag'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wSoakCardTitle', {}, '💧 Doorslag, natte sokken en seizoensmismatch'))}</strong>
                <p>${escapeHtml(tr('guide.wSoakBody1', { j: wr.soakRealRain.jacket, p: wr.soakRealRain.pants, b: wr.soakRealRain.boots, g: wr.soakRealRain.gloves, lj: wr.soakLightRain.jacket, lp: wr.soakLightRain.pants, lb: wr.soakLightRain.boots, lg: wr.soakLightRain.gloves }, ''))}</p>
                <p>${tr('guide.wSoakBody2', { cj: wr.wrongSeasonCold.jacket, cp: wr.wrongSeasonCold.pants, cg: wr.wrongSeasonCold.gloves, cb: wr.wrongSeasonCold.boots, cMax: wr.wrongSeasonCold.maxTotal, hj: wr.wrongSeasonHot.jacket, hp: wr.wrongSeasonHot.pants, hg: wr.wrongSeasonHot.gloves, hb: wr.wrongSeasonHot.boots, hMax: wr.wrongSeasonHot.maxTotal }, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wThermalKw', {}, 'thermovoering'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wThermalCardTitle', {}, '🌡️ Warmtelagen en extra advies onderweg'))}</strong>
                <p>${tr('guide.wThermalBody', { th: toff.removableThermalGainC, bl: toff.baselayerGainC, ve: toff.heatedVestGainC, grC: toff.heatedGripsColdGainC, grS: toff.heatedGripsSummerGainC, floor: toff.heatedFloorC }, '')}</p>
                <p>${tr('guide.wThermalBody2', { collarMax: wr.collarAdviceMaxTempC, sunMin: wr.sunvisorAdviceMinTempC, splitDiff: wr.splitTempDiffThresholdC }, '')}</p>
              </div>
            `,
          },
          {
            searchText: tr('guide.wTolKw', {}, 'regentolerantie'),
            html: `
              <div class="info-step-card">
                <strong>${escapeHtml(tr('guide.wTolCardTitle', {}, '🧭 Heen- vs. terugrit regentolerantie'))}</strong>
                <p>${tr('guide.wTolBody', { strictPen: wr.strictDryPenalty, lightBonus: wr.lightRainOkBonus, lightCap: wr.lightRainOkCap, lightRealPen: wr.lightRainOkRealRainPenalty }, '')}</p>
                <p>${tr('guide.wTolBody2', { wpRelief: wr.waterproofOkRelief, wpCap: wr.waterproofOkCap, wpMissingPen: wr.waterproofOkMissingPenalty, awPct: Math.round(wr.allWeatherFactor * 100) }, '')}</p>
              </div>
            `,
          },
        ],
      },
      {
        id: 'sources',
        title: tr('guide.secSourcesTitle', {}, '🛰️ Databronnen, cache-efficiëntie en systeemstatus'),
        subtitle: tr('guide.secSourcesSub', {}, 'Live overzicht van gebruikte modellen, caching (L1 geheugen + L2 browseropslag), versie en profielgegevens'),
        layoutClass: 'guide-sections-stack',
        blocks: [
          {
            searchText: tr('guide.sourcesKw', {}, 'databronnen cache'),
            html: `
              <div class="m3-card filled card-pad-sm text-sm">
                <div class="flex-row-between">
                  <strong>${escapeHtml(tr('guide.sourcesCardTitle', {}, 'Actuele databronnen en cachestatus'))}</strong>
                  <button class="m3-btn m3-btn-tonal m3-btn-compact" type="button" data-guide-action="refresh">${escapeHtml(tr('guide.sourcesRefreshBtn', {}, 'Ververs alle bronnen'))}</button>
                </div>
                <div class="tech-meta-grid">
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcWeatherLabel', {}, 'Weermodel (Open-Meteo)'))}</span>
                    <span>${escapeHtml(modelUsed)}</span>
                    <div class="mt-xs">${formatCacheBadge(weatherCacheStatus)}</div>
                    <span class="text-muted">${escapeHtml(tr('guide.srcWeatherMeta', { gran: firstSlotGranularity, time: fetchedTimeLabel, ttl: weatherTtlMin }, `Resolutie: ${firstSlotGranularity} · Opgehaald: ${fetchedTimeLabel} · TTL ${weatherTtlMin}m`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcRouteLabel', {}, 'Routeberekening (OSRM)'))}</span>
                    <span>${escapeHtml(morningTrip.routeSource)}</span>
                    <div class="mt-xs">${formatCacheBadge(routeCacheStatus)}</div>
                    <span class="text-muted">${escapeHtml(tr('guide.srcRouteMeta', { km: fmtNum(morningTrip.distanceKm, 1), cnt: morningTrip.checkpoints.length, ttl: routeTtlDays }, `${fmtNum(morningTrip.distanceKm, 1)} km · ${morningTrip.checkpoints.length} checkpoints · TTL ${routeTtlDays}d`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcFuelLabel', {}, 'Brandstofdata (CBS 80416NED)'))}</span>
                    <span>${escapeHtml(fuelSourceLabel)}</span>
                    <div class="mt-xs">${formatCacheBadge(fuelCacheStatus)}</div>
                    <span class="text-muted">${escapeHtml(tr('guide.srcFuelMeta', { date: fuelDate, ttl: fuelTtlHours }, `Peildatum: ${fuelDate} · TTL ${fuelTtlHours}u`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcProfileLabel', {}, 'Actief profiel en opslag'))}</span>
                    <span>${escapeHtml(displayName(profile.name))} (${escapeHtml(hidePoints ? tr('guide.srcProfileModeHidden', {}, 'schone weergave') : tr('guide.srcProfileModeFull', {}, 'volledige punten'))})</span>
                    <span class="text-muted">${escapeHtml(tr('guide.srcProfileMeta1', { minT: profile.preferences.minTemp, maxG: profile.preferences.maxGusts, items: (profile.wardrobe?.items || []).length, wp: (profile.wardrobe?.items || []).filter((i) => i.rainRating === 'waterproof').length }, ''))}</span>
                    <span class="text-muted">${escapeHtml(tr('guide.srcProfileMeta2', { maxP: VALIDATION_BOUNDS.maxProfiles }, `Max ${VALIDATION_BOUNDS.maxProfiles} lokale profielen · XSS-gefilterd`))}</span>
                  </div>
                  <div class="tech-meta-item">
                    <span class="tech-meta-label">${escapeHtml(tr('guide.srcVersionLabel', {}, 'App-versie en SemVer'))}</span>
                    <span class="mono">${escapeHtml(tr('guide.srcVersionValue', { version: APP_META.version, stage: stageLabel }, `Grip v${APP_META.version} (${stageLabel})`))}</span>
                    <span class="text-muted">${escapeHtml(tr('guide.srcVersionMeta1', { spec: APP_META.semverSpec || 'SemVer 2.0.0', schema: state?.schemaVersion || 3 }, `${APP_META.semverSpec || 'SemVer 2.0.0'} · Profielschema v${state?.schemaVersion || 3}`))}</span>
                    <span class="text-muted">${escapeHtml(tr('guide.srcVersionMeta2', { geoDays: geoTtlDays }, `Stadzoeker TTL ${geoTtlDays}d · GPS via Nominatim`))}</span>
                  </div>
                </div>
              </div>
            `,
          },
        ],
      },
      {
        id: 'changelog',
        title: tr('guide.secChangelogTitle', {}, '📋 Changelog en versiegeschiedenis'),
        subtitle: tr(
          'guide.secChangelogSub',
          { version: APP_META.version },
          `Alle wijzigingen per release volgens SemVer 2.0.0. Huidige versie: v${APP_META.version}.`
        ),
        layoutClass: 'guide-sections-stack',
        timelineAriaLabel: tr('guide.changelogTimelineAria', {}, 'Release-tijdlijn'),
        blocks: renderChangelogBlocks(lang, changelogType),
      },
    ];

    const candidateSections = category === 'all' ? sections : sections.filter((s) => s.id === category);
    const renderedSections = [];
    let matchedBlockTotal = 0;

    for (const sec of candidateSections) {
      const secHeaderMatches =
        !qLower || sec.title.toLowerCase().includes(qLower) || sec.subtitle.toLowerCase().includes(qLower);
      const matchedContentBlocks = qLower
        ? sec.blocks.filter((b) => !b.alwaysShow && (secHeaderMatches || b.searchText.includes(qLower)))
        : sec.blocks.filter((b) => !b.alwaysShow);
      if (!matchedContentBlocks.length) continue;

      const matchedBlocks = sec.blocks.filter((b) =>
        b.alwaysShow ? true : matchedContentBlocks.includes(b)
      );

      matchedBlockTotal += matchedContentBlocks.length;

      const bodyParts = [];
      let timelineBuffer = [];
      const flushTimeline = () => {
        if (!timelineBuffer.length) return;
        bodyParts.push(`
          <ol class="changelog-timeline" aria-label="${escapeHtml(sec.timelineAriaLabel || 'Release timeline')}">
            ${timelineBuffer.join('')}
          </ol>
        `);
        timelineBuffer = [];
      };
      for (const block of matchedBlocks) {
        if (block.isTimeline) {
          timelineBuffer.push(block.html);
        } else {
          flushTimeline();
          bodyParts.push(block.html);
        }
      }
      flushTimeline();

      renderedSections.push(`
        <article class="m3-card elevated guide-section-card" data-guide-section="${escapeHtml(sec.id)}">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(sec.title)}</h2>
              <p class="card-subtitle">${escapeHtml(sec.subtitle)}</p>
            </div>
          </div>
          <div class="${sec.layoutClass}">
            ${bodyParts.join('')}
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
          <strong class="text-lg">${escapeHtml(tr('guide.emptyTitle', { query: rawQuery }, `Geen resultaten voor "${rawQuery}"`))}</strong>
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
