/* ==========================================================================
   Grip - Ride Or Die — Profiles & Settings Views
   ========================================================================== */

(function (global) {
  'use strict';

  const { CATPPUCCIN_ACCENTS, CATPPUCCIN_PALETTES, TRIP_RAIN_TOLERANCES } = global.GRIP.Config;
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
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div>
                <strong>${escapeHtml(displayName(p.name))}</strong>
                <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(displayName(p.riderTag))}</div>
              </div>
              ${isActive ? `<span class="status-badge status-green">${escapeHtml(activeBadgeTxt)}</span>` : ''}
            </div>
            <div style="font-size:0.8rem; color:var(--md-sys-color-on-surface-variant);">
              <div>🛣️ ${escapeHtml(p.route.origin.name)} → ${escapeHtml(p.route.destination.name)} (${p.route.morningTime} / ${p.route.eveningTime})</div>
              <div>🏍️ ${escapeHtml(displayName(p.garage.motorcycle.name))} (${fmtNum(p.garage.motorcycle.consumption, 1)} L/100km)</div>
              <div>🧥 ${escapeHtml(tr('profiles.itemsCount', { total: totalItems, wp: wpCount }, `${totalItems} kledingstukken (${wpCount} Gore-Tex)`))}</div>
            </div>
            ${
              state.profiles.length > 1
                ? `<div style="display:flex; justify-content:flex-end;">
                     <button class="m3-btn m3-btn-text" style="height:30px; font-size:0.78rem; color:var(--m3-status-red-main);" type="button" data-delete-profile="${escapeHtml(p.id)}">${escapeHtml(deleteBtnTxt)}</button>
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
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="font-size:0.88rem;">${escapeHtml(tolLoc.label)}</strong>
                ${active ? `<span class="status-badge status-blue">${escapeHtml(tolSelTxt)}</span>` : ''}
              </div>
              <span style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(tolLoc.desc)}</span>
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

    const catppuccinPanel = document.getElementById('settings-catppuccin-panel');
    if (catppuccinPanel) {
      catppuccinPanel.hidden = resolved.themePack !== 'catppuccin';
    }

    document.querySelectorAll('#settings-catppuccin-flavor-seg [data-catppuccin-flavor]').forEach((btn) => {
      const isActive = btn.dataset.catppuccinFlavor === resolved.catppuccinDarkFlavor;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const accentWrap = document.getElementById('settings-catppuccin-accents');
    if (accentWrap && CATPPUCCIN_ACCENTS && CATPPUCCIN_PALETTES) {
      const activePal = CATPPUCCIN_PALETTES[resolved.catppuccinFlavor] || CATPPUCCIN_PALETTES.mocha;
      accentWrap.innerHTML = CATPPUCCIN_ACCENTS.map((accent) => {
        const hex = activePal[accent.id] || activePal.mauve;
        const isActive = accent.id === resolved.catppuccinAccent;
        return `
          <button
            class="catppuccin-swatch-btn${isActive ? ' active' : ''}"
            type="button"
            role="radio"
            aria-checked="${isActive ? 'true' : 'false'}"
            data-catppuccin-accent="${escapeHtml(accent.id)}"
            title="${escapeHtml(`${accent.label} (${hex})`)}">
            <span class="catppuccin-swatch-dot" style="--swatch-color:${escapeHtml(hex)};" aria-hidden="true"></span>
            <span>${escapeHtml(accent.label)}</span>
          </button>`;
      }).join('');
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
  }

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    renderProfilesView,
    renderSettingsView,
  });
})(window);
