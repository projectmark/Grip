/* ==========================================================================
   Grip - Ride Or Die — Material Design 3 UI Renderer
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    API_CONFIG,
    CATPPUCCIN_ACCENTS,
    CATPPUCCIN_PALETTES,
    COMMUTE_PRESETS,
    DEDUCTION_RULES,
    FUEL_TYPES_META,
    GRIP_LEVELS,
    ROUTE_CONFIG,
    THRESHOLDS,
    TRIP_RAIN_TOLERANCES,
    UI_CONFIG,
    VALIDATION_BOUNDS,
    VEHICLE_PRESETS,
    VERDICT_META,
    WARDROBE_CONFIG,
    WARDROBE_PRESETS,
    WEATHER_DEFAULTS,
    WORKDAY_OPTIONS,
  } = global.GRIP.Config;
  const { CORRIDOR_SCENARIO_LABELS, getWmoInfo, kmhToBeaufort, scoreSlot } = global.GRIP.ScoreEngine;
  const { computeWardrobeCoverage, getNormalizedWardrobe } = global.GRIP.WardrobeEngine;

const ICONS = {
  dashboard:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 13h6c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v8c0 .55.45 1 1 1zm0 8h6c.55 0 1-.45 1-1v-4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm10 0h6c.55 0 1-.45 1-1v-8c0-.55-.45-1-1-1h-6c-.55 0-1 .45-1 1v8c0 .55.45 1 1 1zM13 4v4c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1h-6c-.55 0-1 .45-1 1z"/></svg>',
  route:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 15.18V7c0-2.21-1.79-4-4-4s-4 1.79-4 4v10c0 1.1-.9 2-2 2s-2-.9-2-2V8.82C8.16 8.4 9 7.3 9 6c0-1.66-1.34-3-3-3S3 4.34 3 6c0 1.3.84 2.4 2 2.82V17c0 2.21 1.79 4 4 4s4-1.79 4-4V7c0-1.1.9-2 2-2s2 .9 2 2v8.18c-1.16.41-2 1.51-2 2.82 0 1.66 1.34 3 3 3s3-1.34 3-3c0-1.3-.84-2.4-2-2.82z"/></svg>',
  wardrobe:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 18.2L13 11.75v-.91c1.65-.49 2.8-2.17 2.43-4.05-.26-1.31-1.3-2.4-2.61-2.7C10.54 3.57 8.5 5.3 8.5 7.5h2c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5c0 .84-.69 1.52-1.53 1.5-.54-.01-.97.45-.97.99v1.76L2.4 18.2c-.77.58-.36 1.8.6 1.8h18c.96 0 1.37-1.22.6-1.8zM6 18l6-4.5 6 4.5H6z"/></svg>',
  fuel:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.77 7.23l.01-.01-3.72-3.72L15 4.56l2.11 2.11c-.94.36-1.61 1.26-1.61 2.33 0 1.38 1.12 2.5 2.5 2.5.36 0 .69-.08 1-.21v7.21c0 .55-.45 1-1 1s-1-.45-1-1V14c0-1.1-.9-2-2-2h-1V5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v16h10v-7.5h1.5v5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V9c0-.69-.28-1.32-.73-1.77zM12 10H6V5h6v5z"/></svg>',
  person:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  speed:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path transform="translate(0 -1)" d="M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z"/></svg>',
  theme:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>',
  settings:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
  info:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>',
  refresh:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  gps:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>',
  close:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  helmet:
    '<svg class="icon-svg-sm" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path transform="translate(0 1)" d="M12 3a9 9 0 0 0-9 9v3c0 2.21 1.79 4 4 4h11a3 3 0 0 0 3-3v-4a9 9 0 0 0-9-9zm6 10h-7v-3h7.74c.17.64.26 1.31.26 2v1z"/></svg>',
};

  const getI18n = () => global.GRIP?.I18n || null;
  const getExpressive = () => global.GRIP?.M3Expressive || null;
  const tr = (keyPath, params, fallback) => {
    const i18n = getI18n();
    return i18n ? i18n.t(keyPath, params) : fallback ?? keyPath;
  };
  const displayName = (rawName) => {
    const i18n = getI18n();
    return i18n ? i18n.tBuiltInName(rawName) : String(rawName || '');
  };
  const FUEL_SERIES_META = Object.values(FUEL_TYPES_META);
  const visibleFuelSeries = new Set(FUEL_SERIES_META.map((m) => m.key));
  let heroScoreRaf = null;

  function syncStaticBoundsFromConfig() {
    const applyRange = (id, b) => {
      const el = document.getElementById(id);
      if (!el || !b) return;
      if (b.min !== undefined) el.min = String(b.min);
      if (b.max !== undefined) el.max = String(b.max);
      if (b.step !== undefined) el.step = String(b.step);
    };
    const wt = VALIDATION_BOUNDS.wardrobeTemp;
    applyRange('slider-winter-max', { min: wt.winterMaxMin, max: wt.winterMaxMax, step: 1 });
    applyRange('slider-mid-max', { min: wt.midMaxMin, max: wt.midMaxMax, step: 1 });
    applyRange('slider-workdays-week', VALIDATION_BOUNDS.workdaysPerWeek);
    applyRange('slider-moto-share', VALIDATION_BOUNDS.motoShareSlider);
    applyRange('slider-min-temp', VALIDATION_BOUNDS.minTemp);
    applyRange('slider-max-gusts', VALIDATION_BOUNDS.maxGusts);
    applyRange('wardrobe-item-min-temp', { min: wt.itemMin, max: wt.itemMinUpper, step: 1 });
    applyRange('wardrobe-item-max-temp', { min: wt.itemMaxLower, max: wt.itemMax, step: 1 });

    ['input-profile-name', 'input-profile-tag', 'wardrobe-item-label'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.maxLength = VALIDATION_BOUNDS.maxStringLength;
    });

    const i18n = getI18n();
    const zoneSel = document.getElementById('wardrobe-item-zone');
    if (zoneSel) {
      const prev = zoneSel.value;
      zoneSel.innerHTML = WARDROBE_CONFIG.zones
        .map((z) => {
          const zLoc = i18n ? i18n.tZone(z.id) : z;
          return `<option value="${escapeHtml(z.id)}">${z.emoji} ${escapeHtml(zLoc.singular)}</option>`;
        })
        .join('');
      if (prev) zoneSel.value = prev;
    }
    const seasonSel = document.getElementById('wardrobe-item-season');
    if (seasonSel) {
      const prev = seasonSel.value;
      seasonSel.innerHTML = WARDROBE_CONFIG.seasons
        .map((s) => {
          const sLoc = i18n ? i18n.tSeason(s.id) : s.label;
          return `<option value="${escapeHtml(s.id)}">${s.emoji} ${escapeHtml(sLoc)}</option>`;
        })
        .join('');
      if (prev) seasonSel.value = prev;
    }
    const rainSel = document.getElementById('wardrobe-item-rain');
    if (rainSel) {
      const prev = rainSel.value;
      rainSel.innerHTML = Object.values(WARDROBE_CONFIG.rainRatings)
        .map((r) => {
          const rLoc = i18n ? i18n.tRainRating(r.id) : r;
          return `<option value="${escapeHtml(r.id)}">${escapeHtml(rLoc.label)}</option>`;
        })
        .join('');
      if (prev) rainSel.value = prev;
    }
  }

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

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(num, decimals = 1) {
    const i18n = getI18n();
    if (i18n) return i18n.fmtNum(num, decimals);
    return Number(num || 0).toFixed(decimals);
  }

  function fmtEur(num, decimals = 2) {
    const i18n = getI18n();
    if (i18n) return i18n.fmtEur(num, decimals);
    return `€ ${Number(num || 0).toFixed(decimals)}`;
  }

  function fmtDate(dateObj, style = 'dayLong') {
    const i18n = getI18n();
    if (i18n) return i18n.fmtDate(dateObj, style);
    const dt = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return Number.isNaN(dt.getTime()) ? String(dateObj || '') : dt.toLocaleDateString('nl-NL');
  }

function triggerBarFill(el, animate = true) {
  if (!el) return;
  el.classList.remove('bar-animate');
  if (!animate) return;
  void el.offsetWidth;
  el.classList.add('bar-animate');
}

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

  function injectStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.getAttribute('data-icon');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
  document.querySelectorAll('[data-icon-sm]').forEach((el) => {
    const key = el.getAttribute('data-icon-sm');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

  const systemThemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveThemeSettings(themeOrSettings) {
  const s =
    themeOrSettings && typeof themeOrSettings === 'object'
      ? themeOrSettings
      : { theme: typeof themeOrSettings === 'string' ? themeOrSettings : 'light' };
  const theme = s.theme || 'light';
  const effectiveMode = theme === 'auto' ? (systemThemeQuery?.matches ? 'dark' : 'light') : theme;
  const isDark = effectiveMode === 'dark';
  const themePack = s.themePack === 'catppuccin' ? 'catppuccin' : 'original';
  const catppuccinDarkFlavor = ['mocha', 'macchiato', 'frappe'].includes(s.catppuccinDarkFlavor)
    ? s.catppuccinDarkFlavor
    : 'mocha';
  const catppuccinAccent = CATPPUCCIN_PALETTES?.mocha?.[s.catppuccinAccent] ? s.catppuccinAccent : 'mauve';
  const catppuccinFlavor = isDark ? catppuccinDarkFlavor : 'latte';
  return {
    theme,
    isDark,
    themePack,
    catppuccinDarkFlavor,
    catppuccinAccent,
    catppuccinFlavor,
  };
}

  function applyTheme(themeOrSettings) {
  const resolved = resolveThemeSettings(themeOrSettings);
  const rootEl = document.documentElement;
  rootEl.setAttribute('data-theme', resolved.isDark ? 'dark' : 'light');
  rootEl.setAttribute('data-theme-pack', resolved.themePack);
  if (resolved.themePack === 'catppuccin') {
    rootEl.setAttribute('data-catppuccin-flavor', resolved.catppuccinFlavor);
    rootEl.setAttribute('data-catppuccin-accent', resolved.catppuccinAccent);
  } else {
    rootEl.removeAttribute('data-catppuccin-flavor');
    rootEl.removeAttribute('data-catppuccin-accent');
  }
  rootEl.style.colorScheme = resolved.isDark ? 'dark' : 'light';
  getExpressive()?.applyThemePalette({
    isDark: resolved.isDark,
    themePack: resolved.themePack,
    catppuccinDarkFlavor: resolved.catppuccinDarkFlavor,
    catppuccinAccent: resolved.catppuccinAccent,
  });
}

function badgeClass(verdict) {
  if (verdict === 'green') return 'status-green';
  if (verdict === 'yellow') return 'status-yellow';
  if (verdict === 'red') return 'status-red';
  return 'status-neutral';
}

function verdictLabel(verdict) {
  const i18n = getI18n();
  return (i18n ? i18n.tVerdict(verdict)?.shortLabel : VERDICT_META[verdict]?.shortLabel) || '--';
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

let lastFaviconVariant = null;

function getWeatherFaviconVariant(wmoCode, isDay) {
  const code = Number(wmoCode);
  if ([95, 96, 97, 99].includes(code)) return 'thunder';
  if ([56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([51, 53, 80].includes(code)) return 'shower';
  if ([55, 61, 63, 65, 81, 82].includes(code)) return 'rain';
  if (code === 48) return 'freezing_fog';
  if (code === 45) return 'fog';
  if (code === 3) return 'cloudy';
  if (code === 1 || code === 2) return isDay ? 'partly_cloudy' : 'partly_cloudy_night';
  if (code === 0) return isDay ? 'sun' : 'moon';
  return isDay ? 'partly_cloudy' : 'partly_cloudy_night';
}

function buildWeatherFaviconSvg(variant) {
  const defs = `<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f97316"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#dbeafe"/></linearGradient></defs>`;
  const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}${body}</svg>`;
  const cloud = '<path d="M18 48h28a11 11 0 0 0 1.3-21.9A14.5 14.5 0 0 0 19 28.5 10 10 0 0 0 18 48z" fill="url(#c)" stroke="#93c5fd" stroke-width="2.5" stroke-linejoin="round"/>';

  if (variant === 'sun') {
    return wrap('<g stroke="#f59e0b" stroke-width="5" stroke-linecap="round"><line x1="32" y1="5" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="59"/><line x1="5" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="59" y2="32"/><line x1="12.9" y1="12.9" x2="18.6" y2="18.6"/><line x1="45.4" y1="45.4" x2="51.1" y2="51.1"/><line x1="51.1" y1="12.9" x2="45.4" y2="18.6"/><line x1="18.6" y1="45.4" x2="12.9" y2="51.1"/></g><circle cx="32" cy="32" r="14" fill="url(#s)"/>');
  }
  if (variant === 'moon') {
    return wrap('<path d="M40 12a20 20 0 1 0 14 34A17 17 0 0 1 40 12z" fill="#fbbf24" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round"/><circle cx="48" cy="16" r="3" fill="#fde047"/><circle cx="54" cy="28" r="2.2" fill="#fde047"/>');
  }
  if (variant === 'partly_cloudy_night') {
    return wrap(`<path d="M26 11a14 14 0 1 0 9.5 23A12 12 0 0 1 26 11z" fill="#fbbf24"/>${cloud}`);
  }
  if (variant === 'cloudy') {
    return wrap('<path d="M24 38h24a9 9 0 0 0 1-17.9 12 12 0 0 0-23 2A8.5 8.5 0 0 0 24 38z" fill="#cbd5e1" stroke="#94a3b8" stroke-width="2"/><path d="M14 52h28a10 10 0 0 0 1.2-19.9 13 13 0 0 0-25.2 2A9 9 0 0 0 14 52z" fill="url(#c)" stroke="#93c5fd" stroke-width="2.5" stroke-linejoin="round"/>');
  }
  if (variant === 'fog' || variant === 'freezing_fog') {
    const barColor = variant === 'freezing_fog' ? '#38bdf8' : '#94a3b8';
    return wrap(`<path d="M16 36h32a9 9 0 0 0 1-17.9 12.5 12.5 0 0 0-24.2 1.8A8.5 8.5 0 0 0 16 36z" fill="url(#c)" stroke="#93c5fd" stroke-width="2.2"/><g stroke="${barColor}" stroke-width="4.5" stroke-linecap="round"><line x1="12" y1="44" x2="52" y2="44"/><line x1="16" y1="53" x2="48" y2="53"/></g>`);
  }
  if (variant === 'shower') {
    return wrap(`<circle cx="23" cy="21" r="13" fill="url(#s)"/><path d="M17 44h28a10.5 10.5 0 0 0 1.2-20.9 13.5 13.5 0 0 0-26.2 2A9.5 9.5 0 0 0 17 44z" fill="url(#c)" stroke="#93c5fd" stroke-width="2.4" stroke-linejoin="round"/><g stroke="#2563eb" stroke-width="4.5" stroke-linecap="round"><line x1="21" y1="51" x2="18" y2="59"/><line x1="33" y1="51" x2="30" y2="59"/><line x1="45" y1="51" x2="42" y2="59"/></g>`);
  }
  if (variant === 'rain') {
    return wrap('<path d="M16 42h31a10.5 10.5 0 0 0 1.2-20.9 14 14 0 0 0-27 2A9.5 9.5 0 0 0 16 42z" fill="#dbeafe" stroke="#60a5fa" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#2563eb" stroke-width="4.8" stroke-linecap="round"><line x1="20" y1="49" x2="16" y2="59"/><line x1="33" y1="49" x2="29" y2="59"/><line x1="46" y1="49" x2="42" y2="59"/></g>');
  }
  if (variant === 'thunder') {
    return wrap('<path d="M15 39h33a10 10 0 0 0 1.2-19.9 13.5 13.5 0 0 0-26.4 2A9 9 0 0 0 15 39z" fill="#64748b" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/><polygon points="34,35 23,49 32,49 28,61 43,44 34,44" fill="#facc15" stroke="#ca8a04" stroke-width="1.5" stroke-linejoin="round"/>');
  }
  if (variant === 'snow') {
    return wrap('<path d="M16 41h31a10 10 0 0 0 1.2-19.9 13.5 13.5 0 0 0-26.4 2A9 9 0 0 0 16 41z" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="2.5" stroke-linejoin="round"/><g fill="#0284c7"><circle cx="21" cy="52" r="4"/><circle cx="33" cy="57" r="4"/><circle cx="45" cy="52" r="4"/></g>');
  }
  // partly_cloudy (default)
  return wrap(`<circle cx="23" cy="23" r="14" fill="url(#s)"/>${cloud}`);
}

function getTabWeatherEmoji(wmoCode, isDay) {
  if (!isDay && wmoCode === 0) return '🌙';
  if (!isDay && (wmoCode === 1 || wmoCode === 2)) return '☁️';
  if (wmoCode === 48) return '🌫️';
  if (wmoCode === 96 || wmoCode === 99) return '⛈️';
  return getWmoInfo(wmoCode).emoji;
}

function updateBrowserTab(ctx) {
  const { dayScore, originForecast, dayMode } = ctx || {};
  const isNextWorkday = dayMode === 'next_workday';
  const rawSlot = isNextWorkday
    ? dayScore?.weakestTrip?.weakestCheckpoint || dayScore?.morningTrip?.checkpoints?.[0]
    : originForecast?.current || dayScore?.morningTrip?.checkpoints?.[0];
  const refSlot = rawSlot?.weather || rawSlot;

  const rawWmo = refSlot?.weather_code ?? refSlot?.wmoCode ?? WEATHER_DEFAULTS.wmoCode;
  const wmoCode = Number.isFinite(Number(rawWmo)) ? Number(rawWmo) : WEATHER_DEFAULTS.wmoCode;
  const isDay = isNextWorkday ? true : rawSlot?.is_day !== 0;

  const rawTemp = refSlot?.temperature_2m ?? refSlot?.temp ?? dayScore?.weakestTrip?.summary?.minTemp;
  const hasTemp = rawTemp !== null && rawTemp !== undefined && Number.isFinite(Number(rawTemp));
  const tempPart = hasTemp ? `${Math.round(Number(rawTemp))}°C · ` : '';

  const verdict = dayScore?.verdict || 'neutral';
  const i18n = getI18n();
  const verdictShort =
    (i18n ? i18n.tVerdict(verdict)?.shortLabel : VERDICT_META[verdict]?.shortLabel) ||
    tr('tab.fallbackVerdict', {}, 'Motorweer');
  const emoji = getTabWeatherEmoji(wmoCode, isDay);

  document.title = tr('tab.dynamicTitle', { emoji, tempPart, verdict: verdictShort }, `${emoji} Grip - Ride Or Die 🏍️ ${tempPart}${verdictShort}`);

  const variant = getWeatherFaviconVariant(wmoCode, isDay);
  if (variant !== lastFaviconVariant) {
    const linkEl = document.getElementById('app-favicon') || document.querySelector('link[rel="icon"]');
    if (linkEl) {
      linkEl.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(buildWeatherFaviconSvg(variant))}`);
      lastFaviconVariant = variant;
    }
  }
}

  function renderGlobalChrome(ctx) {
  const { dayScore, profile, targetDate } = ctx;
  const { verdict, morningTrip } = dayScore;

  document.documentElement.setAttribute('data-verdict', verdict);
  updateBrowserTab(ctx);

  const dateLabel = fmtDate(targetDate, 'dayLong');
  document.getElementById('top-route-subtitle').textContent = tr(
    'topbar.routeSummary',
    {
      origin: profile.route.origin.name,
      dest: profile.route.destination.name,
      km: morningTrip.distanceKm,
      min: morningTrip.durationMin,
      date: dateLabel,
    },
    `${profile.route.origin.name} → ${profile.route.destination.name} · ${morningTrip.distanceKm} km (${morningTrip.durationMin} min) · ${dateLabel}`
  );
  document.getElementById('top-profile-name').textContent = displayName(profile.name);
}

  function renderCockpit(ctx) {
  const { dayScore, originForecast, fuelData, fuelComparison, effectivePrices, profile, targetDate, dayMode, animate = true } = ctx;
  const { score, verdict, verdictMeta, morningTrip, eveningTrip, weakestTrip, gearAdvice } = dayScore;

  renderGlobalChrome(ctx);
  const dateLabel = fmtDate(targetDate, 'dayLong');

  // Hero Ring & Animated Counter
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

  // Veiligheidsmatrix (4 meters)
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

  // Gear advice banner + compact 4-zone rows + accessory chips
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

  // Live weather hero + Heen/Terug snapshot + Fuel & Sparkline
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

  function renderRouteView(ctx) {
  const { profile, dayScore, activeTripTab } = ctx;
  const route = profile.route;

  // Sync inputs (only if not focused so typing isn't interrupted)
  const originInput = document.getElementById('input-origin');
  const destInput = document.getElementById('input-destination');
  if (document.activeElement !== originInput) originInput.value = route.origin.name;
  if (document.activeElement !== destInput) destInput.value = route.destination.name;
  document.getElementById('input-morning-time').value = route.morningTime;
  document.getElementById('input-evening-time').value = route.eveningTime;

  // Corridor preset select populate once & localize placeholder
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

  // Workdays chips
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

  // Direction Segmented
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

  // Alternatives row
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

  // 15-Minute Checkpoint Cards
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

  function renderGarageView(ctx) {
  const { profile, fuelData, effectivePrices, fuelComparison, fuelSettings, animate = true } = ctx;
  const i18nInst = getI18n();
  const ft95 = i18nInst ? i18nInst.tFuelType('euro95') : FUEL_TYPES_META.euro95;
  const ft98 = i18nInst ? i18nInst.tFuelType('super98') : FUEL_TYPES_META.super98;
  const ftDiesel = i18nInst ? i18nInst.tFuelType('diesel') : FUEL_TYPES_META.diesel;

  document.getElementById('fuel-source-subtitle').textContent =
    `${effectivePrices.modeLabel}`;

  document.querySelectorAll('#pump-mode-seg .m3-seg-btn').forEach((btn) => {
    const isActive = btn.dataset.pumpMode === fuelSettings.pumpMode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  // Pump mode extra controls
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

  // Liter prices KPI cards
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

  // Garage Motorcycle & Car cards
  renderVehicleEditorCard('garage-moto-card', 'motorcycle', tr('garage.motoCardTitle', {}, '🏍️ Mijn motor'), VEHICLE_PRESETS.motorcycles, profile.garage.motorcycle);
  renderVehicleEditorCard('garage-car-card', 'car', tr('garage.carCardTitle', {}, '🚗 Vergelijkingsauto'), VEHICLE_PRESETS.cars, profile.garage.car);

  // Sliders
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

  // Trend chart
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

function formatChartDate(dateStr, style = 'chartShort') {
  const dt = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return String(dateStr || '');
  return fmtDate(dt, style);
}

function buildMonotoneSvgPath(pts) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }

  const dx = [];
  const dy = [];
  const slopes = [];
  for (let i = 0; i < n - 1; i++) {
    const dxi = Math.max(0.001, pts[i + 1].x - pts[i].x);
    const dyi = pts[i + 1].y - pts[i].y;
    dx.push(dxi);
    dy.push(dyi);
    slopes.push(dyi / dxi);
  }

  const m = new Array(n).fill(0);
  m[0] = slopes[0];
  m[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      m[i] = (w1 + w2) / (w1 / slopes[i - 1] + w2 / slopes[i]);
    }
  }

  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const cp1x = pts[i].x + h / 3;
    const cp1y = pts[i].y + (m[i] * h) / 3;
    const cp2x = pts[i + 1].x - h / 3;
    const cp2y = pts[i + 1].y - (m[i + 1] * h) / 3;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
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

  // 1. Interactieve serie-pills met koers en delta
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

  // 2. Gridlines (SVG) & HTML Y-as labels (onvervormd)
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

  // 3. Monotone Bezier-lijnen + area-fill onder primaire serie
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

  // 4. HTML X-as labels
  const lastIdx = slice.length - 1;
  const rawTickIndices = [0, Math.round(lastIdx * 0.25), Math.round(lastIdx * 0.5), Math.round(lastIdx * 0.75), lastIdx];
  const tickIndices = [...new Set(rawTickIndices)].sort((a, b) => a - b);
  const xLabelsHtml = tickIndices
    .map((idx, pos) => {
      const edgeCls = pos === 0 ? 'edge-start' : pos === tickIndices.length - 1 ? 'edge-end' : '';
      return `<span class="fuel-x-label ${edgeCls}" style="left:${xPct(idx).toFixed(3)}%;">${escapeHtml(formatChartDate(slice[idx].date, 'chartShort'))}</span>`;
    })
    .join('');

  // 5. Samenvattingsstatistieken (min / gem / max voor primaire actieve serie)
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

  // 6. Interactieve pointer-tooltip binding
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

  // 1. Startpresets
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

  // 2. Live 3-seizoenen dekkingsmatrix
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

  // 3. Temperatuursliders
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

  // 4. 4-Zone 3x2 Matrix (Zomer/Mid/Winter x Regulier/Gore-Tex)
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

  // 5. Losse lagen & extra's in 3 groepen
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

  function renderProfilesView(ctx) {
  const { state, profile } = ctx;
  const i18nInst = getI18n();
  const activeBadgeTxt = tr('profiles.activeBadge', {}, 'Actief');
  const deleteBtnTxt = tr('profiles.deleteBtn', {}, 'Verwijder');
  const tolSelTxt = tr('profiles.tolSelected', {}, 'Gekozen');

  // Profile cards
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

  // Compacte kledingkast-samenvatting op Profielen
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

  // Split Morning vs Evening Rain Tolerance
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
  if (rawGran === '15-min KNMI') return tr('weatherService.granularity15m', {}, '15-min KNMI');
  if (rawGran === 'Uurdata') return tr('weatherService.granularityHourly', {}, 'Uurdata');
  if (rawGran === 'Standaard') return tr('weatherService.granularityDefault', {}, 'Standaard');
  return rawGran || tr('weatherService.granularity15m', {}, '15-min KNMI');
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
  const kmhUnit = tr('cockpit.unitKmh', {}, 'km/u');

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
  getExpressive()?.animateContainerChildren(contentEl, '.guide-section-card');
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

  global.GRIP = global.GRIP || {};
  global.GRIP.UIRenderer = {
    escapeHtml,
    fmtNum,
    fmtEur,
    injectStaticIcons,
    syncStaticBoundsFromConfig,
    applyTheme,
    updateBrowserTab,
    renderGlobalChrome,
    renderCockpit,
    renderRouteView,
    renderWardrobeView,
    populateWardrobeItemDialog,
    renderGarageView,
    toggleFuelSeries,
    renderProfilesView,
    renderSettingsView,
    renderGuideView,
    renderSimpleMode,
  };
})(window);
