/* ==========================================================================
   Grip - Ride Or Die — Wardrobe Inventory Matrix & Item Dialog View
   ========================================================================== */

(function (global) {
  'use strict';

  const { WARDROBE_CONFIG, WARDROBE_PRESETS } = global.GRIP.Config;
  const { computeWardrobeCoverage, getNormalizedWardrobe } = global.GRIP.WardrobeEngine;
  const {
    displayName,
    escapeHtml,
    getExpressive,
    getI18n,
    tr,
  } = global.GRIP.UICore;

  function isPresetActive(wardrobe, preset) {
    if (wardrobe.items.length !== preset.items.length) return false;
    const sig = (it) => `${it.zone}|${it.season}|${it.rainRating}|${Boolean(it.removableThermal)}|${Boolean(it.heated)}`;
    const a = wardrobe.items.map(sig).sort();
    const b = preset.items.map(sig).sort();
    return a.every((v, i) => v === b[i]);
  }

  function formatItemCustomRange(it) {
    if (it.customMinTemp == null && it.customMaxTemp == null) return null;
    const minTxt = it.customMinTemp != null ? `${it.customMinTemp}°` : '–';
    const maxTxt = it.customMaxTemp != null ? `${it.customMaxTemp}°` : '–';
    return `${minTxt}..${maxTxt}C`;
  }

  function renderWardrobeItemCard(it, zoneCfg, isGoretex) {
    const customRange = formatItemCustomRange(it);
    const rainToggleLabel =
      it.rainRating === 'light_shower'
        ? tr('wardrobe.pillLightShower', {}, '🌦️ Kort buitje oké')
        : tr('wardrobe.pillDryOnly', {}, '☀️ Alleen droog');
    return `
      <div class="wardrobe-item-card ${isGoretex ? 'goretex' : ''}">
        <div class="wardrobe-item-top">
          <strong class="wardrobe-item-name">${isGoretex ? '💧 ' : ''}${escapeHtml(displayName(it.label))}</strong>
          <div class="wardrobe-item-actions">
            <button class="wardrobe-icon-btn" type="button" data-item-edit="${escapeHtml(it.id)}" title="${escapeHtml(tr('wardrobe.pillEditTitle', {}, 'Naam, eigenschappen of temperatuurbereik bewerken'))}">✏️</button>
            <button class="wardrobe-icon-btn danger" type="button" data-item-delete="${escapeHtml(it.id)}" title="${escapeHtml(tr('wardrobe.pillDeleteTitle', {}, 'Verwijder uit kast'))}">×</button>
          </div>
        </div>
        <div class="wardrobe-item-pills">
          ${
            isGoretex
              ? `<span class="wardrobe-mini-pill wp-badge">${escapeHtml(tr('wardrobe.pillGoretex', {}, 'Gore-Tex / 100%'))}</span>`
              : `<button class="wardrobe-mini-pill ${it.rainRating === 'light_shower' ? 'active' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:rainRating" title="${escapeHtml(tr('wardrobe.pillRainToggleTitle', {}, 'Wissel tussen alleen droog en kort buitje (5–10 min)'))}">${escapeHtml(rainToggleLabel)}</button>`
          }
          ${
            zoneCfg.canHaveRemovableThermal
              ? `<button class="wardrobe-mini-pill ${it.removableThermal ? 'active' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:removableThermal" title="${escapeHtml(tr('wardrobe.pillThermalTitle', {}, 'Uitneembare thermovoering (verruimt naar 1 seizoen kouder)'))}">${escapeHtml(tr('wardrobe.pillThermal', {}, '+ Thermo'))}</button>`
              : ''
          }
          ${
            zoneCfg.canBeHeated
              ? `<button class="wardrobe-mini-pill ${it.heated ? 'active-warm' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:heated" title="${escapeHtml(tr('wardrobe.pillHeatedTitle', {}, 'Elektrisch verwarmd'))}">${escapeHtml(tr('wardrobe.pillHeated', {}, '🔥 Verwarmd'))}</button>`
              : ''
          }
          ${
            customRange
              ? `<button class="wardrobe-mini-pill active mono" type="button" data-item-edit="${escapeHtml(it.id)}" title="${escapeHtml(tr('wardrobe.pillCustomRangeTitle', {}, 'Eigen temperatuurbereik'))}">${escapeHtml(customRange)}</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderWardrobeView(ctx) {
    const { profile } = ctx;
    const wardrobe = getNormalizedWardrobe(profile);
    const t = wardrobe.tempThresholds;
    const i18nInst = getI18n();

    const presetsWrap = document.getElementById('wardrobe-presets-row');
    if (presetsWrap) {
      presetsWrap.innerHTML = Object.values(WARDROBE_PRESETS)
        .map((preset) => {
          const active = isPresetActive(wardrobe, preset);
          const pLoc = i18nInst ? i18nInst.tPreset(preset.id) : preset;
          return `
            <button class="m3-chip ${active ? 'selected' : ''}" type="button" data-wardrobe-preset="${preset.id}" title="${escapeHtml(pLoc.desc)}">
              <span>${escapeHtml(pLoc.label)}</span>
            </button>
          `;
        })
        .join('');
    }

    const coverageWrap = document.getElementById('wardrobe-coverage-wrap');
    if (coverageWrap) {
      const coverage = computeWardrobeCoverage(wardrobe);
      const statusMap = {
        optimal: { cls: 'status-green', txt: tr('wardrobe.covStatusOptimal', {}, 'Volledig') },
        layered: { cls: 'status-blue', txt: tr('wardrobe.covStatusLayered', {}, 'Met laag') },
        compromise: { cls: 'status-yellow', txt: tr('wardrobe.covStatusCompromise', {}, 'Compromis') },
        missing: { cls: 'status-red', txt: tr('wardrobe.covStatusMissing', {}, 'Ontbreekt') },
      };
      const rainCols = [
        { id: 'DRY', label: tr('wardrobe.covDry', {}, '☀️ Droog') },
        { id: 'LIGHT_RAIN', label: tr('wardrobe.covLight', {}, '🌦️ Klein buitje') },
        { id: 'REAL_RAIN', label: tr('wardrobe.covReal', {}, '🌧️ Echte regen') },
      ];
      coverageWrap.innerHTML = coverage
        .map((row) => {
          const colsHtml = rainCols
            .map((rc) => {
              const c = row.cells[rc.id];
              const sm = statusMap[c.status] || statusMap.missing;
              const titleHint = c.missingLabels.length
                ? tr('wardrobe.covHintWarn', { items: c.missingLabels.join(', ') }, `Let op of ontbreekt: ${c.missingLabels.join(', ')}`)
                : tr('wardrobe.covHintAll', {}, 'Alle 4 zones gedekt');
              return `
                <div class="coverage-cell" title="${escapeHtml(titleHint)}">
                  <span class="coverage-rain-label">${escapeHtml(rc.label)}</span>
                  <span class="status-badge ${sm.cls}">${escapeHtml(sm.txt)} (${c.coveredCount}/4)</span>
                </div>
              `;
            })
            .join('');
          return `
            <div class="coverage-season-card">
              <strong style="font-size:0.86rem;">${escapeHtml(row.label)}</strong>
              <div class="coverage-cells-row">${colsHtml}</div>
            </div>
          `;
        })
        .join('');
    }

    const winterSlider = document.getElementById('slider-winter-max');
    const midSlider = document.getElementById('slider-mid-max');
    if (winterSlider) winterSlider.value = String(t.winterMaxC);
    if (midSlider) midSlider.value = String(t.midMaxC);
    const winterLabel = document.getElementById('label-winter-max');
    const midLabel = document.getElementById('label-mid-max');
    if (winterLabel) {
      winterLabel.textContent = tr('wardrobe.winterMaxValue', { t: t.winterMaxC }, `< ${t.winterMaxC} °C = Winter`);
    }
    if (midLabel) {
      midLabel.textContent = tr('wardrobe.midMaxValue', { w: t.winterMaxC, m: t.midMaxC }, `${t.winterMaxC} – ${t.midMaxC} °C · > ${t.midMaxC} °C zomer`);
    }

    const zonesWrap = document.getElementById('wardrobe-zones-wrap');
    if (zonesWrap) {
      const seasonRanges = {
        summer: `> ${t.midMaxC} °C`,
        mid: `${t.winterMaxC}–${t.midMaxC} °C`,
        winter: `< ${t.winterMaxC} °C`,
      };
      const quickRegTxt = tr('wardrobe.quickAddRegular', {}, '+ Regulier toevoegen');
      const quickWpTxt = tr('wardrobe.quickAddWaterproof', {}, '+ Gore-Tex toevoegen');
      const headSeasonTxt = tr('wardrobe.matrixHeadSeason', {}, 'Seizoen');
      const headRegTxt = tr('wardrobe.matrixHeadRegular', {}, '☀️ / 🌦️ Regulier (droog of kort buitje)');
      const headWpTxt = tr('wardrobe.matrixHeadWaterproof', {}, '💧 Waterdicht (Gore-Tex)');

      zonesWrap.innerHTML = WARDROBE_CONFIG.zones.map((zoneCfg) => {
        const zLoc = i18nInst ? i18nInst.tZone(zoneCfg.id) : zoneCfg;
        const zoneItems = wardrobe.items.filter((it) => it.zone === zoneCfg.id);
        const countBadge =
          zoneItems.length === 1
            ? tr('wardrobe.itemSingular', { count: 1 }, '1 item')
            : tr('wardrobe.itemPlural', { count: zoneItems.length }, `${zoneItems.length} items`);
        const rowsHtml = WARDROBE_CONFIG.seasons
          .map((seasonCfg) => {
            const sLoc = i18nInst ? i18nInst.tSeason(seasonCfg.id) : seasonCfg.label;
            const regularItems = zoneItems.filter(
              (it) => it.season === seasonCfg.id && it.rainRating !== 'waterproof'
            );
            const wpItems = zoneItems.filter(
              (it) => it.season === seasonCfg.id && it.rainRating === 'waterproof'
            );

            const regularCellHtml = regularItems.length
              ? regularItems.map((it) => renderWardrobeItemCard(it, zoneCfg, false)).join('')
              : `<button class="wardrobe-add-cell-btn" type="button" data-wardrobe-quick-add="${zoneCfg.id}:${seasonCfg.id}:regular">${escapeHtml(quickRegTxt)}</button>`;

            const wpCellHtml = wpItems.length
              ? wpItems.map((it) => renderWardrobeItemCard(it, zoneCfg, true)).join('')
              : `<button class="wardrobe-add-cell-btn goretex" type="button" data-wardrobe-quick-add="${zoneCfg.id}:${seasonCfg.id}:waterproof">${escapeHtml(quickWpTxt)}</button>`;

            return `
              <div class="wardrobe-matrix-row">
                <div class="wardrobe-season-label">
                  <strong>${seasonCfg.emoji} ${escapeHtml(sLoc)}</strong>
                  <span class="mono" style="font-size:0.74rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(seasonRanges[seasonCfg.id])}</span>
                </div>
                <div class="wardrobe-cell">${regularCellHtml}</div>
                <div class="wardrobe-cell goretex-col">${wpCellHtml}</div>
              </div>
            `;
          })
          .join('');

        return `
          <div class="gear-zone-card wardrobe-zone-card">
            <div class="card-header" style="align-items:center;">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-size:1.35rem;">${zoneCfg.emoji}</span>
                <strong style="font-size:1rem;">${escapeHtml(zLoc.label)}</strong>
                <span class="status-badge status-neutral mono">${escapeHtml(countBadge)}</span>
              </div>
              <button class="m3-btn m3-btn-tonal m3-btn-compact" type="button" data-wardrobe-add-zone="${zoneCfg.id}">${escapeHtml(tr('wardrobe.addZoneItem', { item: zLoc.singular.toLowerCase() }, `+ Extra ${zoneCfg.singular.toLowerCase()}`))}</button>
            </div>
            <div class="wardrobe-matrix">
              <div class="wardrobe-matrix-head">
                <span>${escapeHtml(headSeasonTxt)}</span>
                <span>${escapeHtml(headRegTxt)}</span>
                <span>${escapeHtml(headWpTxt)}</span>
              </div>
              ${rowsHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    const extrasWrap = document.getElementById('wardrobe-extras-wrap');
    if (extrasWrap) {
      extrasWrap.innerHTML = WARDROBE_CONFIG.extrasGroups
        .map((grp) => {
          const grpTitle = i18nInst ? i18nInst.tExtraGroup(grp.id) : grp.title;
          const chipsHtml = grp.items
            .map((g) => {
              const owned = Boolean(wardrobe.extras[g.id]);
              const extraLabel = i18nInst ? i18nInst.tExtra(g.id) : g.label;
              return `
                <button class="m3-chip ${owned ? 'selected' : ''}" type="button" data-wardrobe-extra="${g.id}">
                  <span>${g.emoji}</span>
                  <span>${escapeHtml(extraLabel)}</span>
                  ${owned ? '<strong>✓</strong>' : ''}
                </button>
              `;
            })
            .join('');
          return `
            <div class="wardrobe-extras-group">
              <p class="card-subtitle" style="margin-bottom:8px; font-weight:700;">${escapeHtml(grpTitle)}</p>
              <div class="gear-toggle-grid">${chipsHtml}</div>
            </div>
          `;
        })
        .join('');
    }

    if (ctx.animate !== false) {
      getExpressive()?.animateContainerChildren(coverageWrap, '.coverage-season-card');
      getExpressive()?.animateContainerChildren(zonesWrap, '.gear-zone-card');
    }
  }

  function populateWardrobeItemDialog(item, isNew = false, defaultZone = 'jacket') {
    const zoneId = item?.zone || defaultZone || 'jacket';
    const zoneCfg = WARDROBE_CONFIG.zones.find((z) => z.id === zoneId) || WARDROBE_CONFIG.zones[0];

    document.getElementById('wardrobe-dialog-title').textContent = isNew
      ? tr('wardrobeDialog.titleAdd', {}, 'Nieuw kledingstuk toevoegen')
      : tr('wardrobeDialog.titleEdit', {}, 'Kledingstuk bewerken');
    document.getElementById('wardrobe-item-id').value = item?.id || '';
    document.getElementById('wardrobe-item-zone').value = zoneId;
    document.getElementById('wardrobe-item-label').value = item?.label || '';
    document.getElementById('wardrobe-item-season').value = item?.season || 'mid';
    document.getElementById('wardrobe-item-rain').value = item?.rainRating || 'none';
    document.getElementById('wardrobe-item-thermal').checked = Boolean(item?.removableThermal);
    document.getElementById('wardrobe-item-heated').checked = Boolean(item?.heated);
    document.getElementById('wardrobe-item-min-temp').value = item?.customMinTemp != null ? String(item.customMinTemp) : '';
    document.getElementById('wardrobe-item-max-temp').value = item?.customMaxTemp != null ? String(item.customMaxTemp) : '';

    document.getElementById('wrap-flag-thermal').hidden = !zoneCfg.canHaveRemovableThermal;
    document.getElementById('wrap-flag-heated').hidden = !zoneCfg.canBeHeated;
    document.getElementById('btn-wardrobe-item-delete').hidden = Boolean(isNew);
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderWardrobeView,
    populateWardrobeItemDialog,
  });
})(window);
