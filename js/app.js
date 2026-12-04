/* ==========================================================================
   Grip - Ride Or Die — Main Application Controller
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    COMMUTE_PRESETS,
    FUEL_CONFIG,
    UI_CONFIG,
    VALIDATION_BOUNDS,
    VEHICLE_PRESETS,
    WARDROBE_CONFIG,
    WARDROBE_PRESETS,
    createWardrobeFromPreset,
  } = global.GRIP.Config;
  const {
    computeVehicleFuelComparison,
    fetchFuelPrices,
    getEffectiveLiterPrices,
    peekCachedFuelPrices,
  } = global.GRIP.FuelService;
  const {
    combineDateAndTime,
    evaluateCommuteTrip,
    getTargetCommuteDate,
    rescoreCommuteTrip,
    shiftClockTime,
  } = global.GRIP.RouteEngine;
  const { scoreDay } = global.GRIP.ScoreEngine;
  const { store } = global.GRIP.State;
  const {
    applyTheme,
    escapeHtml,
    injectStaticIcons,
    populateWardrobeItemDialog,
    renderCockpit,
    renderGarageView,
    renderGlobalChrome,
    renderGuideView,
    renderProfilesView,
    renderRouteView,
    renderSettingsView,
    renderSimpleMode,
    renderWardrobeView,
    syncStaticBoundsFromConfig,
    toggleFuelSeries,
  } = global.GRIP.UIRenderer;
  const {
    clearAllApiCaches,
    detectCurrentCity,
    fetchPointForecast,
    pruneStaleWeatherCache,
    searchDutchCities,
  } = global.GRIP.WeatherService;
  const I18n = global.GRIP.I18n;
  const M3Expressive = global.GRIP.M3Expressive;
  const tr = (keyPath, params, fallback) => (I18n ? I18n.t(keyPath, params) : fallback ?? keyPath);
  const displayName = (rawName) => (I18n ? I18n.tBuiltInName(rawName) : String(rawName || ''));

const VIEW_NAMES = ['cockpit', 'route', 'wardrobe', 'garage', 'profiles', 'settings', 'guide'];
const dirtyViews = new Set();

let activeTripTab = 'morning';
let activeGuideCategory = 'all';
let activeChangelogType = 'all';
let guideSearchQuery = '';
let latestContext = null;
let refreshTimer = null;
let refreshSeq = 0;
let snackbarTimer = null;
let snackbarListenersBound = false;
let snackbarInteracting = false;
let lastSimpleTriggerEl = null;

function hideSnackbar(el) {
  if (!el) return;
  M3Expressive?.animateSnackbar(el, false);
  if ('popover' in HTMLElement.prototype) {
    try {
      if (el.matches(':popover-open')) el.hidePopover();
    } catch {
      // Ignore if already closed
    }
  }
  el.classList.remove('show');
}

function scheduleSnackbarAutoHide(el) {
  clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(() => {
    if (snackbarInteracting || el.matches(':focus-within')) return;
    hideSnackbar(el);
  }, UI_CONFIG.snackbarDurationMs);
}

function showSnackbar(message) {
  const el = document.getElementById('m3-snackbar');
  if (!el) return;
  if (!snackbarListenersBound) {
    snackbarListenersBound = true;
    const pause = () => {
      snackbarInteracting = true;
      clearTimeout(snackbarTimer);
    };
    const resume = () => {
      snackbarInteracting = false;
      const isOpen =
        el.classList.contains('show') ||
        ('popover' in HTMLElement.prototype && el.matches(':popover-open'));
      if (isOpen) {
        scheduleSnackbarAutoHide(el);
      }
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!el.matches(':focus-within')) resume();
      });
    });
    el.addEventListener('toggle', (e) => {
      if (e.newState === 'closed') {
        clearTimeout(snackbarTimer);
        el.classList.remove('show');
      }
    });
    document.getElementById('btn-snackbar-close')?.addEventListener('click', () => {
      if (!('popover' in HTMLElement.prototype)) hideSnackbar(el);
    });
  }

  const textEl = document.getElementById('m3-snackbar-text');
  if (textEl) {
    textEl.textContent = message;
  } else {
    el.textContent = message;
  }

  if ('popover' in HTMLElement.prototype) {
    try {
      if (!el.matches(':popover-open')) el.showPopover();
    } catch {
      // Fallback to class toggle if popover cannot open
    }
  }
  el.classList.add('show');
  M3Expressive?.animateSnackbar(el, true);
  scheduleSnackbarAutoHide(el);
}

function renderViewByName(viewName, ctx = latestContext) {
  if (!ctx) return;
  dirtyViews.delete(viewName);
  switch (viewName) {
    case 'cockpit':
      renderCockpit(ctx);
      break;
    case 'route':
      renderRouteView(ctx);
      break;
    case 'wardrobe':
      renderWardrobeView(ctx);
      break;
    case 'garage':
      renderGarageView(ctx);
      break;
    case 'profiles':
      renderProfilesView(ctx);
      break;
    case 'settings':
      renderSettingsView(ctx);
      break;
    case 'guide':
      renderGuideView(ctx, {
        category: activeGuideCategory,
        query: guideSearchQuery,
        changelogType: activeChangelogType,
      });
      break;
    default:
      break;
  }
}

function setActiveView(viewName) {
  const prevView = store.state.settings.activeView;
  const isChanged = viewName !== prevView;

  store.updateSettings({ activeView: viewName });
  if (latestContext && dirtyViews.has(viewName)) {
    renderViewByName(viewName, { ...latestContext, animate: false });
  }
  syncViewUI();

  if (isChanged) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    M3Expressive?.animateNavSwitch(viewName);
    const activePanel = document.querySelector(`.view-panel[data-view="${viewName}"]`);
    M3Expressive?.animateViewEntrance(activePanel);
    const heading = activePanel?.querySelector('h2[tabindex="-1"], h3[tabindex="-1"]');
    heading?.focus({ preventScroll: true });
  }
}

function syncViewUI() {
  const { activeView, dayMode, simpleMode } = store.state.settings;

  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.view === activeView);
  });
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    const isActive = btn.dataset.nav === activeView;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  document.querySelectorAll('[data-day-mode]').forEach((btn) => {
    const isActive = btn.dataset.dayMode === dayMode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  const isSimple = Boolean(simpleMode);
  document.body.classList.toggle('mode-simple', isSimple);
  const simpleOverlay = document.getElementById('simple-overlay');
  if (simpleOverlay) simpleOverlay.hidden = !isSimple;
  const appShell = document.querySelector('.app-shell');
  const mobileNav = document.getElementById('mobile-nav');
  if (appShell) appShell.inert = isSimple;
  if (mobileNav) mobileNav.inert = isSimple;
}

function switchLanguage(nextLang, showToast = true) {
  const normalized = I18n ? I18n.setLanguage(nextLang) : nextLang;
  store.updateSettings({ language: normalized });
  I18n?.applyStaticTranslations();
  syncStaticBoundsFromConfig();

  if (latestContext) {
    recalculateScoresWithoutRefetch(false);
  } else {
    document.querySelectorAll('#settings-lang-seg [data-lang-choice]').forEach((btn) => {
      const isActive = btn.dataset.langChoice === normalized;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  if (showToast) {
    showSnackbar(tr('msg.langChanged', {}, 'Taal ingesteld op Nederlands'));
  }
}

function handleHashNavigation() {
  const hash = window.location.hash.toLowerCase();
  const isSimple = hash.includes('simple') || hash.includes('widget');
  const isFullscreen = hash.includes('fullscreen');
  if (isSimple !== store.state.settings.simpleMode || isFullscreen !== store.state.settings.fullscreenMode) {
    store.updateSettings({ simpleMode: isSimple, fullscreenMode: isFullscreen });
    if (isSimple && latestContext) {
      renderSimpleMode(latestContext);
    }
    syncViewUI();
  }
}

async function refreshAll(forceRefresh = false, animate = true) {
  const reqId = ++refreshSeq;
  const refreshBtn = document.getElementById('btn-refresh-all');
  refreshBtn?.classList.add('is-spinning');

  const profile = store.getActiveProfile();
  const { dayMode } = store.state.settings;
  const { fuelSettings } = store.state;
  const targetDate = getTargetCommuteDate(dayMode, profile.route.workdays);

  const morningDeparture = combineDateAndTime(targetDate, profile.route.morningTime);
  const eveningDeparture = combineDateAndTime(targetDate, profile.route.eveningTime);

  let settledFuel = null;
  const fuelPromise = fetchFuelPrices(forceRefresh)
    .then((data) => {
      settledFuel = data;
      return data;
    })
    .catch(() => null);

  try {
    const [originForecast, morningTrip, eveningTrip] = await Promise.all([
      fetchPointForecast(profile.route.origin.lat, profile.route.origin.lon, { slim: false, forceRefresh }),
      evaluateCommuteTrip({
        direction: 'morning',
        origin: profile.route.origin,
        destination: profile.route.destination,
        departureDate: morningDeparture,
        profile,
        forceRefresh,
      }),
      evaluateCommuteTrip({
        direction: 'evening',
        origin: profile.route.destination,
        destination: profile.route.origin,
        departureDate: eveningDeparture,
        profile,
        forceRefresh,
      }),
    ]);

    if (reqId !== refreshSeq) return;

    applyTheme(store.state.settings);

    const initialFuelData = settledFuel || peekCachedFuelPrices();
    const dayScore = scoreDay(morningTrip, eveningTrip, profile);
    const effectivePrices = getEffectiveLiterPrices(initialFuelData, fuelSettings);
    const fuelComparison = computeVehicleFuelComparison(
      profile,
      effectivePrices,
      morningTrip.distanceKm || FUEL_CONFIG.defaultOneWayKm,
      fuelSettings
    );

    latestContext = {
      state: store.state,
      profile,
      dayMode,
      targetDate,
      originForecast,
      dayScore,
      fuelData: initialFuelData,
      effectivePrices,
      fuelComparison,
      fuelSettings,
      activeTripTab,
      animate,
    };

    renderAllViews();

    if (!settledFuel) {
      fuelPromise.then((liveFuel) => {
        if (!liveFuel || reqId !== refreshSeq || !latestContext) return;
        const activeProf = store.getActiveProfile();
        const curFuelSettings = store.state.fuelSettings;
        const nextPrices = getEffectiveLiterPrices(liveFuel, curFuelSettings);
        const nextComp = computeVehicleFuelComparison(
          activeProf,
          nextPrices,
          latestContext.dayScore.morningTrip.distanceKm || FUEL_CONFIG.defaultOneWayKm,
          curFuelSettings
        );
        latestContext = {
          ...latestContext,
          fuelData: liveFuel,
          effectivePrices: nextPrices,
          fuelComparison: nextComp,
          animate: false,
        };
        dirtyViews.add('guide');
        const activeView = store.state.settings.activeView || 'cockpit';
        if (activeView === 'garage') {
          renderGarageView(latestContext);
        } else {
          dirtyViews.add('garage');
        }
        if (activeView === 'cockpit') {
          renderCockpit(latestContext);
        } else {
          dirtyViews.add('cockpit');
        }
        if (store.state.settings.simpleMode) {
          renderSimpleMode(latestContext);
        }
      });
    }
  } catch (err) {
    console.error(tr('msg.loadError', {}, 'Fout tijdens laden van Grip-data:'), err);
    showSnackbar(tr('msg.liveError', { err: err.message }, `Kon niet alle live data laden: ${err.message}`));
  } finally {
    if (reqId === refreshSeq) {
      refreshBtn?.classList.remove('is-spinning');
    }
  }
}

function renderAllViews() {
  if (!latestContext) return;
  VIEW_NAMES.forEach((v) => dirtyViews.add(v));
  renderGlobalChrome(latestContext);
  const activeView = store.state.settings.activeView || 'cockpit';
  renderViewByName(activeView, latestContext);
  if (store.state.settings.simpleMode) {
    renderSimpleMode(latestContext);
  }
}

function scheduleRefresh(delayMs = 250, animate = true) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => refreshAll(false, animate), delayMs);
}

function bindCityAutocomplete(inputId, dropdownId, onSelect) {
  const input = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);
  let debounce = null;

  let currentResults = [];
  let activeIndex = -1;

  const setExpanded = (expanded) => {
    input.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (!expanded) input.removeAttribute('aria-activedescendant');
  };

  const closeList = () => {
    dropdown.classList.remove('open');
    activeIndex = -1;
    setExpanded(false);
  };

  const highlightOption = (nextIdx) => {
    const opts = dropdown.querySelectorAll('.city-option');
    if (!opts.length) {
      activeIndex = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    activeIndex = ((nextIdx % opts.length) + opts.length) % opts.length;
    opts.forEach((opt, i) => {
      const isSel = i === activeIndex;
      opt.classList.toggle('active-option', isSel);
      opt.setAttribute('aria-selected', isSel ? 'true' : 'false');
    });
    const activeEl = opts[activeIndex];
    if (activeEl) {
      input.setAttribute('aria-activedescendant', activeEl.id);
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  };

  const selectCity = (city) => {
    input.value = city.name;
    closeList();
    onSelect({ name: city.name, lat: city.lat, lon: city.lon });
  };

  const openList = async (query) => {
    const results = await searchDutchCities(query);
    currentResults = results;
    activeIndex = -1;
    if (!results.length) {
      closeList();
      return;
    }
    dropdown.innerHTML = results
      .map(
        (c, idx) => `
        <button class="city-option" id="${dropdownId}-opt-${idx}" role="option" aria-selected="false" type="button" data-city-idx="${idx}">
          <strong>${escapeHtml(c.name)}</strong>
          <span class="text-xs text-muted">${escapeHtml(c.province)}</span>
        </button>`
      )
      .join('');
    dropdown.classList.add('open');
    setExpanded(true);

    dropdown.querySelectorAll('.city-option').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const city = results[Number(btn.dataset.cityIdx)];
        if (city) selectCity(city);
      });
    });
  };

  input.addEventListener('focus', () => openList(input.value));
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => openList(input.value), 180);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && currentResults.length > 0) {
      e.preventDefault();
      if (!dropdown.classList.contains('open')) {
        dropdown.classList.add('open');
        setExpanded(true);
      }
      highlightOption(activeIndex + 1);
      return;
    }
    if (e.key === 'ArrowUp' && currentResults.length > 0) {
      e.preventDefault();
      highlightOption(activeIndex <= 0 ? currentResults.length - 1 : activeIndex - 1);
      return;
    }
    if (e.key === 'Escape' && dropdown.classList.contains('open')) {
      e.preventDefault();
      closeList();
      return;
    }
    if (e.key === 'Enter' && currentResults.length > 0) {
      e.preventDefault();
      const city = currentResults[activeIndex >= 0 ? activeIndex : 0];
      if (city) selectCity(city);
    }
  });
  input.addEventListener('blur', () => {
    setTimeout(closeList, 150);
  });
}

function setupEventListeners() {
  // Navigation
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetView = btn.dataset.nav;
      const alreadyActive = store.state.settings.activeView === targetView;
      if (targetView === 'guide') {
        activeGuideCategory = 'all';
        dirtyViews.add('guide');
      }
      setActiveView(targetView);
      if (alreadyActive) {
        if (targetView === 'guide' && latestContext) {
          renderGuideView(latestContext, {
            category: activeGuideCategory,
            query: guideSearchQuery,
            changelogType: activeChangelogType,
            animate: false,
          });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
  document.getElementById('brand-home-btn').addEventListener('click', () => setActiveView('cockpit'));
  document.getElementById('mobile-brand-home-btn')?.addEventListener('click', () => setActiveView('cockpit'));
  document.getElementById('btn-goto-route').addEventListener('click', () => setActiveView('route'));
  document.getElementById('btn-edit-gear').addEventListener('click', () => setActiveView('wardrobe'));
  document.getElementById('btn-profiles-open-wardrobe').addEventListener('click', () => setActiveView('wardrobe'));
  document.getElementById('btn-goto-garage').addEventListener('click', () => setActiveView('garage'));
  document.getElementById('top-profile-pill').addEventListener('click', () => setActiveView('profiles'));

  // Cockpit interactieve uitwijk-tip en garage-link
  document.getElementById('view-cockpit')?.addEventListener('click', (e) => {
    const altBtn = e.target.closest('[data-cockpit-apply-alt]');
    if (altBtn) {
      const [dir, shiftRaw] = altBtn.dataset.cockpitApplyAlt.split(':');
      const shift = Number(shiftRaw);
      if (!shift) return;
      const timeKey = dir === 'evening' ? 'eveningTime' : 'morningTime';
      store.updateActiveProfile((p) => {
        p.route[timeKey] = shiftClockTime(p.route[timeKey], shift);
      });
      const dirLabel = dir === 'evening' ? tr('cockpit.dirEvening', {}, 'Terugrit') : tr('cockpit.dirMorning', {}, 'Heenrit');
      const shiftStr = `${shift > 0 ? '+' : ''}${shift}`;
      showSnackbar(tr('msg.timeShifted', { dir: dirLabel, shift: shiftStr }, `${dirLabel} vertrektijd aangepast (${shiftStr} min)`));
      recalculateScoresWithoutRefetch(false);
      return;
    }
    if (e.target.closest('[data-cockpit-goto-garage]')) {
      setActiveView('garage');
    }
  });

  // Language toggle (Settings view)
  document.getElementById('settings-lang-seg')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lang-choice]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const next = btn.dataset.langChoice;
    const cur = I18n ? I18n.getLanguage() : store.state.settings.language;
    if (next && next !== cur) {
      switchLanguage(next, true);
    }
  });

  // Day mode toggle
  document.querySelectorAll('[data-day-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      M3Expressive?.animateStatePulse(btn);
      store.updateSettings({ dayMode: btn.dataset.dayMode });
      syncViewUI();
      scheduleRefresh(20);
    });
  });

  // Settings view: theme pack (Default / Material Design 3), light/dark mode & hide intermediate scores
  const syncThemeAndSettingsView = () => {
    applyTheme(store.state.settings);
    if (latestContext) latestContext.state = store.state;
    renderSettingsView(latestContext || { state: store.state });
  };

  document.getElementById('settings-theme-pack-seg')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-pack]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const nextPack = btn.dataset.themePack;
    store.updateSettings({ themePack: nextPack });
    syncThemeAndSettingsView();
    const packLabel =
      nextPack === 'm3'
        ? tr('settings.packM3', {}, 'Material Design 3')
        : tr('settings.packDefault', {}, 'Standaard');
    showSnackbar(tr('msg.themePackChanged', { pack: packLabel }, `Themastijl: ${packLabel}`));
  });

  document.getElementById('settings-theme-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-choice]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const next = btn.dataset.themeChoice;
    store.updateSettings({ theme: next });
    syncThemeAndSettingsView();
    const themeName =
      next === 'auto'
        ? tr('msg.themeAutoName', {}, 'Automatisch (systeem)')
        : next === 'dark'
          ? tr('msg.themeDarkName', {}, 'Donker')
          : tr('msg.themeLightName', {}, 'Licht');
    showSnackbar(tr('msg.themeChanged', { theme: themeName }, `Thema: ${themeName}`));
  });

  window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener('change', () => {
    if (store.state.settings.theme === 'auto') {
      syncThemeAndSettingsView();
    }
  });

  document.getElementById('toggle-hide-intermediate-scores').addEventListener('change', (e) => {
    store.updateSettings({ hideIntermediateScores: Boolean(e.target.checked) });
    if (latestContext) {
      latestContext.state = store.state;
      latestContext.animate = false;
      renderAllViews();
    }
    showSnackbar(
      e.target.checked
        ? tr('msg.scoresHidden', {}, 'Alleen eindscore zichtbaar')
        : tr('msg.scoresVisible', {}, 'Volledig puntensysteem zichtbaar')
    );
  });

  document.getElementById('btn-settings-profiles').addEventListener('click', () => setActiveView('profiles'));

  document.getElementById('btn-clear-cache').addEventListener('click', () => {
    clearAllApiCaches();
    showSnackbar(tr('msg.cacheCleared', {}, 'Cache gewist — verse gegevens worden opgehaald...'));
    refreshAll(true, true);
  });

  document.getElementById('btn-reset-defaults').addEventListener('click', () => {
    clearAllApiCaches();
    const nextState = store.resetToDefaults();
    I18n?.setLanguage(nextState.settings.language);
    I18n?.applyStaticTranslations();
    syncStaticBoundsFromConfig();
    applyTheme(nextState.settings);
    renderSettingsView({ state: nextState });
    syncViewUI();
    showSnackbar(tr('msg.resetDone', {}, 'Standaardwaarden hersteld (anoniem profiel)'));
    refreshAll(true, true);
  });

  // Refresh button
  document.getElementById('btn-refresh-all').addEventListener('click', () => {
    showSnackbar(tr('msg.refreshing', {}, 'Live KNMI-, route- en CBS-data verversen...'));
    refreshAll(true, true);
  });

  // Simple mode toggles
  const enterSimple = () => {
    lastSimpleTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    window.location.hash = '#simple';
    store.updateSettings({ simpleMode: true });
    if (latestContext) renderSimpleMode(latestContext);
    syncViewUI();
    document.getElementById('simple-overlay')?.focus({ preventScroll: true });
  };
  const exitSimple = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    store.updateSettings({ simpleMode: false, fullscreenMode: false });
    syncViewUI();
    if (lastSimpleTriggerEl?.isConnected) {
      lastSimpleTriggerEl.focus({ preventScroll: true });
    }
    lastSimpleTriggerEl = null;
  };
  document.getElementById('btn-simple-rail').addEventListener('click', enterSimple);
  document.getElementById('btn-simple-top').addEventListener('click', enterSimple);
  document.getElementById('btn-settings-simple').addEventListener('click', enterSimple);
  document.getElementById('btn-exit-simple').addEventListener('click', exitSimple);
  document.getElementById('btn-simple-day-toggle').addEventListener('click', () => {
    const next = store.state.settings.dayMode === 'today' ? 'next_workday' : 'today';
    store.updateSettings({ dayMode: next });
    syncViewUI();
    scheduleRefresh(20);
  });

  // Uitleg & Documentatie pagina (vervangt voormalige modal)
  const openGuidePage = (category = 'all') => {
    activeGuideCategory = category;
    const alreadyGuide = store.state.settings.activeView === 'guide';
    dirtyViews.add('guide');
    setActiveView('guide');
    if (alreadyGuide && latestContext) {
      renderGuideView(latestContext, {
        category: activeGuideCategory,
        query: guideSearchQuery,
        changelogType: activeChangelogType,
        animate: false,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  document.getElementById('btn-open-breakdown').addEventListener('click', () => openGuidePage('breakdown'));
  document.getElementById('btn-settings-score-info').addEventListener('click', () => openGuidePage('point_system'));
  document.getElementById('btn-settings-changelog')?.addEventListener('click', () => openGuidePage('changelog'));
  const scoreRingWrap = document.getElementById('hero-score-ring-wrap');
  scoreRingWrap?.addEventListener('click', () => openGuidePage('breakdown'));
  scoreRingWrap?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openGuidePage('breakdown');
    }
  });

  const guideSearchInput = document.getElementById('input-guide-search');
  guideSearchInput?.addEventListener('input', (e) => {
    guideSearchQuery = e.target.value;
    if (latestContext) {
      renderGuideView(latestContext, {
        category: activeGuideCategory,
        query: guideSearchQuery,
        changelogType: activeChangelogType,
        animate: false,
      });
    }
  });
  document.getElementById('btn-guide-search-clear')?.addEventListener('click', () => {
    guideSearchQuery = '';
    if (guideSearchInput) {
      guideSearchInput.value = '';
      guideSearchInput.focus();
    }
    if (latestContext) {
      renderGuideView(latestContext, {
        category: activeGuideCategory,
        query: guideSearchQuery,
        changelogType: activeChangelogType,
      });
    }
  });
  const guideCatBar = document.getElementById('guide-category-bar');
  guideCatBar?.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-guide-category]');
    if (!tabBtn) return;
    M3Expressive?.animateStatePulse(tabBtn);
    activeGuideCategory = tabBtn.dataset.guideCategory;
    if (latestContext) {
      renderGuideView(latestContext, {
        category: activeGuideCategory,
        query: guideSearchQuery,
        changelogType: activeChangelogType,
      });
    }
  });
  guideCatBar?.addEventListener('keydown', (e) => {
    const tabs = Array.from(guideCatBar.querySelectorAll('[role="tab"]'));
    const idx = tabs.indexOf(document.activeElement);
    if (idx === -1 || !tabs.length) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx !== -1) {
      e.preventDefault();
      tabs[nextIdx].focus();
      tabs[nextIdx].click();
    }
  });
  document.getElementById('guide-content')?.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-guide-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.guideAction;
    if (action === 'reset-search') {
      guideSearchQuery = '';
      activeGuideCategory = 'all';
      activeChangelogType = 'all';
      if (guideSearchInput) guideSearchInput.value = '';
      if (latestContext) {
        renderGuideView(latestContext, {
          category: activeGuideCategory,
          query: guideSearchQuery,
          changelogType: activeChangelogType,
        });
      }
    } else if (action === 'changelog-type') {
      const nextType = actionEl.dataset.changelogType || 'all';
      activeChangelogType = nextType !== 'all' && activeChangelogType === nextType ? 'all' : nextType;
      if (latestContext) {
        renderGuideView(latestContext, {
          category: activeGuideCategory,
          query: guideSearchQuery,
          changelogType: activeChangelogType,
          animate: false,
        });
      }
    } else if (action === 'refresh') {
      showSnackbar(tr('msg.refreshing', {}, 'Live KNMI-, route- en CBS-data verversen...'));
      refreshAll(true, true);
    }
  });

  // Route view: City autocomplete & GPS & swap & times
  bindCityAutocomplete('input-origin', 'dropdown-origin', (city) => {
    store.updateActiveProfile((p) => {
      p.route.origin = city;
    });
    scheduleRefresh(50);
  });
  bindCityAutocomplete('input-destination', 'dropdown-destination', (city) => {
    store.updateActiveProfile((p) => {
      p.route.destination = city;
    });
    scheduleRefresh(50);
  });

  document.getElementById('btn-gps-origin').addEventListener('click', async () => {
    try {
      showSnackbar(tr('msg.gpsFetching', {}, 'GPS-locatie ophalen...'));
      const city = await detectCurrentCity();
      store.updateActiveProfile((p) => {
        p.route.origin = city;
      });
      showSnackbar(tr('msg.gpsSet', { city: city.name }, `Vertrekpunt ingesteld op ${city.name}`));
      scheduleRefresh(20);
    } catch (err) {
      showSnackbar(tr('msg.gpsError', { err: err.message }, `GPS niet beschikbaar: ${err.message}`));
    }
  });

  const swapActiveRoute = () => {
    store.updateActiveProfile((p) => {
      const tmp = p.route.origin;
      p.route.origin = p.route.destination;
      p.route.destination = tmp;
    });
    const updated = store.getActiveProfile();
    showSnackbar(
      tr(
        'msg.routeSwapped',
        { origin: updated.route.origin.name, dest: updated.route.destination.name },
        `Route omgedraaid: ${updated.route.origin.name} → ${updated.route.destination.name}`
      )
    );
    scheduleRefresh(20);
  };

  document.getElementById('btn-swap-route').addEventListener('click', swapActiveRoute);
  document.getElementById('btn-swap-top')?.addEventListener('click', (e) => {
    M3Expressive?.animateStatePulse(e.currentTarget);
    swapActiveRoute();
  });

  document.getElementById('route-preset-select').addEventListener('change', (e) => {
    const preset = COMMUTE_PRESETS.find((c) => c.id === e.target.value);
    if (!preset) return;
    store.updateActiveProfile((p) => {
      p.route.origin = { name: preset.from.name, lat: preset.from.lat, lon: preset.from.lon };
      p.route.destination = { name: preset.to.name, lat: preset.to.lat, lon: preset.to.lon };
    });
    e.target.value = '';
    scheduleRefresh(20);
  });

  document.getElementById('input-morning-time').addEventListener('change', (e) => {
    if (!e.target.value) return;
    store.updateActiveProfile((p) => {
      p.route.morningTime = e.target.value;
    });
    recalculateScoresWithoutRefetch(false);
  });

  document.getElementById('input-evening-time').addEventListener('change', (e) => {
    if (!e.target.value) return;
    store.updateActiveProfile((p) => {
      p.route.eveningTime = e.target.value;
    });
    recalculateScoresWithoutRefetch(false);
  });

  document.getElementById('workdays-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-workday]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const dayNum = Number(btn.dataset.workday);
    store.updateActiveProfile((p) => {
      const exists = p.route.workdays.includes(dayNum);
      if (exists && p.route.workdays.length > 1) {
        p.route.workdays = p.route.workdays.filter((d) => d !== dayNum);
      } else if (!exists) {
        p.route.workdays.push(dayNum);
      }
    });
    scheduleRefresh(50);
  });

  document.getElementById('trip-direction-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-trip-tab]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    activeTripTab = btn.dataset.tripTab;
    if (latestContext) {
      latestContext.activeTripTab = activeTripTab;
      renderRouteView(latestContext);
    }
  });

  document.getElementById('route-alternatives-row').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-alt-shift]');
    if (!chip) return;
    const shift = Number(chip.dataset.altShift);
    if (shift === 0) return;
    const timeKey = activeTripTab === 'evening' ? 'eveningTime' : 'morningTime';
    store.updateActiveProfile((p) => {
      p.route[timeKey] = shiftClockTime(p.route[timeKey], shift);
    });
    const shiftStr = `${shift > 0 ? '+' : ''}${shift}`;
    showSnackbar(tr('msg.altTimeShifted', { shift: shiftStr }, `Vertrektijd aangepast (${shiftStr} min)`));
    recalculateScoresWithoutRefetch(false);
  });

  // Garage & Fuel view listeners
  const recalcFuelOnly = (animate = false) => {
    if (!latestContext) return;
    const profile = store.getActiveProfile();
    const { fuelSettings } = store.state;
    const effectivePrices = getEffectiveLiterPrices(latestContext.fuelData, fuelSettings);
    const fuelComparison = computeVehicleFuelComparison(
      profile,
      effectivePrices,
      latestContext.dayScore.morningTrip.distanceKm || FUEL_CONFIG.defaultOneWayKm,
      fuelSettings
    );
    latestContext.profile = profile;
    latestContext.fuelSettings = fuelSettings;
    latestContext.effectivePrices = effectivePrices;
    latestContext.fuelComparison = fuelComparison;
    latestContext.animate = animate;
    renderGlobalChrome(latestContext);
    renderGarageView(latestContext);
    if (store.state.settings.activeView === 'cockpit') {
      renderCockpit({ ...latestContext, animate: false });
    } else {
      dirtyViews.add('cockpit');
    }
  };

  document.getElementById('pump-mode-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pump-mode]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    store.updateFuelSettings({ pumpMode: btn.dataset.pumpMode });
    recalcFuelOnly(true);
  });

  document.getElementById('pump-mode-controls').addEventListener('input', (e) => {
    if (e.target.id === 'slider-unmanned-discount') {
      store.updateFuelSettings({ unmannedDiscount: Number(e.target.value) });
      recalcFuelOnly(false);
    } else if (e.target.id === 'input-manual-e95') {
      store.updateFuelSettings({ manualPrices: { euro95: Number(e.target.value) || FUEL_CONFIG.manualDefaults.euro95 } });
      recalcFuelOnly(false);
    } else if (e.target.id === 'input-manual-e98') {
      store.updateFuelSettings({ manualPrices: { super98: Number(e.target.value) || FUEL_CONFIG.manualDefaults.super98 } });
      recalcFuelOnly(false);
    } else if (e.target.id === 'input-manual-diesel') {
      store.updateFuelSettings({ manualPrices: { diesel: Number(e.target.value) || FUEL_CONFIG.manualDefaults.diesel } });
      recalcFuelOnly(false);
    }
  });

  const handleVehicleContainerEvent = (e) => {
    const presetSel = e.target.closest('[data-vehicle-preset]');
    if (presetSel) {
      const kind = presetSel.dataset.vehiclePreset;
      const list = kind === 'motorcycle' ? VEHICLE_PRESETS.motorcycles : VEHICLE_PRESETS.cars;
      const found = list.find((v) => v.id === presetSel.value);
      if (found) {
        store.updateActiveProfile((p) => {
          p.garage[kind] = {
            presetId: found.id,
            name: found.name,
            consumption: found.consumption,
            tankLiters: found.tankLiters,
            fuelType: found.fuelType,
          };
        });
        recalcFuelOnly();
      }
      return;
    }

    const fieldEl = e.target.closest('[data-vehicle-field]');
    if (fieldEl) {
      const [kind, field] = fieldEl.dataset.vehicleField.split(':');
      store.updateActiveProfile((p) => {
        p.garage[kind].presetId = 'custom';
        p.garage[kind][field] =
          field === 'consumption' || field === 'tankLiters' ? Number(fieldEl.value) : fieldEl.value;
      });
      recalcFuelOnly();
    }
  };

  document.getElementById('garage-moto-card').addEventListener('change', handleVehicleContainerEvent);
  document.getElementById('garage-car-card').addEventListener('change', handleVehicleContainerEvent);

  document.getElementById('slider-workdays-week').addEventListener('input', (e) => {
    store.updateFuelSettings({ workdaysPerWeek: Number(e.target.value) });
    recalcFuelOnly();
  });

  document.getElementById('slider-moto-share').addEventListener('input', (e) => {
    store.updateFuelSettings({ motoSharePercent: Number(e.target.value) });
    recalcFuelOnly();
  });

  document.getElementById('fuel-range-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fuel-range]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    store.updateFuelSettings({ chartRange: Number(btn.dataset.fuelRange) });
    recalcFuelOnly(true);
  });

  document.getElementById('fuel-trend-chart').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fuel-series]');
    if (!btn) return;
    if (toggleFuelSeries(btn.dataset.fuelSeries)) {
      recalcFuelOnly(false);
    }
  });

  // Profiles, Gear & Backup listeners
  document.getElementById('profiles-list').addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-profile]');
    if (delBtn) {
      e.stopPropagation();
      const ok = store.deleteProfile(delBtn.dataset.deleteProfile);
      if (ok) {
        showSnackbar(tr('msg.profileDeleted', {}, 'Profiel verwijderd'));
        scheduleRefresh(20);
      }
      return;
    }
    const card = e.target.closest('[data-select-profile]');
    if (card) {
      store.setActiveProfile(card.dataset.selectProfile);
      showSnackbar(tr('msg.profileActivated', { name: displayName(store.getActiveProfile().name) }, `Profiel geactiveerd: ${store.getActiveProfile().name}`));
      scheduleRefresh(20);
    }
  });

  document.getElementById('btn-new-profile').addEventListener('click', () => {
    const count = store.state.profiles.length + 1;
    store.createProfile(`Motorprofiel ${count}`, true);
    showSnackbar(tr('msg.profileCreated', {}, 'Nieuw persoonlijk profiel aangemaakt'));
    scheduleRefresh(20);
  });

  document.getElementById('input-profile-name').addEventListener('input', (e) => {
    store.updateActiveProfile((p) => {
      p.name = e.target.value || UI_CONFIG.defaultProfileName;
    });
    if (latestContext) {
      latestContext.profile = store.getActiveProfile();
      document.getElementById('top-profile-name').textContent = displayName(latestContext.profile.name);
      dirtyViews.add('cockpit');
      renderProfilesView(latestContext);
    }
  });

  document.getElementById('input-profile-tag').addEventListener('input', (e) => {
    store.updateActiveProfile((p) => {
      p.riderTag = e.target.value;
    });
    if (latestContext) {
      latestContext.profile = store.getActiveProfile();
      renderProfilesView(latestContext);
    }
  });

  // Wardrobe (Kledingkast 3.0) listeners
  const syncWardrobeImmediate = () => {
    if (latestContext?.dayScore?.morningTrip?._routeGeo) {
      recalculateScoresWithoutRefetch(false);
    } else {
      renderWardrobeView({ profile: store.getActiveProfile() });
      recalculateScoresWithoutRefetch(false);
    }
  };

  const wardrobeDialog = document.getElementById('wardrobe-item-dialog');
  const openWardrobeDialog = (item, isNew, defaultZone = 'jacket') => {
    populateWardrobeItemDialog(item, isNew, defaultZone);
    wardrobeDialog.showModal();
    M3Expressive?.animateModalOpen(wardrobeDialog);
  };

  document.getElementById('wardrobe-presets-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wardrobe-preset]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const presetId = btn.dataset.wardrobePreset;
    const preset = WARDROBE_PRESETS[presetId];
    if (!preset) return;
    store.updateActiveProfile((p) => {
      p.wardrobe = createWardrobeFromPreset(presetId, p.wardrobe?.tempThresholds);
    });
    const presetLabel = I18n ? I18n.tPreset(presetId).label : preset.label;
    showSnackbar(tr('msg.presetLoaded', { label: presetLabel }, `Kledingkast geladen: ${preset.label}`));
    syncWardrobeImmediate();
  });

  const updateTempThresholds = (kind, rawVal) => {
    const wt = VALIDATION_BOUNDS.wardrobeTemp;
    const val = Number(rawVal);
    if (!Number.isFinite(val)) return;
    let updated = null;
    store.updateActiveProfile((p) => {
      const t = p.wardrobe.tempThresholds;
      if (kind === 'winter') {
        t.winterMaxC = Math.max(wt.winterMaxMin, Math.min(wt.winterMaxMax, val));
        if (t.midMaxC < t.winterMaxC + wt.minGapC) {
          t.midMaxC = Math.min(wt.midMaxMax, t.winterMaxC + wt.minGapC);
        }
      } else {
        t.midMaxC = Math.max(wt.midMaxMin, Math.min(wt.midMaxMax, val));
        if (t.winterMaxC > t.midMaxC - wt.minGapC) {
          t.winterMaxC = Math.max(wt.winterMaxMin, t.midMaxC - wt.minGapC);
        }
      }
      updated = { ...t };
    });
    if (updated) {
      document.getElementById('slider-winter-max').value = String(updated.winterMaxC);
      document.getElementById('slider-mid-max').value = String(updated.midMaxC);
      document.getElementById('label-winter-max').textContent = tr(
        'wardrobe.winterMaxValue',
        { t: updated.winterMaxC },
        `< ${updated.winterMaxC} °C = Winter`
      );
      document.getElementById('label-mid-max').textContent = tr(
        'wardrobe.midMaxValue',
        { w: updated.winterMaxC, m: updated.midMaxC },
        `${updated.winterMaxC} – ${updated.midMaxC} °C · > ${updated.midMaxC} °C zomer`
      );
    }
    recalculateScoresWithoutRefetch(false);
  };

  document.getElementById('slider-winter-max').addEventListener('input', (e) => {
    updateTempThresholds('winter', e.target.value);
  });

  document.getElementById('slider-mid-max').addEventListener('input', (e) => {
    updateTempThresholds('mid', e.target.value);
  });

  document.getElementById('btn-wardrobe-add-item').addEventListener('click', () => {
    openWardrobeDialog(null, true, 'jacket');
  });

  document.getElementById('wardrobe-zones-wrap').addEventListener('click', (e) => {
    const quickBtn = e.target.closest('[data-wardrobe-quick-add]');
    if (quickBtn) {
      const [zone, season, kind] = quickBtn.dataset.wardrobeQuickAdd.split(':');
      const active = store.getActiveProfile();
      if (active.wardrobe.items.length >= VALIDATION_BOUNDS.maxWardrobeItems) {
        showSnackbar(
          tr('msg.maxItems', { max: VALIDATION_BOUNDS.maxWardrobeItems }, `Maximaal ${VALIDATION_BOUNDS.maxWardrobeItems} kledingstukken bereikt.`)
        );
        return;
      }
      const isWp = kind === 'waterproof';
      const rainRating = isWp ? 'waterproof' : season === 'summer' ? 'none' : 'light_shower';
      const zoneCfg = WARDROBE_CONFIG.zones.find((z) => z.id === zone);
      const nameKey = `${season}_${isWp ? 'wp' : 'regular'}`;
      const label = zoneCfg?.defaultNames?.[nameKey] || zoneCfg?.singular || 'Kledingstuk';
      store.updateActiveProfile((p) => {
        p.wardrobe.items.push({
          id: `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          zone,
          season,
          rainRating,
          membrane: isWp ? 'goretex' : 'none',
          label,
          removableThermal: false,
          heated: false,
          customMinTemp: null,
          customMaxTemp: null,
        });
      });
      syncWardrobeImmediate();
      return;
    }

    const toggleBtn = e.target.closest('[data-item-toggle]');
    if (toggleBtn) {
      const [itemId, prop] = toggleBtn.dataset.itemToggle.split(':');
      store.updateActiveProfile((p) => {
        const it = p.wardrobe.items.find((x) => x.id === itemId);
        if (!it) return;
        if (prop === 'rainRating') {
          it.rainRating = it.rainRating === 'light_shower' ? 'none' : 'light_shower';
        } else if (prop === 'removableThermal' || prop === 'heated') {
          it[prop] = !it[prop];
        }
      });
      syncWardrobeImmediate();
      return;
    }

    const delBtn = e.target.closest('[data-item-delete]');
    if (delBtn) {
      const itemId = delBtn.dataset.itemDelete;
      store.updateActiveProfile((p) => {
        p.wardrobe.items = p.wardrobe.items.filter((x) => x.id !== itemId);
      });
      showSnackbar(tr('msg.itemDeleted', {}, 'Kledingstuk verwijderd'));
      syncWardrobeImmediate();
      return;
    }

    const editBtn = e.target.closest('[data-item-edit]');
    if (editBtn) {
      const itemId = editBtn.dataset.itemEdit;
      const item = store.getActiveProfile().wardrobe.items.find((x) => x.id === itemId);
      if (item) openWardrobeDialog(item, false);
      return;
    }

    const addZoneBtn = e.target.closest('[data-wardrobe-add-zone]');
    if (addZoneBtn) {
      openWardrobeDialog(null, true, addZoneBtn.dataset.wardrobeAddZone);
    }
  });

  document.getElementById('wardrobe-extras-wrap').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-wardrobe-extra]');
    if (!chip) return;
    M3Expressive?.animateStatePulse(chip);
    const extraId = chip.dataset.wardrobeExtra;
    store.updateActiveProfile((p) => {
      p.wardrobe.extras[extraId] = !p.wardrobe.extras[extraId];
    });
    syncWardrobeImmediate();
  });

  // Wardrobe Item Add / Edit Dialog listeners
  document.getElementById('wardrobe-item-zone').addEventListener('change', (e) => {
    const zCfg = WARDROBE_CONFIG.zones.find((z) => z.id === e.target.value);
    document.getElementById('wrap-flag-thermal').hidden = !zCfg?.canHaveRemovableThermal;
    document.getElementById('wrap-flag-heated').hidden = !zCfg?.canBeHeated;
  });

  document.getElementById('wardrobe-item-form').addEventListener('submit', (e) => {
    if (e.submitter?.formMethod === 'dialog' || e.submitter?.getAttribute('formmethod') === 'dialog') {
      return;
    }
    e.preventDefault();
    const itemId = document.getElementById('wardrobe-item-id').value.trim();
    const zone = document.getElementById('wardrobe-item-zone').value;
    const season = document.getElementById('wardrobe-item-season').value;
    const rainRating = document.getElementById('wardrobe-item-rain').value;
    const label = document.getElementById('wardrobe-item-label').value.trim();
    const removableThermal = document.getElementById('wardrobe-item-thermal').checked;
    const heated = document.getElementById('wardrobe-item-heated').checked;
    const minRaw = document.getElementById('wardrobe-item-min-temp').value.trim();
    const maxRaw = document.getElementById('wardrobe-item-max-temp').value.trim();

    const active = store.getActiveProfile();
    const isNew = !itemId;
    if (isNew && active.wardrobe.items.length >= VALIDATION_BOUNDS.maxWardrobeItems) {
      showSnackbar(
        tr('msg.maxItems', { max: VALIDATION_BOUNDS.maxWardrobeItems }, `Maximaal ${VALIDATION_BOUNDS.maxWardrobeItems} kledingstukken bereikt.`)
      );
      return;
    }

    const nextPayload = {
      id: itemId || `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      zone,
      season,
      rainRating,
      membrane: rainRating === 'waterproof' ? 'goretex' : 'none',
      label,
      removableThermal,
      heated,
      customMinTemp: minRaw === '' ? null : Number(minRaw),
      customMaxTemp: maxRaw === '' ? null : Number(maxRaw),
    };

    store.updateActiveProfile((p) => {
      const idx = p.wardrobe.items.findIndex((x) => x.id === nextPayload.id);
      if (idx !== -1) {
        p.wardrobe.items[idx] = nextPayload;
      } else {
        p.wardrobe.items.push(nextPayload);
      }
    });

    wardrobeDialog.close();
    showSnackbar(isNew ? tr('msg.itemAdded', {}, 'Kledingstuk toegevoegd') : tr('msg.itemUpdated', {}, 'Kledingstuk bijgewerkt'));
    syncWardrobeImmediate();
  });

  document.getElementById('btn-wardrobe-item-delete').addEventListener('click', () => {
    const itemId = document.getElementById('wardrobe-item-id').value.trim();
    if (!itemId) return;
    store.updateActiveProfile((p) => {
      p.wardrobe.items = p.wardrobe.items.filter((x) => x.id !== itemId);
    });
    wardrobeDialog.close();
    showSnackbar(tr('msg.itemDeleted', {}, 'Kledingstuk verwijderd'));
    syncWardrobeImmediate();
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutsideDialog = (e) => {
      const r = wardrobeDialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    wardrobeDialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutsideDialog(e);
    });
    wardrobeDialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutsideDialog(e)) wardrobeDialog.close();
      pressedOutside = false;
    });
  }

  document.getElementById('trip-tolerance-split').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-trip-tolerance]');
    if (!btn) return;
    M3Expressive?.animateStatePulse(btn);
    const [direction, tolId] = btn.dataset.tripTolerance.split(':');
    store.updateActiveProfile((p) => {
      if (direction === 'evening') {
        p.preferences.eveningRainTolerance = tolId;
      } else {
        p.preferences.morningRainTolerance = tolId;
      }
    });
    recalculateScoresWithoutRefetch();
  });

  document.getElementById('slider-min-temp').addEventListener('input', (e) => {
    store.updateActiveProfile((p) => {
      p.preferences.minTemp = Number(e.target.value);
    });
    recalculateScoresWithoutRefetch(false);
  });

  document.getElementById('slider-max-gusts').addEventListener('input', (e) => {
    store.updateActiveProfile((p) => {
      p.preferences.maxGusts = Number(e.target.value);
    });
    recalculateScoresWithoutRefetch(false);
  });

  // JSON Backup Export & Import
  document.getElementById('btn-export-backup').addEventListener('click', () => {
    const payload = store.exportBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grip-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showSnackbar(tr('msg.backupExported', {}, 'Back-up JSON gedownload'));
  });

  document.getElementById('input-import-backup').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = store.importBackupJson(text);
      const nextLang = store.state.settings.language;
      I18n?.setLanguage(nextLang);
      I18n?.applyStaticTranslations();
      syncStaticBoundsFromConfig();
      applyTheme(store.state.settings);
      renderSettingsView({ state: store.state });
      const lang = I18n ? I18n.getLanguage() : nextLang;
      const plural = lang === 'en' ? (count === 1 ? '' : 's') : count === 1 ? '' : 'en';
      showSnackbar(tr('msg.backupImported', { count, plural }, `Back-up hersteld (${count} profiel${count === 1 ? '' : 'en'})`));
      scheduleRefresh(20);
    } catch (err) {
      showSnackbar(tr('msg.importFailed', { err: err.message }, `Import mislukt: ${err.message}`));
    } finally {
      e.target.value = '';
    }
  });

  window.addEventListener('hashchange', handleHashNavigation);
}

function recalculateScoresWithoutRefetch(animate = false) {
  if (!latestContext?.dayScore?.morningTrip?._routeGeo || !latestContext?.dayScore?.eveningTrip?._routeGeo) {
    scheduleRefresh(80, animate);
    return;
  }

  const profile = store.getActiveProfile();
  const { dayMode } = store.state.settings;
  const targetDate = getTargetCommuteDate(dayMode, profile.route.workdays);
  const sameDate =
    latestContext.dayMode === dayMode &&
    latestContext.targetDate instanceof Date &&
    latestContext.targetDate.getTime() === targetDate.getTime();
  const sameOrigin =
    latestContext.profile?.route?.origin?.lat === profile.route.origin.lat &&
    latestContext.profile?.route?.origin?.lon === profile.route.origin.lon;
  const sameDest =
    latestContext.profile?.route?.destination?.lat === profile.route.destination.lat &&
    latestContext.profile?.route?.destination?.lon === profile.route.destination.lon;

  if (!sameDate || !sameOrigin || !sameDest) {
    scheduleRefresh(40, animate);
    return;
  }

  const morningDeparture = combineDateAndTime(targetDate, profile.route.morningTime);
  const eveningDeparture = combineDateAndTime(targetDate, profile.route.eveningTime);
  const morningTrip = rescoreCommuteTrip(latestContext.dayScore.morningTrip, morningDeparture, profile);
  const eveningTrip = rescoreCommuteTrip(latestContext.dayScore.eveningTrip, eveningDeparture, profile);

  if (!morningTrip || !eveningTrip) {
    scheduleRefresh(40, animate);
    return;
  }

  const dayScore = scoreDay(morningTrip, eveningTrip, profile);
  const { fuelSettings } = store.state;
  const effectivePrices = getEffectiveLiterPrices(latestContext.fuelData, fuelSettings);
  const fuelComparison = computeVehicleFuelComparison(
    profile,
    effectivePrices,
    morningTrip.distanceKm || FUEL_CONFIG.defaultOneWayKm,
    fuelSettings
  );

  latestContext = {
    ...latestContext,
    state: store.state,
    profile,
    dayScore,
    effectivePrices,
    fuelComparison,
    fuelSettings,
    animate,
  };
  renderAllViews();
}

function init() {
  if (window.location.protocol.startsWith('http')) {
    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = './manifest.json';
    document.head.appendChild(manifestLink);
  }
  M3Expressive?.init();
  pruneStaleWeatherCache();
  injectStaticIcons();
  I18n?.setLanguage(store.state.settings.language);
  I18n?.applyStaticTranslations();
  syncStaticBoundsFromConfig();
  applyTheme(store.state.settings);
  renderSettingsView({ state: store.state });
  handleHashNavigation();
  syncViewUI();
  setupEventListeners();
  refreshAll(false, true);
}

init();
})(window);
