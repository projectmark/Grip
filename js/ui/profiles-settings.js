/* ==========================================================================
   Grip - Ride Or Die — Profiles & Settings Views
   ========================================================================== */

(function (global) {
  'use strict';

  const { APP_META, TRIP_RAIN_TOLERANCES } = global.GRIP.Config;
  const { getNormalizedWardrobe } = global.GRIP.WardrobeEngine;
  const {
    displayName,
    escapeHtml,
    fmtNum,
    getExpressive,
    getI18n,
    resolveThemeSettings,
    tr,
  } = global.GRIP.UICore;

  function renderProfilesView(ctx) {
    const { state, profile } = ctx;
    const i18nInst = getI18n();
    const activeBadgeTxt = tr('profiles.activeBadge', {}, 'Actief');
    const deleteBtnTxt = tr('profiles.deleteBtn', {}, 'Verwijder');
    const tolSelTxt = tr('profiles.tolSelected', {}, 'Gekozen');

    document.getElementById('profiles-list').innerHTML = state.profiles
      .map((p) => {
        const isActive = p.id === profile.id;
        const wpCount = (p.wardrobe?.items || []).filter((i) => i.rainRating === 'waterproof').length;
        const totalItems = (p.wardrobe?.items || []).length;
        return `
          <div class="profile-card ${isActive ? 'active' : ''}" data-select-profile="${escapeHtml(p.id)}">
            <div class="flex-row-between-start">
              <div>
                <strong>${escapeHtml(displayName(p.name))}</strong>
                <div class="text-xs text-muted">${escapeHtml(displayName(p.riderTag))}</div>
              </div>
              ${isActive ? `<span class="status-badge status-green">${escapeHtml(activeBadgeTxt)}</span>` : ''}
            </div>
            <div class="text-sm text-muted flex-col-xs">
              <div>🛣️ ${escapeHtml(p.route.origin.name)} → ${escapeHtml(p.route.destination.name)} (${p.route.morningTime} / ${p.route.eveningTime})</div>
              <div>🏍️ ${escapeHtml(displayName(p.garage.motorcycle.name))} (${fmtNum(p.garage.motorcycle.consumption, 1)} L/100km)</div>
              <div>🧥 ${escapeHtml(tr('profiles.itemsCount', { total: totalItems, wp: wpCount }, `${totalItems} kledingstukken (${wpCount} Gore-Tex)`))}</div>
            </div>
            ${
              state.profiles.length > 1
                ? `<div class="flex-end-row">
                     <button class="m3-btn m3-btn-text m3-btn-danger-text" type="button" data-delete-profile="${escapeHtml(p.id)}">${escapeHtml(deleteBtnTxt)}</button>
                   </div>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    const nameIn = document.getElementById('input-profile-name');
    const tagIn = document.getElementById('input-profile-tag');
    if (document.activeElement !== nameIn) nameIn.value = profile.name;
    if (document.activeElement !== tagIn) tagIn.value = profile.riderTag;

    const summaryEl = document.getElementById('profile-wardrobe-summary');
    if (summaryEl) {
      const w = getNormalizedWardrobe(profile);
      const totalCount = w.items.length;
      const wpCount = w.items.filter((i) => i.rainRating === 'waterproof').length;
      const regCount = totalCount - wpCount;
      const activeExtras = Object.values(w.extras).filter(Boolean).length;
      summaryEl.innerHTML = `
        <div class="gear-toggle-grid">
          <span class="status-badge status-neutral mono">${escapeHtml(tr('profiles.summaryItems', { count: totalCount }, `👕 ${totalCount} items totaal`))}</span>
          <span class="status-badge status-blue mono">${escapeHtml(tr('profiles.summaryWaterproof', { count: wpCount }, `💧 ${wpCount} waterdicht (Gore-Tex)`))}</span>
          <span class="status-badge status-neutral mono">${escapeHtml(tr('profiles.summaryRegular', { count: regCount }, `☀️ ${regCount} regulier`))}</span>
          <span class="status-badge status-neutral mono">${escapeHtml(tr('profiles.summaryExtras', { count: activeExtras }, `☔ ${activeExtras} extra lagen en opties`))}</span>
          <span class="status-badge status-neutral mono">${escapeHtml(tr('profiles.summaryBounds', { w: w.tempThresholds.winterMaxC, m: w.tempThresholds.midMaxC }, `🌡️ Winter < ${w.tempThresholds.winterMaxC}° · Mid ${w.tempThresholds.winterMaxC}–${w.tempThresholds.midMaxC}° · Zomer > ${w.tempThresholds.midMaxC}°`))}</span>
        </div>
      `;
    }

    const renderTolColumn = (containerId, direction, currentId) => {
      document.getElementById(containerId).innerHTML = Object.values(TRIP_RAIN_TOLERANCES)
        .map((tol) => {
          const active = currentId === tol.id;
          const tolLoc = i18nInst ? i18nInst.tTolerance(tol.id) : tol;
          return `
            <button class="tolerance-option ${active ? 'active' : ''}" type="button" data-trip-tolerance="${direction}:${tol.id}">
              <div class="flex-row-between">
                <strong class="text-md">${escapeHtml(tolLoc.label)}</strong>
                ${active ? `<span class="status-badge status-blue">${escapeHtml(tolSelTxt)}</span>` : ''}
              </div>
              <span class="text-xs text-muted tolerance-desc">${escapeHtml(tolLoc.desc)}</span>
            </button>
          `;
        })
        .join('');
    };

    renderTolColumn('morning-tolerance-list', 'morning', profile.preferences.morningRainTolerance);
    renderTolColumn('evening-tolerance-list', 'evening', profile.preferences.eveningRainTolerance);

    document.getElementById('slider-min-temp').value = String(profile.preferences.minTemp);
    document.getElementById('label-min-temp').textContent = `${profile.preferences.minTemp} °C`;
    document.getElementById('slider-max-gusts').value = String(profile.preferences.maxGusts);
    document.getElementById('label-max-gusts').textContent = `${profile.preferences.maxGusts} ${tr('cockpit.unitKmh', {}, 'km/u')}`;
    if (ctx.animate !== false) {
      getExpressive()?.animateContainerChildren(document.getElementById('profiles-list'), '.profile-card');
    }
  }

  function renderSettingsView(ctx) {
    const settings = ctx?.state?.settings || {};
    const resolved = resolveThemeSettings(settings);

    document.querySelectorAll('#settings-theme-pack-seg [data-theme-pack]').forEach((btn) => {
      const isActive = btn.dataset.themePack === resolved.themePack;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    document.querySelectorAll('#settings-theme-seg [data-theme-choice]').forEach((btn) => {
      const isActive = btn.dataset.themeChoice === resolved.theme;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const packHintEl = document.getElementById('settings-theme-pack-hint');
    if (packHintEl) {
      packHintEl.textContent =
        resolved.themePack === 'm3'
          ? tr(
              'settings.hintM3',
              {},
              'Material Design 3 gebruikt matte tonale vlakken met hoog contrast, strakke outlined/elevated kaarten en M3 shape-morphing zonder glows.'
            )
          : tr(
              'settings.hintDefault',
              {},
              'Standaard gebruikt gelaagd frosted glass, fijne 1px lichtranden en subtiele functionele glows op het dagverdict en je heen- en terugrit.'
            );
    }

    const lang = settings.language || (getI18n() ? getI18n().getLanguage() : 'nl');
    document.querySelectorAll('#settings-lang-seg [data-lang-choice]').forEach((btn) => {
      const isActive = btn.dataset.langChoice === lang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    const hideToggle = document.getElementById('toggle-hide-intermediate-scores');
    if (hideToggle) {
      hideToggle.checked = Boolean(settings.hideIntermediateScores);
    }
    const changelogBtn = document.getElementById('btn-settings-changelog');
    if (changelogBtn) {
      changelogBtn.textContent = tr(
        'settings.openChangelogBtn',
        { version: APP_META.version },
        `Changelog bekijken (v${APP_META.version})`
      );
    }
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderProfilesView,
    renderSettingsView,
  });
})(window);
