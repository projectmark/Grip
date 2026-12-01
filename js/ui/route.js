/* ==========================================================================
   Grip - Ride Or Die — Route & 15-Minute Checkpoints View
   ========================================================================== */

(function (global) {
  'use strict';

  const { COMMUTE_PRESETS, WORKDAY_OPTIONS } = global.GRIP.Config;
  const { getWmoInfo } = global.GRIP.ScoreEngine;
  const {
    badgeClass,
    escapeHtml,
    fmtNum,
    getExpressive,
    getI18n,
    tr,
    verdictLabel,
  } = global.GRIP.UICore;

  function renderRouteView(ctx) {
    const { profile, dayScore, activeTripTab } = ctx;
    const route = profile.route;

    const originInput = document.getElementById('input-origin');
    const destInput = document.getElementById('input-destination');
    if (document.activeElement !== originInput) originInput.value = route.origin.name;
    if (document.activeElement !== destInput) destInput.value = route.destination.name;
    document.getElementById('input-morning-time').value = route.morningTime;
    document.getElementById('input-evening-time').value = route.eveningTime;

    const presetSel = document.getElementById('route-preset-select');
    if (presetSel) {
      if (presetSel.options.length > 0) {
        presetSel.options[0].textContent = tr('route.presetPlaceholder', {}, 'Kies snel een NL corridor...');
      }
      if (presetSel.options.length <= 1) {
        for (const p of COMMUTE_PRESETS) {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = p.label;
          presetSel.appendChild(opt);
        }
      }
    }

    const i18nInst = getI18n();
    document.getElementById('workdays-chips').innerHTML = WORKDAY_OPTIONS
      .map((item) => {
        const wLabel = i18nInst ? i18nInst.tWorkday(item.d) : item.label;
        return `
        <button class="m3-chip ${route.workdays.includes(item.d) ? 'selected' : ''}" type="button" data-workday="${item.d}">
          ${escapeHtml(wLabel)}
        </button>`;
      })
      .join('');

    document.querySelectorAll('#trip-direction-seg .m3-seg-btn').forEach((btn) => {
      const isActive = btn.dataset.tripTab === activeTripTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const trip = activeTripTab === 'evening' ? dayScore.eveningTrip : dayScore.morningTrip;
    document.getElementById('route-meta-badge').textContent = tr(
      'route.metaBadge',
      { km: fmtNum(trip.distanceKm, 1), min: trip.durationMin, count: trip.checkpoints.length },
      `${fmtNum(trip.distanceKm, 1)} km · ~${trip.durationMin} min · ${trip.checkpoints.length} punten`
    );
    document.getElementById('route-checkpoints-subtitle').textContent =
      `${trip.origin.name} → ${trip.destination.name} · ${trip.departureClock} → ${trip.arrivalClock}`;

    const hidePoints = Boolean(ctx.state?.settings?.hideIntermediateScores);
    const kmhUnit = tr('cockpit.unitKmh', {}, 'km/u');

    document.getElementById('route-alternatives-row').innerHTML = (trip.alternatives || [])
      .map((alt) => {
        const altTitle = tr(
          'route.altTitle',
          { time: alt.clockTime, mm: fmtNum(alt.maxRainMm, 1) },
          `Klik om vertrektijd aan te passen naar ${alt.clockTime} (${fmtNum(alt.maxRainMm, 1)} mm)`
        );
        const scoreBadge = hidePoints
          ? verdictLabel(alt.verdict)
          : tr('cockpit.scorePts', { score: alt.score }, `${alt.score} pt`);
        return `
        <button class="alt-chip ${alt.shiftMin === 0 ? 'current' : ''} ${alt.bestAlternative ? 'recommended' : ''}"
                type="button" data-alt-shift="${Number(alt.shiftMin)}" title="${escapeHtml(altTitle)}">
          <span style="font-weight:700;">${escapeHtml(alt.label)} · ${escapeHtml(alt.clockTime)}</span>
          <span class="mono" style="font-weight:800;">${escapeHtml(scoreBadge)}</span>
          ${alt.bestAlternative ? `<span style="font-size:0.68rem; font-weight:800;">${escapeHtml(tr('route.bestAltBadge', {}, '★ Beste optie'))}</span>` : ''}
        </button>`;
      })
      .join('');

    const weakestIdx = trip.weakestCheckpoint?.index ?? -1;
    const animateRoute = ctx.animate !== false;
    const routeListEl = document.getElementById('route-checkpoints-list');
    routeListEl.innerHTML = trip.checkpoints
      .map((cp) => {
        const ev = cp.evaluation;
        const w = cp.weather;
        const wmo = getWmoInfo(w.wmoCode);
        const isWeakest = cp.index === weakestIdx;
        const tag = cp.isStart
          ? tr('route.cpStart', {}, 'Start')
          : cp.isEnd
            ? tr('route.cpEnd', {}, 'Aankomst')
            : tr('route.cpOffset', { min: cp.offsetMin }, `+${cp.offsetMin} min`);

        return `
          <article class="checkpoint-card ${isWeakest ? 'weakest' : ''}">
            <div class="checkpoint-time-col">
              <span class="checkpoint-clock mono">${escapeHtml(cp.clockTime)}</span>
              <span class="checkpoint-offset">${escapeHtml(tag)} · ${fmtNum(cp.kmAtPoint, 1)} km</span>
              ${isWeakest ? `<span class="status-badge status-neutral" style="margin-top:4px; font-size:0.68rem;">${escapeHtml(tr('route.cpWeakest', {}, 'Zwakste punt'))}</span>` : ''}
            </div>

            <div style="display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:0.95rem;">${escapeHtml(cp.areaLabel)}</strong>
                <span style="font-size:0.82rem; color:var(--md-sys-color-on-surface-variant);">
                  ${wmo.emoji} ${escapeHtml(wmo.label)}
                </span>
              </div>

              <div class="checkpoint-metrics">
                <span class="cp-stat mono">🌡️ ${fmtNum(w.temp, 1)}°</span>
                <span class="cp-stat mono">🌧️ ${fmtNum(w.rainMm, 1)} mm</span>
                <span class="cp-stat">
                  <span class="wind-arrow" style="transform: rotate(${w.windDirDeg}deg);" title="${escapeHtml(tr('route.windDirTitle', { deg: Math.round(w.windDirDeg) }, `Windrichting ${Math.round(w.windDirDeg)}°`))}">↓</span>
                  <span class="mono">${Math.round(w.gustsKmh)} ${escapeHtml(kmhUnit)}</span>
                  <span style="color:var(--md-sys-color-on-surface-variant);">${escapeHtml(tr('route.cpCrosswind', { kmh: cp.crosswindKmh }, `(zij ${cp.crosswindKmh})`))}</span>
                </span>
                <span class="cp-stat mono">🛣️ ${escapeHtml(tr('route.cpGrip', { pct: ev.grip.percent }, `Grip ${ev.grip.percent}%`))}</span>
                ${cp.solarGlare?.hasGlare ? `<span class="status-badge status-yellow">${escapeHtml(tr('route.cpSolar', {}, '☀️ Laagstaande zon'))}</span>` : ''}
              </div>

              ${
                ev.deductions.length
                  ? `<div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">
                       ${ev.deductions.map((d) => `• ${escapeHtml(d.title)}${hidePoints ? '' : ` (${tr('guide.ptsSuffix', { pts: d.points }, `${d.points} pt`)})`}`).join(' &nbsp; ')}
                     </div>`
                  : ''
              }
            </div>

            <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
              ${
                hidePoints
                  ? `<span class="status-badge ${badgeClass(ev.verdict)}" style="font-size:0.86rem; padding:6px 14px;">${verdictLabel(ev.verdict)}</span>`
                  : `<span class="status-badge ${badgeClass(ev.verdict)} mono" style="font-size:0.92rem; padding:6px 14px;">
                       ${ev.score} / 100
                     </span>
                     <span style="font-size:0.74rem; color:var(--md-sys-color-on-surface-variant);">${verdictLabel(ev.verdict)}</span>`
              }
            </div>
          </article>
        `;
      })
      .join('');
    if (animateRoute) {
      getExpressive()?.animateContainerChildren(routeListEl, '.checkpoint-card');
    }
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderRouteView,
  });
})(window);
