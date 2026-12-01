/* ==========================================================================
   Grip - Ride Or Die — Garage & Fuel Comparison View
   ========================================================================== */

(function (global) {
  'use strict';

  const { FUEL_TYPES_META, UI_CONFIG, VALIDATION_BOUNDS, VEHICLE_PRESETS } = global.GRIP.Config;
  const {
    buildMonotoneSvgPath,
    displayName,
    escapeHtml,
    fmtDate,
    fmtEur,
    fmtNum,
    getExpressive,
    getI18n,
    tr,
  } = global.GRIP.UICore;

  const FUEL_SERIES_META = Object.values(FUEL_TYPES_META);
  const visibleFuelSeries = new Set(FUEL_SERIES_META.map((m) => m.key));

  function toggleFuelSeries(key) {
    if (!FUEL_SERIES_META.some((m) => m.key === key)) return false;
    if (visibleFuelSeries.has(key)) {
      if (visibleFuelSeries.size <= 1) return false;
      visibleFuelSeries.delete(key);
    } else {
      visibleFuelSeries.add(key);
    }
    return true;
  }

  function formatChartDate(dateStr, style = 'chartShort') {
    const dt = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(dt.getTime())) return String(dateStr || '');
    return fmtDate(dt, style);
  }

  function renderVehicleEditorCard(containerId, kind, title, presets, vehicle) {
    const el = document.getElementById(containerId);
    const consBounds = kind === 'motorcycle' ? VALIDATION_BOUNDS.motoConsumption : VALIDATION_BOUNDS.carConsumption;
    const tankBounds = kind === 'motorcycle' ? VALIDATION_BOUNDS.motoTankLiters : VALIDATION_BOUNDS.carTankLiters;
    const i18nInst = getI18n();
    el.innerHTML = `
      <div class="card-header">
        <div>
          <h3 class="card-title">${escapeHtml(title)}</h3>
          <p class="card-subtitle">${escapeHtml(tr('garage.vehicleSubtitle', {}, 'Kies een preset of stel je exacte verbruik en tankinhoud in'))}</p>
        </div>
      </div>

      <div class="m3-field">
        <label for="preset-${kind}">${escapeHtml(tr('garage.presetLabel', {}, 'Snelle preset'))}</label>
        <select class="m3-select" id="preset-${kind}" data-vehicle-preset="${kind}">
          <option value="custom">${escapeHtml(tr('garage.presetCustom', {}, 'Aangepast voertuig'))}</option>
          ${presets
            .map(
              (p) => `<option value="${p.id}" ${vehicle.presetId === p.id ? 'selected' : ''}>${escapeHtml(displayName(p.name))} (${fmtNum(p.consumption, 1)} L/100km)</option>`
            )
            .join('')}
        </select>
      </div>

      <div class="m3-field">
        <label for="name-${kind}">${escapeHtml(tr('garage.vehicleNameLabel', {}, 'Voertuignaam'))}</label>
        <input class="m3-input" id="name-${kind}" data-vehicle-field="${kind}:name" type="text" maxlength="${VALIDATION_BOUNDS.maxStringLength}" value="${escapeHtml(vehicle.name)}" />
      </div>

      <div class="grid-3">
        <div class="m3-field">
          <label for="cons-${kind}">${escapeHtml(tr('garage.consumptionLabel', {}, 'Verbruik (L/100km)'))}</label>
          <input class="m3-input mono" id="cons-${kind}" data-vehicle-field="${kind}:consumption" type="number" step="${consBounds.step}" min="${consBounds.min}" max="${consBounds.max}" value="${vehicle.consumption}" />
        </div>
        <div class="m3-field">
          <label for="tank-${kind}">${escapeHtml(tr('garage.tankLabel', {}, 'Tankinhoud (L)'))}</label>
          <input class="m3-input mono" id="tank-${kind}" data-vehicle-field="${kind}:tankLiters" type="number" step="${tankBounds.step}" min="${tankBounds.min}" max="${tankBounds.max}" value="${vehicle.tankLiters}" />
        </div>
        <div class="m3-field">
          <label for="fuel-${kind}">${escapeHtml(tr('garage.fuelLabel', {}, 'Brandstof'))}</label>
          <select class="m3-select" id="fuel-${kind}" data-vehicle-field="${kind}:fuelType">
            ${Object.values(FUEL_TYPES_META)
              .map((ft) => {
                const ftLoc = i18nInst ? i18nInst.tFuelType(ft.key) : ft;
                return `<option value="${escapeHtml(ft.key)}" ${vehicle.fuelType === ft.key ? 'selected' : ''}>${escapeHtml(ftLoc.label)}</option>`;
              })
              .join('')}
          </select>
        </div>
      </div>
    `;
  }

  function renderFuelSvgChart(series, daysCount, animate = true) {
    const wrap = document.getElementById('fuel-trend-chart');
    const slice = series.slice(-daysCount);
    if (slice.length < 2) {
      wrap.innerHTML = `<p class="card-subtitle">${escapeHtml(tr('garage.chartInsufficient', {}, 'Onvoldoende datapunten.'))}</p>`;
      return;
    }

    const i18nInst = getI18n();
    const activeMeta = FUEL_SERIES_META.filter((m) => visibleFuelSeries.has(m.key));
    const effectiveMeta = activeMeta.length ? activeMeta : [FUEL_SERIES_META[0]];
    const primaryMeta = effectiveMeta.find((m) => m.key === 'euro95') || effectiveMeta[0];
    const primaryLoc = i18nInst ? i18nInst.tFuelType(primaryMeta.key) : primaryMeta;

    const allVals = slice.flatMap((p) => effectiveMeta.map((m) => Number(p[m.key] ?? 0)));
    const minVal = Math.floor((Math.min(...allVals) - 0.02) * 20) / 20;
    const maxVal = Math.ceil((Math.max(...allVals) + 0.02) * 20) / 20;
    const span = Math.max(0.08, maxVal - minVal);

    const W = UI_CONFIG.fuelChartWidth;
    const H = UI_CONFIG.fuelChartHeight;
    const padX = UI_CONFIG.fuelChartPadX;
    const padT = UI_CONFIG.fuelChartPadY;
    const padB = UI_CONFIG.fuelChartPadY;
    const usableW = W - padX * 2;
    const usableH = H - padT - padB;

    const xSvg = (idx) => padX + (idx / (slice.length - 1)) * usableW;
    const ySvg = (val) => padT + ((maxVal - val) / span) * usableH;
    const xPct = (idx) => (xSvg(idx) / W) * 100;
    const yPct = (val) => (ySvg(val) / H) * 100;

    const seriesPillsHtml = FUEL_SERIES_META.map((m) => {
      const mLoc = i18nInst ? i18nInst.tFuelType(m.key) : m;
      const isVisible = visibleFuelSeries.has(m.key);
      const first = Number(slice[0][m.key] ?? 0);
      const last = Number(slice[slice.length - 1][m.key] ?? 0);
      const delta = last - first;
      const pct = first > 0 ? (delta / first) * 100 : 0;
      const deltaCls = delta < -0.004 ? 'down' : delta > 0.004 ? 'up' : 'flat';
      const arrow = delta < -0.004 ? '↓' : delta > 0.004 ? '↑' : '→';
      const deltaTxt =
        Math.abs(delta) < 0.005
          ? tr('garage.chartStable', {}, 'Stabiel')
          : `${arrow} ${delta > 0 ? '+' : '-'}${fmtEur(Math.abs(delta), 2)} (${pct > 0 ? '+' : ''}${fmtNum(pct, 1)}%)`;

      const toggleTitle = tr('garage.chartToggleHint', { label: mLoc.label }, `Toon of verberg ${mLoc.label}`);

      return `
        <button class="fuel-series-pill ${isVisible ? 'active' : 'inactive'}" type="button" data-fuel-series="${m.key}" style="--series-color:${m.colorVar};" aria-pressed="${isVisible}" title="${escapeHtml(toggleTitle)}">
          <span class="fuel-series-left">
            <span class="fuel-series-dot"></span>
            <span class="fuel-series-meta">
              <span class="fuel-series-name">${escapeHtml(mLoc.label)}</span>
              <strong class="fuel-series-price mono">${fmtEur(last, 3)}</strong>
            </span>
          </span>
          <span class="fuel-delta-badge ${deltaCls} mono">${deltaTxt}</span>
        </button>
      `;
    }).join('');

    const gridFractions = [0, 0.25, 0.5, 0.75, 1];
    const gridLinesSvg = [];
    const yLabelsHtml = [];
    for (const f of gridFractions) {
      const val = maxVal - f * span;
      const y = padT + f * usableH;
      const topPct = ((y / H) * 100).toFixed(3);
      gridLinesSvg.push(
        `<line x1="${padX}" y1="${y.toFixed(1)}" x2="${W - padX}" y2="${y.toFixed(1)}" stroke="var(--md-sys-color-outline-variant)" stroke-dasharray="4 4" stroke-width="1" vector-effect="non-scaling-stroke" />`
      );
      yLabelsHtml.push(`<span class="fuel-y-label mono" style="top:${topPct}%;">${fmtEur(val, 2)}</span>`);
    }

    const lineClass = animate ? 'fuel-line-path line-animate' : 'fuel-line-path';
    let areaPathSvg = '';
    const linePathsSvg = [];
    const endpointDotsHtml = [];
    const hoverDotsHtml = [];

    const drawOrder = [...effectiveMeta].sort((a, b) => (a.key === primaryMeta.key ? 1 : b.key === primaryMeta.key ? -1 : 0));
    for (const m of drawOrder) {
      const pts = slice.map((pt, i) => ({ x: xSvg(i), y: ySvg(Number(pt[m.key] ?? 0)) }));
      const d = buildMonotoneSvgPath(pts);
      if (m.key === primaryMeta.key) {
        const baseLineY = (H - padB).toFixed(1);
        areaPathSvg = `<path d="${d} L${pts[pts.length - 1].x.toFixed(1)},${baseLineY} L${pts[0].x.toFixed(1)},${baseLineY} Z" fill="url(#fuel-area-grad)" />`;
      }
      linePathsSvg.push(
        `<path class="${lineClass}" pathLength="1" d="${d}" fill="none" stroke="${m.colorVar}" stroke-width="${m.width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />`
      );

      const lastIdx = slice.length - 1;
      const lastVal = Number(slice[lastIdx][m.key] ?? 0);
      endpointDotsHtml.push(
        `<span class="fuel-endpoint-dot" style="left:${xPct(lastIdx).toFixed(3)}%; top:${yPct(lastVal).toFixed(3)}%; background:${m.colorVar};"></span>`
      );
      hoverDotsHtml.push(
        `<span class="fuel-hover-dot" data-hover-dot="${m.key}" style="background:${m.colorVar};" hidden></span>`
      );
    }

    const lastIdx = slice.length - 1;
    const rawTickIndices = [0, Math.round(lastIdx * 0.25), Math.round(lastIdx * 0.5), Math.round(lastIdx * 0.75), lastIdx];
    const tickIndices = [...new Set(rawTickIndices)].sort((a, b) => a - b);
    const xLabelsHtml = tickIndices
      .map((idx, pos) => {
        const edgeCls = pos === 0 ? 'edge-start' : pos === tickIndices.length - 1 ? 'edge-end' : '';
        return `<span class="fuel-x-label ${edgeCls}" style="left:${xPct(idx).toFixed(3)}%;">${escapeHtml(formatChartDate(slice[idx].date, 'chartShort'))}</span>`;
      })
      .join('');

    let minPt = { val: Infinity, date: slice[0].date };
    let maxPt = { val: -Infinity, date: slice[0].date };
    let sum = 0;
    for (const pt of slice) {
      const v = Number(pt[primaryMeta.key] ?? 0);
      sum += v;
      if (v < minPt.val) minPt = { val: v, date: pt.date };
      if (v > maxPt.val) maxPt = { val: v, date: pt.date };
    }
    const avgVal = sum / slice.length;

    wrap.innerHTML = `
      <div class="fuel-chart-shell">
        <div class="fuel-series-bar">${seriesPillsHtml}</div>

        <div class="fuel-plot-grid">
          <div class="fuel-y-axis" aria-hidden="true">${yLabelsHtml.join('')}</div>

          <div class="fuel-plot-stage" id="fuel-plot-stage" role="img" aria-label="${escapeHtml(tr('garage.chartAria', { days: slice.length }, `Brandstofprijstrend over ${slice.length} dagen`))}">
            <div class="fuel-svg-clip">
              <svg class="fuel-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="fuel-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${primaryMeta.colorVar}" stop-opacity="0.22" />
                    <stop offset="100%" stop-color="${primaryMeta.colorVar}" stop-opacity="0.01" />
                  </linearGradient>
                </defs>
                ${gridLinesSvg.join('')}
                ${areaPathSvg}
                ${linePathsSvg.join('')}
              </svg>
            </div>

            <div class="fuel-dot-layer">
              ${endpointDotsHtml.join('')}
              <div class="fuel-crosshair" hidden></div>
              ${hoverDotsHtml.join('')}
            </div>

            <div class="fuel-tooltip" hidden></div>
          </div>

          <div class="fuel-x-axis" aria-hidden="true">${xLabelsHtml}</div>
        </div>

        <div class="fuel-chart-summary">
          <span><strong>${escapeHtml(primaryLoc.shortLabel)}</strong> · ${escapeHtml(tr('garage.chartSummaryDays', { days: slice.length }, `${slice.length} dagen`))}</span>
          <div class="fuel-summary-stats">
            <span>${escapeHtml(tr('garage.chartLow', {}, 'Laagste:'))} <strong class="mono">${fmtEur(minPt.val, 3)}</strong> (${escapeHtml(formatChartDate(minPt.date, 'chartShort'))})</span>
            <span>${escapeHtml(tr('garage.chartAvg', {}, 'Gemiddeld:'))} <strong class="mono">${fmtEur(avgVal, 3)}</strong></span>
            <span>${escapeHtml(tr('garage.chartHigh', {}, 'Hoogste:'))} <strong class="mono">${fmtEur(maxPt.val, 3)}</strong> (${escapeHtml(formatChartDate(maxPt.date, 'chartShort'))})</span>
          </div>
        </div>
      </div>
    `;

    const stage = wrap.querySelector('#fuel-plot-stage');
    const crosshair = stage?.querySelector('.fuel-crosshair');
    const tooltip = stage?.querySelector('.fuel-tooltip');
    if (!stage || !crosshair || !tooltip) return;

    const padFrac = padX / W;
    const usableFrac = 1 - padFrac * 2;

    const showAtClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      const rawRel = ((clientX - rect.left) / rect.width - padFrac) / usableFrac;
      const clampedRel = Math.max(0, Math.min(1, rawRel));
      const idx = Math.round(clampedRel * (slice.length - 1));
      const pt = slice[idx];
      const xLeftPct = xPct(idx).toFixed(3);

      crosshair.style.left = `${xLeftPct}%`;
      crosshair.hidden = false;

      for (const m of effectiveMeta) {
        const dot = stage.querySelector(`[data-hover-dot="${m.key}"]`);
        if (dot) {
          dot.style.left = `${xLeftPct}%`;
          dot.style.top = `${yPct(Number(pt[m.key] ?? 0)).toFixed(3)}%`;
          dot.hidden = false;
        }
      }

      tooltip.dataset.align = idx > slice.length * 0.58 ? 'right' : 'left';
      tooltip.style.left = `${xLeftPct}%`;
      tooltip.innerHTML = `
        <div class="fuel-tooltip-date">${escapeHtml(formatChartDate(pt.date, 'chartLong'))}</div>
        ${effectiveMeta
          .map((m) => {
            const mLoc = i18nInst ? i18nInst.tFuelType(m.key) : m;
            return `
            <div class="fuel-tooltip-row">
              <span class="fuel-tooltip-label">
                <span class="fuel-tooltip-swatch" style="background:${m.colorVar};"></span>
                <span>${escapeHtml(mLoc.shortLabel)}</span>
              </span>
              <strong class="mono">${fmtEur(pt[m.key], 3)}</strong>
            </div>`;
          })
          .join('')}
      `;
      tooltip.hidden = false;
    };

    const hideTooltip = () => {
      crosshair.hidden = true;
      tooltip.hidden = true;
      stage.querySelectorAll('[data-hover-dot]').forEach((d) => {
        d.hidden = true;
      });
    };

    stage.addEventListener('pointermove', (e) => showAtClientX(e.clientX));
    stage.addEventListener('pointerdown', (e) => showAtClientX(e.clientX));
    stage.addEventListener('pointerleave', hideTooltip);
  }

  function renderGarageView(ctx) {
    const { profile, fuelData, effectivePrices, fuelComparison, fuelSettings, animate = true } = ctx;
    const i18nInst = getI18n();
    const ft95 = i18nInst ? i18nInst.tFuelType('euro95') : FUEL_TYPES_META.euro95;
    const ft98 = i18nInst ? i18nInst.tFuelType('super98') : FUEL_TYPES_META.super98;
    const ftDiesel = i18nInst ? i18nInst.tFuelType('diesel') : FUEL_TYPES_META.diesel;

    document.getElementById('fuel-source-subtitle').textContent = `${effectivePrices.modeLabel}`;

    document.querySelectorAll('#pump-mode-seg .m3-seg-btn').forEach((btn) => {
      const isActive = btn.dataset.pumpMode === fuelSettings.pumpMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const controlsWrap = document.getElementById('pump-mode-controls');
    if (fuelSettings.pumpMode === 'unmanned') {
      const uBounds = VALIDATION_BOUNDS.unmannedDiscountSlider;
      const ctVal = Math.round(fuelSettings.unmannedDiscount * 100);
      controlsWrap.innerHTML = `
        <div class="m3-slider-row">
          <div class="m3-slider-header">
            <span>${escapeHtml(tr('garage.unmannedLabel', {}, 'Gemiddelde korting onbemande pomp t.o.v. CBS-adviesprijs'))}</span>
            <span class="mono">${escapeHtml(tr('garage.unmannedUnit', { ct: ctVal }, `-${ctVal} cent / liter`))}</span>
          </div>
          <input class="m3-range" id="slider-unmanned-discount" type="range" min="${uBounds.min}" max="${uBounds.max}" step="${uBounds.step}" value="${fuelSettings.unmannedDiscount}" />
        </div>
      `;
    } else if (fuelSettings.pumpMode === 'manual') {
      const mBounds = VALIDATION_BOUNDS.manualFuelPrice;
      const perL = tr('garage.fuelPerLiter', {}, '€/L');
      controlsWrap.innerHTML = `
        <div class="grid-3">
          <div class="m3-field">
            <label for="input-manual-e95">${escapeHtml(ft95.label)} ${escapeHtml(perL)}</label>
            <input class="m3-input mono" id="input-manual-e95" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.euro95}" />
          </div>
          <div class="m3-field">
            <label for="input-manual-e98">${escapeHtml(ft98.label)} ${escapeHtml(perL)}</label>
            <input class="m3-input mono" id="input-manual-e98" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.super98}" />
          </div>
          <div class="m3-field">
            <label for="input-manual-diesel">${escapeHtml(ftDiesel.shortLabel || 'Diesel')} ${escapeHtml(perL)}</label>
            <input class="m3-input mono" id="input-manual-diesel" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.diesel}" />
          </div>
        </div>
      `;
    } else {
      controlsWrap.replaceChildren();
    }

    const e95Badge = fuelSettings.pumpMode === 'unmanned' ? tr('garage.badgeUnmanned', {}, 'Onbemand') : tr('garage.badgeRate', {}, 'Koers');
    document.getElementById('fuel-liter-prices-grid').innerHTML = `
      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(ft95.label)}</span><span class="status-badge status-neutral">${escapeHtml(e95Badge)}</span></div>
        <div class="metric-value mono">${fmtEur(effectivePrices.euro95, 3)}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.cbsNational', { price: fmtEur(fuelData.latest.euro95, 3) }, `CBS landelijk: ${fmtEur(fuelData.latest.euro95, 3)} / liter`))}</div>
      </div>
      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(ft98.label)}</span><span class="status-badge status-neutral">${escapeHtml(ft98.badge)}</span></div>
        <div class="metric-value mono">${fmtEur(effectivePrices.super98, 3)}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.cbsNational', { price: fmtEur(fuelData.latest.super98, 3) }, `CBS landelijk: ${fmtEur(fuelData.latest.super98, 3)} / liter`))}</div>
      </div>
      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(ftDiesel.label)}</span><span class="status-badge status-neutral">${escapeHtml(ftDiesel.badge)}</span></div>
        <div class="metric-value mono">${fmtEur(effectivePrices.diesel, 3)}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.cbsNational', { price: fmtEur(fuelData.latest.diesel, 3) }, `CBS landelijk: ${fmtEur(fuelData.latest.diesel, 3)} / liter`))}</div>
      </div>
    `;

    renderVehicleEditorCard('garage-moto-card', 'motorcycle', tr('garage.motoCardTitle', {}, '🏍️ Mijn motor'), VEHICLE_PRESETS.motorcycles, profile.garage.motorcycle);
    renderVehicleEditorCard('garage-car-card', 'car', tr('garage.carCardTitle', {}, '🚗 Vergelijkingsauto'), VEHICLE_PRESETS.cars, profile.garage.car);

    document.getElementById('slider-workdays-week').value = String(fuelSettings.workdaysPerWeek);
    document.getElementById('label-workdays-week').textContent = tr(
      'garage.workdaysUnit',
      { n: fuelSettings.workdaysPerWeek },
      `${fuelSettings.workdaysPerWeek} dagen/wk`
    );
    document.getElementById('slider-moto-share').value = String(fuelSettings.motoSharePercent);
    document.getElementById('label-moto-share').textContent = `${fuelSettings.motoSharePercent}%`;

    document.getElementById('fuel-comparison-subtitle').textContent = tr(
      'garage.compSubtitle',
      { oneWay: fmtNum(fuelComparison.distanceOneWayKm, 1), roundTrip: fmtNum(fuelComparison.distanceRoundTripKm, 1) },
      `Enkele rit ${fmtNum(fuelComparison.distanceOneWayKm, 1)} km · Dagretour ${fmtNum(fuelComparison.distanceRoundTripKm, 1)} km`
    );

    const { moto, car, dailyDiff, monthlyDiff, annualDiff, annualMotoDays } = fuelComparison;
    const motoCheaper = dailyDiff >= 0;

    document.getElementById('fuel-comparison-cards').innerHTML = `
      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(tr('garage.fullTankOf', { name: displayName(moto.name) }, `Volle tank ${moto.name}`))}</span><span class="status-badge status-neutral">${moto.tankLiters} L</span></div>
        <div class="metric-value mono">${fmtEur(moto.fullTankCost)}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.reserveRange', { cost: fmtEur(moto.reserveFillCost), km: moto.rangeKm, trips: moto.tripsPerFullTank }, `Reserve (80%): ${fmtEur(moto.reserveFillCost)} · Actieradius ~${moto.rangeKm} km (${moto.tripsPerFullTank} retours)`))}</div>
      </div>

      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(tr('garage.fullTankOf', { name: displayName(car.name) }, `Volle tank ${car.name}`))}</span><span class="status-badge status-neutral">${car.tankLiters} L</span></div>
        <div class="metric-value mono">${fmtEur(car.fullTankCost)}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.reserveRange', { cost: fmtEur(car.reserveFillCost), km: car.rangeKm, trips: car.tripsPerFullTank }, `Reserve (80%): ${fmtEur(car.reserveFillCost)} · Actieradius ~${car.rangeKm} km (${car.tripsPerFullTank} retours)`))}</div>
      </div>

      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(tr('garage.dailyRoundTrip', {}, 'Woon-werk dagretour'))}</span><span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'}">${escapeHtml(motoCheaper ? tr('garage.motoCheaper', {}, 'Motor goedkoper') : tr('garage.carCheaper', {}, 'Auto goedkoper'))}</span></div>
        <div class="metric-value mono">${fmtEur(moto.roundTripCost)} <span style="font-size:0.85rem; font-weight:600; opacity:0.7;">${escapeHtml(tr('garage.vsCar', { price: fmtEur(car.roundTripCost) }, `vs ${fmtEur(car.roundTripCost)}`))}</span></div>
        <div class="metric-detail">${escapeHtml(tr('garage.singleTripInfo', { m: fmtEur(moto.singleTripCost), c: fmtEur(car.singleTripCost) }, `Enkele rit: Motor ${fmtEur(moto.singleTripCost)} · Auto ${fmtEur(car.singleTripCost)}`))}</div>
      </div>

      <div class="metric-tile">
        <div class="metric-tile-top"><span>${escapeHtml(tr('garage.annualDiff', { days: annualMotoDays }, `Verschil op jaarbasis (${annualMotoDays} motordagen)`))}</span><span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'}">${escapeHtml(motoCheaper ? tr('garage.savingsBadge', {}, 'Besparing') : tr('garage.extraCostBadge', {}, 'Meerkosten'))}</span></div>
        <div class="metric-value mono">${motoCheaper ? '+' : '-'}${fmtEur(Math.abs(annualDiff))}</div>
        <div class="metric-detail">${escapeHtml(tr('garage.perMonth', { sign: motoCheaper ? '+' : '-', amt: fmtEur(Math.abs(monthlyDiff)), mc: fmtNum(moto.consumption, 1), cc: fmtNum(car.consumption, 1) }, `Per maand: ${motoCheaper ? '+' : '-'}${fmtEur(Math.abs(monthlyDiff))} (${fmtNum(moto.consumption, 1)} vs ${fmtNum(car.consumption, 1)} L/100km)`))}</div>
      </div>
    `;

    document.querySelectorAll('#fuel-range-seg .m3-seg-btn').forEach((btn) => {
      const isActive = Number(btn.dataset.fuelRange) === Number(fuelSettings.chartRange);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    renderFuelSvgChart(fuelData.series, fuelSettings.chartRange, animate);
    if (animate) {
      getExpressive()?.animateContainerChildren(document.getElementById('fuel-liter-prices-grid'), '.metric-tile');
      getExpressive()?.animateContainerChildren(document.getElementById('fuel-comparison-cards'), '.metric-tile');
    }
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    toggleFuelSeries,
    renderGarageView,
  });
})(window);
