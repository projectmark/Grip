/* ==========================================================================
   Grip - Ride Or Die — Material Design 3 UI Renderer
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    API_CONFIG,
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
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 13h6c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v8c0 .55.45 1 1 1zm0 8h6c.55 0 1-.45 1-1v-4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm10 0h6c.55 0 1-.45 1-1v-8c0-.55-.45-1-1-1h-6c-.55 0-1 .45-1 1v8c0 .55.45 1 1 1zM13 4v4c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1h-6c-.55 0-1 .45-1 1z"/></svg>',
  route:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19 15.18V7c0-2.21-1.79-4-4-4s-4 1.79-4 4v10c0 1.1-.9 2-2 2s-2-.9-2-2V8.82C8.16 8.4 9 7.3 9 6c0-1.66-1.34-3-3-3S3 4.34 3 6c0 1.3.84 2.4 2 2.82V17c0 2.21 1.79 4 4 4s4-1.79 4-4V7c0-1.1.9-2 2-2s2 .9 2 2v8.18c-1.16.41-2 1.51-2 2.82 0 1.66 1.34 3 3 3s3-1.34 3-3c0-1.3-.84-2.4-2-2.82z"/></svg>',
  wardrobe:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 18.2L13 11.75v-.91c1.65-.49 2.8-2.17 2.43-4.05-.26-1.31-1.3-2.4-2.61-2.7C10.54 3.57 8.5 5.3 8.5 7.5h2c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5c0 .84-.69 1.52-1.53 1.5-.54-.01-.97.45-.97.99v1.76L2.4 18.2c-.77.58-.36 1.8.6 1.8h18c.96 0 1.37-1.22.6-1.8zM6 18l6-4.5 6 4.5H6z"/></svg>',
  fuel:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19.77 7.23l.01-.01-3.72-3.72L15 4.56l2.11 2.11c-.94.36-1.61 1.26-1.61 2.33 0 1.38 1.12 2.5 2.5 2.5.36 0 .69-.08 1-.21v7.21c0 .55-.45 1-1 1s-1-.45-1-1V14c0-1.1-.9-2-2-2h-1V5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v16h10v-7.5h1.5v5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V9c0-.69-.28-1.32-.73-1.77zM12 10H6V5h6v5z"/></svg>',
  person:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  speed:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z"/></svg>',
  theme:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>',
  settings:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
  info:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>',
  refresh:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  gps:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>',
  close:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  helmet:
    '<svg class="icon-svg-sm" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a9 9 0 0 0-9 9v3c0 2.21 1.79 4 4 4h11a3 3 0 0 0 3-3v-4a9 9 0 0 0-9-9zm6 10h-7v-3h7.74c.17.64.26 1.31.26 2v1z"/></svg>',
};

const NUM_FORMATTERS = new Map();
const EUR_FORMATTERS = new Map();
const DAY_LONG_FMT = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'short' });
const DAY_SHORT_FMT = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
const CLOCK_FMT_SIMPLE = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' });
const CHART_DATE_SHORT = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' });
const CHART_DATE_LONG = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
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

  const zoneSel = document.getElementById('wardrobe-item-zone');
  if (zoneSel) {
    zoneSel.innerHTML = WARDROBE_CONFIG.zones
      .map((z) => `<option value="${escapeHtml(z.id)}">${z.emoji} ${escapeHtml(z.singular)}</option>`)
      .join('');
  }
  const seasonSel = document.getElementById('wardrobe-item-season');
  if (seasonSel) {
    seasonSel.innerHTML = WARDROBE_CONFIG.seasons
      .map((s) => `<option value="${escapeHtml(s.id)}">${s.emoji} ${escapeHtml(s.label)}</option>`)
      .join('');
  }
  const rainSel = document.getElementById('wardrobe-item-rain');
  if (rainSel) {
    rainSel.innerHTML = Object.values(WARDROBE_CONFIG.rainRatings)
      .map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.label)}</option>`)
      .join('');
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
  let fmt = NUM_FORMATTERS.get(decimals);
  if (!fmt) {
    fmt = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    NUM_FORMATTERS.set(decimals, fmt);
  }
  return fmt.format(Number(num || 0));
}

  function fmtEur(num, decimals = 2) {
  let fmt = EUR_FORMATTERS.get(decimals);
  if (!fmt) {
    fmt = new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    EUR_FORMATTERS.set(decimals, fmt);
  }
  return fmt.format(Number(num || 0));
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

  ring.style.transition = 'none';
  ring.style.strokeDashoffset = String(circumference);
  void ring.getBoundingClientRect();
  ring.style.transition = '';

  const startTime = performance.now();
  const duration = UI_CONFIG.scoreAnimDurationMs;

  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = String(targetOffset);
  });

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

  function applyTheme(themeSetting, isDayFromWeather = true) {
  let effective = themeSetting;
  if (effective === 'auto') {
    effective = isDayFromWeather ? 'light' : 'dark';
  }
  document.documentElement.setAttribute('data-theme', effective === 'dark' ? 'dark' : 'light');
}

function badgeClass(verdict) {
  if (verdict === 'green') return 'status-green';
  if (verdict === 'yellow') return 'status-yellow';
  if (verdict === 'red') return 'status-red';
  return 'status-neutral';
}

function verdictLabel(verdict) {
  return VERDICT_META[verdict]?.shortLabel || '--';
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
      ? '14d: stabiel'
      : `14d: ${arrow} ${delta > 0 ? '+' : '-'}${fmtEur(Math.abs(delta), 2)}`;

  return `
    <button class="cockpit-sparkline-row" type="button" data-cockpit-goto-garage="true" title="Open Garage & brandstofprijstrend">
      <div class="cockpit-sparkline-meta">
        <span style="font-size:0.75rem; color:var(--md-sys-color-on-surface-variant); font-weight:600;">Prijstrend Euro 95 (${fmtEur(currentModePrice, 3)}/L)</span>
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
  const verdictShort = VERDICT_META[verdict]?.shortLabel || 'Motorweer';
  const emoji = getTabWeatherEmoji(wmoCode, isDay);

  document.title = `${emoji} Grip - Ride Or Die 🏍️ ${tempPart}${verdictShort}`;

  const variant = getWeatherFaviconVariant(wmoCode, isDay);
  if (variant !== lastFaviconVariant) {
    const linkEl = document.getElementById('app-favicon') || document.querySelector('link[rel="icon"]');
    if (linkEl) {
      linkEl.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(buildWeatherFaviconSvg(variant))}`);
      lastFaviconVariant = variant;
    }
  }
}

  function renderCockpit(ctx) {
  const { dayScore, originForecast, fuelData, fuelComparison, effectivePrices, profile, targetDate, dayMode, animate = true } = ctx;
  const { score, verdict, verdictMeta, morningTrip, eveningTrip, weakestTrip, gearAdvice } = dayScore;

  document.documentElement.setAttribute('data-verdict', verdict);
  updateBrowserTab(ctx);

  // Top subtitle & profile pill
  const dateLabel = DAY_LONG_FMT.format(targetDate);

  document.getElementById('top-route-subtitle').textContent =
    `${profile.route.origin.name} → ${profile.route.destination.name} · ${morningTrip.distanceKm} km (${morningTrip.durationMin} min) · ${dateLabel}`;
  document.getElementById('top-profile-name').textContent = profile.name;

  // Hero Ring & Animated Counter
  animateHeroScore(score, animate);
  document.getElementById('hero-day-label').textContent =
    `${dayMode === 'next_workday' ? 'VOLGENDE WERKDAG' : 'VANDAAG'} · ${dateLabel.toUpperCase()}`;
  document.getElementById('hero-verdict-headline').textContent = verdictMeta.headline;

  const wp = weakestTrip?.weakestCheckpoint;
  const weakestDirLabel = weakestTrip.direction === 'morning' ? 'Heenrit' : 'Terugrit';
  const summaryText =
    wp && score < 80
      ? `Aandachtspunt: ${weakestDirLabel} rond ${wp.clockTime} (${wp.areaLabel}).`
      : verdictMeta.subline;
  document.getElementById('hero-verdict-summary').textContent = summaryText;

  const hidePoints = Boolean(ctx.state?.settings?.hideIntermediateScores);

  document.getElementById('hero-trip-pills').innerHTML = `
    <span class="trip-pill">
      <span>🌅 Heen ${escapeHtml(morningTrip.departureClock)}</span>
      <span class="status-badge ${badgeClass(morningTrip.verdict)} mono">${hidePoints ? verdictLabel(morningTrip.verdict) : `${morningTrip.score} pt`}</span>
    </span>
    <span class="trip-pill">
      <span>🌆 Terug ${escapeHtml(eveningTrip.departureClock)}</span>
      <span class="status-badge ${badgeClass(eveningTrip.verdict)} mono">${hidePoints ? verdictLabel(eveningTrip.verdict) : `${eveningTrip.score} pt`}</span>
    </span>
    <span class="trip-pill">
      <span>🏍️ ${escapeHtml(profile.garage.motorcycle.name)}</span>
      <span class="mono">${fmtEur(fuelComparison.moto.roundTripCost)}/dag</span>
    </span>
  `;

  // Veiligheidsmatrix (4 meters)
  const maxGusts = Math.max(morningTrip.summary.maxGustsKmh, eveningTrip.summary.maxGustsKmh);
  const maxCross = Math.max(morningTrip.summary.maxCrosswindKmh, eveningTrip.summary.maxCrosswindKmh);
  const bft = kmhToBeaufort(maxGusts);
  const windLevel = maxGusts > THRESHOLDS.WIND.DANGEROUS_GUSTS ? 'red' : maxGusts > profile.preferences.maxGusts ? 'yellow' : 'green';
  document.getElementById('val-wind').textContent = `${Math.round(maxGusts)} km/u`;
  document.getElementById('badge-wind').className = `status-badge ${badgeClass(windLevel)}`;
  document.getElementById('badge-wind').textContent = `Bft ${bft}`;
  const barWind = document.getElementById('bar-wind');
  if (barWind) {
    barWind.style.width = `${Math.min(100, Math.max(8, Math.round((maxGusts / UI_CONFIG.windGaugeMaxKmh) * 100)))}%`;
    barWind.style.background =
      windLevel === 'red'
        ? 'linear-gradient(90deg, #ef4444, #dc2626)'
        : windLevel === 'yellow'
          ? 'linear-gradient(90deg, #f59e0b, #d97706)'
          : 'linear-gradient(90deg, #10b981, #06b6d4)';
    triggerBarFill(barWind, animate);
  }
  document.getElementById('detail-wind').textContent = `Max. zijwind ~${Math.round(maxCross)} km/u`;

  const minGrip = Math.min(morningTrip.summary.minGripPercent, eveningTrip.summary.minGripPercent);
  const gripLevel = minGrip <= GRIP_LEVELS.freezing.percent ? 'red' : minGrip < 80 ? 'yellow' : 'green';
  const gripLabel = morningTrip.summary.minGripPercent <= eveningTrip.summary.minGripPercent
    ? morningTrip.summary.gripLabel
    : eveningTrip.summary.gripLabel;
  document.getElementById('val-grip').textContent = `${minGrip}%`;
  document.getElementById('badge-grip').className = `status-badge ${badgeClass(gripLevel)}`;
  document.getElementById('badge-grip').textContent = minGrip >= 85 ? 'Goed' : minGrip >= 55 ? 'Let op' : 'Glad';
  const barGrip = document.getElementById('bar-grip');
  barGrip.style.width = `${minGrip}%`;
  barGrip.style.background =
    gripLevel === 'red'
      ? 'linear-gradient(90deg, #ef4444, #dc2626)'
      : gripLevel === 'yellow'
        ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
        : 'linear-gradient(90deg, #059669, #10b981)';
  triggerBarFill(barGrip, animate);
  document.getElementById('detail-grip').textContent = gripLabel;

  const maxRain = Math.max(morningTrip.summary.maxRainMm, eveningTrip.summary.maxRainMm);
  const maxRainProb = Math.max(morningTrip.summary.maxRainProb, eveningTrip.summary.maxRainProb);
  const rainLevel = maxRain > THRESHOLDS.RAIN.CLOUDBURST_MM ? 'red' : maxRain >= THRESHOLDS.RAIN.LIGHT_MM ? 'yellow' : 'green';
  document.getElementById('val-rain').textContent = `${fmtNum(maxRain, 1)} mm`;
  document.getElementById('badge-rain').className = `status-badge ${rainLevel === 'green' ? 'status-blue' : badgeClass(rainLevel)}`;
  document.getElementById('badge-rain').textContent = `${Math.round(maxRainProb)}% kans`;
  const barRain = document.getElementById('bar-rain');
  if (barRain) {
    barRain.style.width = `${Math.min(100, Math.max(8, Math.round(maxRainProb)))}%`;
    barRain.style.background =
      rainLevel === 'red'
        ? 'linear-gradient(90deg, #f59e0b, #dc2626)'
        : 'linear-gradient(90deg, #3b82f6, #06b6d4)';
    triggerBarFill(barRain, animate);
  }
  const scenInfo = CORRIDOR_SCENARIO_LABELS[weakestTrip.corridorScenario] || CORRIDOR_SCENARIO_LABELS.FULLY_DRY;
  document.getElementById('detail-rain').textContent = scenInfo.label;

  const minT = Math.min(morningTrip.summary.minTemp, eveningTrip.summary.minTemp);
  const maxT = Math.max(morningTrip.summary.maxTemp, eveningTrip.summary.maxTemp);
  const minApp = Math.min(morningTrip.summary.minApparentTemp, eveningTrip.summary.minApparentTemp);
  const hasGlare = morningTrip.summary.hasSolarGlare || eveningTrip.summary.hasSolarGlare;
  const tempLevel = minT <= THRESHOLDS.TEMP.FREEZING ? 'red' : minT < profile.preferences.minTemp ? 'yellow' : 'green';
  document.getElementById('val-temp').textContent = `${fmtNum(minT, 1)} – ${fmtNum(maxT, 1)} °C`;
  document.getElementById('badge-temp').className = `status-badge ${badgeClass(tempLevel)}`;
  document.getElementById('badge-temp').textContent = hasGlare ? '☀️ Laagstaande zon' : `Gevoel ${fmtNum(minApp, 0)}°`;
  const barTemp = document.getElementById('bar-temp');
  if (barTemp) {
    barTemp.style.width = `${Math.min(100, Math.max(12, Math.round(((minT - UI_CONFIG.tempGaugeMinC) / UI_CONFIG.tempGaugeSpanC) * 100)))}%`;
    barTemp.style.background =
      tempLevel === 'red'
        ? 'linear-gradient(90deg, #ef4444, #dc2626)'
        : tempLevel === 'yellow'
          ? 'linear-gradient(90deg, #06b6d4, #f59e0b)'
          : 'linear-gradient(90deg, #06b6d4, #10b981)';
    triggerBarFill(barTemp, animate);
  }
  document.getElementById('detail-temp').textContent = hasGlare
    ? '☀️ Laagstaande zon op route'
    : `Gevoelstemp tot ${fmtNum(minApp, 1)} °C`;

  // Gear advice banner + compact 4-zone rows + accessory chips
  const req = gearAdvice?.requirementSummary;
  const gearItems = Array.isArray(gearAdvice?.items) ? gearAdvice.items : Array.isArray(gearAdvice) ? gearAdvice : [];
  const mainGear = gearItems.filter((g) => !g.isAccessory);
  const extraGear = gearItems.filter((g) => g.isAccessory);

  const bannerEl = document.getElementById('cockpit-gear-banner');
  if (bannerEl) {
    if (req) {
      const closetBadgeLabel = req.closetStatus === 'green' ? 'Gedekt' : req.closetStatus === 'yellow' ? 'Let op' : 'Ontbreekt';
      bannerEl.innerHTML = `
        <div class="gear-requirement-banner ${escapeHtml(req.closetStatus)}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:0.88rem;">${escapeHtml(req.weatherHeadline)}</strong>
            <span class="status-badge ${badgeClass(req.closetStatus)}">${closetBadgeLabel}</span>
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
      bannerEl.innerHTML = '';
    }
  }

  const rowBadgeMap = {
    owned: '<span class="status-badge status-green">✓ Gedekt</span>',
    layered: '<span class="status-badge status-blue">Met laag</span>',
    warn: '<span class="status-badge status-yellow">Compromis</span>',
    missing: '<span class="status-badge status-red">Ontbreekt</span>',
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
        <span class="gear-extras-label">Extra's onderweg:</span>
        <div class="gear-extras-chips">
          ${extraGear
            .map((g) => {
              const label = g.shortLabel || g.title;
              const suffix = g.status === 'owned' ? ' ✓' : ' · aanbevolen';
              return `<span class="gear-extra-chip ${g.status || 'owned'}" title="${escapeHtml(g.missingHint || g.reason)}">${g.emoji} ${escapeHtml(label)}${suffix}</span>`;
            })
            .join('')}
        </div>
      `;
    } else {
      extrasEl.innerHTML = '';
    }
  }

  // Live weather hero + Heen/Terug snapshot + Fuel & Sparkline
  const cur = originForecast?.current || {};
  const curWmo = getWmoInfo(cur.weather_code ?? 1);
  const curHourVis = originForecast?.hourly?.visibility?.[0];
  const curTempVal = cur.temperature_2m ?? minT;
  const curAppVal = cur.apparent_temperature ?? minApp;
  document.getElementById('live-city-subtitle').textContent = `${profile.route.origin.name} nu · ${effectivePrices.modeLabel}`;

  const renderLegMini = (dirLabel, emoji, trip) => `
    <div class="commute-leg-card">
      <div class="commute-leg-top">
        <span>${emoji} ${dirLabel} <span class="mono">${escapeHtml(trip.departureClock)}</span></span>
        <span class="status-badge ${badgeClass(trip.verdict)} mono">${hidePoints ? verdictLabel(trip.verdict) : `${trip.score} pt`}</span>
      </div>
      <div class="commute-leg-detail">
        <strong class="mono">${fmtNum(trip.summary.minTemp, 0)}–${fmtNum(trip.summary.maxTemp, 0)} °C</strong>
        <span>· ${escapeHtml(trip.rainExposure?.shortLabel || 'Droog')}${trip.summary.maxRainMm >= 0.1 ? ` (${fmtNum(trip.summary.maxRainMm, 1)} mm)` : ''}</span>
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
    ? `Motor ${fmtEur(fuelComparison.dailyDiff, 2)}/dag goedkoper`
    : `Auto ${fmtEur(Math.abs(fuelComparison.dailyDiff), 2)}/dag goedkoper`;

  document.getElementById('cockpit-live-fuel-wrap').innerHTML = `
    <div class="live-weather-hero">
      <div class="live-weather-primary">
        <span class="live-weather-emoji">${curWmo.emoji}</span>
        <div>
          <div class="m3-display-kpi mono">${fmtNum(curTempVal, 1)} °C</div>
          <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">
            ${escapeHtml(curWmo.label)} · Gevoel <strong class="mono">${fmtNum(curAppVal, 0)} °C</strong>
          </div>
        </div>
      </div>
      <div class="live-specs-strip">
        <div class="live-spec-item">
          <span class="live-spec-label">Wind / Stoot</span>
          <strong class="mono">${Math.round(cur.wind_speed_10m ?? WEATHER_DEFAULTS.fallbackCurrentWindKmh)} / ${Math.round(cur.wind_gusts_10m ?? WEATHER_DEFAULTS.fallbackCurrentGustsKmh)} km/u</strong>
        </div>
        <div class="live-spec-item">
          <span class="live-spec-label">Zicht / Druk</span>
          <strong class="mono">${curHourVis ? Math.round(curHourVis / 1000) : '>10'} km · ${Math.round(cur.surface_pressure ?? WEATHER_DEFAULTS.fallbackPressureHpa)} hPa</strong>
        </div>
      </div>
    </div>

    <div class="commute-compare-panel">
      <div class="commute-leg-grid">
        ${renderLegMini('Heen', '🌅', morningTrip)}
        ${renderLegMini('Terug', '🌆', eveningTrip)}
      </div>
      ${
        bestAltEntry
          ? `<button class="cockpit-alt-tip" type="button" data-cockpit-apply-alt="${bestAltEntry.dir}:${Number(bestAltEntry.alt.shiftMin)}">
               <span>💡 Tip: vertrek ${bestAltEntry.dir === 'morning' ? 'heen' : 'terug'} om <strong class="mono">${escapeHtml(bestAltEntry.alt.clockTime)}</strong> (${escapeHtml(bestAltEntry.alt.label)}) voor een betere rit</span>
               <span style="font-weight:800;">Pas aan →</span>
             </button>`
          : ''
      }
    </div>

    <div class="cockpit-fuel-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span style="font-weight:700; font-size:0.86rem;">⛽ ${escapeHtml(effectivePrices.modeLabel)}</span>
        <span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'} mono">${savingsText}</span>
      </div>
      <div class="cockpit-fuel-grid">
        <div class="cockpit-vehicle-box">
          <div class="cockpit-vehicle-name">🏍️ ${escapeHtml(fuelComparison.moto.name)}</div>
          <strong class="mono">Volle tank ${fmtEur(fuelComparison.moto.fullTankCost)}</strong>
          <div class="cockpit-vehicle-sub">Dagretour <span class="mono">${fmtEur(fuelComparison.moto.roundTripCost)}</span> · ~${fuelComparison.moto.rangeKm} km</div>
        </div>
        <div class="cockpit-vehicle-box">
          <div class="cockpit-vehicle-name">🚗 ${escapeHtml(fuelComparison.car.name)}</div>
          <strong class="mono">Volle tank ${fmtEur(fuelComparison.car.fullTankCost)}</strong>
          <div class="cockpit-vehicle-sub">Dagretour <span class="mono">${fmtEur(fuelComparison.car.roundTripCost)}</span> · ~${fuelComparison.car.rangeKm} km</div>
        </div>
      </div>
      ${renderMiniFuelSparkline(fuelData?.series, effectivePrices.euro95)}
    </div>
  `;

  renderHourlyStrip(originForecast, profile, animate);
  renderDailyForecast(originForecast, profile, animate, hidePoints);
}

function renderHourlyStrip(forecast, profile, animate = true) {
  const container = document.getElementById('hourly-strip');
  const h = forecast?.hourly;
  if (!h?.time?.length) {
    container.innerHTML = '<p class="card-subtitle">Geen uurdata beschikbaar.</p>';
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
      topBadge = '<span class="hour-badge-top nu">NU</span>';
    } else if (isCommute) {
      topBadge = `<span class="hour-badge-top commute">${hr === morningH ? 'HEEN' : 'TERUG'}</span>`;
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
      <div class="hour-pill ${isNow ? 'now' : ''} ${isCommute ? 'commute-mark' : ''} ${animate ? 'anim-stagger' : ''}" style="--stagger-idx:${slice.length};">
        ${topBadge}
        <span class="hour-time mono">${timeStr}</span>
        <span class="hour-icon" title="${escapeHtml(wmo.label)}">${wmo.emoji}</span>
        <strong class="hour-temp mono">${Math.round(h.temperature_2m?.[i] ?? 0)}°</strong>
        ${precipHtml}
      </div>
    `);
  }
  container.innerHTML = slice.join('');
}

function renderDailyForecast(forecast, profile, animate = true, hidePoints = true) {
  const container = document.getElementById('daily-forecast-list');
  const d = forecast?.daily;
  if (!d?.time?.length) {
    container.innerHTML = '<p class="card-subtitle">Geen 7-daagse data beschikbaar.</p>';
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
      const dayName = i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAY_SHORT_FMT.format(dt);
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
          <span style="font-size:1.25rem; text-align:center;" title="${escapeHtml(wmo.label)}">${wmo.emoji}</span>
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
          ${hidePoints ? '' : `<span class="status-badge ${badgeClass(estEval.verdict)} mono">${estEval.score} pt</span>`}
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

  // Corridor preset select populate once
  const presetSel = document.getElementById('route-preset-select');
  if (presetSel.options.length <= 1) {
    for (const p of COMMUTE_PRESETS) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      presetSel.appendChild(opt);
    }
  }

  // Workdays chips
  document.getElementById('workdays-chips').innerHTML = WORKDAY_OPTIONS
    .map(
      (item) => `
      <button class="m3-chip ${route.workdays.includes(item.d) ? 'selected' : ''}" type="button" data-workday="${item.d}">
        ${item.label}
      </button>`
    )
    .join('');

  // Direction Segmented
  document.querySelectorAll('#trip-direction-seg .m3-seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tripTab === activeTripTab);
  });

  const trip = activeTripTab === 'evening' ? dayScore.eveningTrip : dayScore.morningTrip;
  document.getElementById('route-meta-badge').textContent =
    `${fmtNum(trip.distanceKm, 1)} km · ~${trip.durationMin} min · ${trip.checkpoints.length} punten`;
  document.getElementById('route-checkpoints-subtitle').textContent =
    `${trip.origin.name} → ${trip.destination.name} · ${trip.departureClock} → ${trip.arrivalClock}`;

  const hidePoints = Boolean(ctx.state?.settings?.hideIntermediateScores);

  // Alternatives row
  document.getElementById('route-alternatives-row').innerHTML = (trip.alternatives || [])
    .map(
      (alt) => `
      <button class="alt-chip ${alt.shiftMin === 0 ? 'current' : ''} ${alt.bestAlternative ? 'recommended' : ''}"
              type="button" data-alt-shift="${Number(alt.shiftMin)}" title="Klik om vertrektijd aan te passen naar ${escapeHtml(alt.clockTime)} (${fmtNum(alt.maxRainMm, 1)} mm)">
        <span style="font-weight:700;">${escapeHtml(alt.label)} · ${escapeHtml(alt.clockTime)}</span>
        <span class="mono" style="font-weight:800;">${hidePoints ? verdictLabel(alt.verdict) : `${alt.score} pt`}</span>
        ${alt.bestAlternative ? '<span style="font-size:0.68rem; font-weight:800;">★ Beste optie</span>' : ''}
      </button>`
    )
    .join('');

  // 15-Minute Checkpoint Cards
  const weakestIdx = trip.weakestCheckpoint?.index ?? -1;
  const animateRoute = ctx.animate !== false;
  document.getElementById('route-checkpoints-list').innerHTML = trip.checkpoints
    .map((cp, idx) => {
      const ev = cp.evaluation;
      const w = cp.weather;
      const wmo = getWmoInfo(w.wmoCode);
      const isWeakest = cp.index === weakestIdx;
      const tag = cp.isStart ? 'Start' : cp.isEnd ? 'Aankomst' : `+${cp.offsetMin} min`;

      return `
        <article class="checkpoint-card ${isWeakest ? 'weakest' : ''} ${animateRoute ? 'anim-stagger' : ''}" style="--stagger-idx:${idx};">
          <div class="checkpoint-time-col">
            <span class="checkpoint-clock mono">${escapeHtml(cp.clockTime)}</span>
            <span class="checkpoint-offset">${escapeHtml(tag)} · ${fmtNum(cp.kmAtPoint, 1)} km</span>
            ${isWeakest ? '<span class="status-badge status-neutral" style="margin-top:4px; font-size:0.68rem;">Zwakste punt</span>' : ''}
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
                <span class="wind-arrow" style="transform: rotate(${w.windDirDeg}deg);" title="Windrichting ${Math.round(w.windDirDeg)}°">↓</span>
                <span class="mono">${Math.round(w.gustsKmh)} km/u</span>
                <span style="color:var(--md-sys-color-on-surface-variant);">(zij ${cp.crosswindKmh})</span>
              </span>
              <span class="cp-stat mono">🛣️ Grip ${ev.grip.percent}%</span>
              ${cp.solarGlare?.hasGlare ? '<span class="status-badge status-yellow">☀️ Laagstaande zon</span>' : ''}
            </div>

            ${
              ev.deductions.length
                ? `<div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">
                     ${ev.deductions.map((d) => `• ${escapeHtml(d.title)}${hidePoints ? '' : ` (${d.points} pt)`}`).join(' &nbsp; ')}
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
}

  function renderGarageView(ctx) {
  const { profile, fuelData, effectivePrices, fuelComparison, fuelSettings, animate = true } = ctx;

  document.getElementById('fuel-source-subtitle').textContent =
    `${effectivePrices.modeLabel}`;

  document.querySelectorAll('#pump-mode-seg .m3-seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.pumpMode === fuelSettings.pumpMode);
  });

  // Pump mode extra controls
  const controlsWrap = document.getElementById('pump-mode-controls');
  if (fuelSettings.pumpMode === 'unmanned') {
    const uBounds = VALIDATION_BOUNDS.unmannedDiscountSlider;
    controlsWrap.innerHTML = `
      <div class="m3-slider-row">
        <div class="m3-slider-header">
          <span>Gemiddelde korting onbemande pomp t.o.v. CBS-adviesprijs</span>
          <span class="mono">-${Math.round(fuelSettings.unmannedDiscount * 100)} cent / liter</span>
        </div>
        <input class="m3-range" id="slider-unmanned-discount" type="range" min="${uBounds.min}" max="${uBounds.max}" step="${uBounds.step}" value="${fuelSettings.unmannedDiscount}" />
      </div>
    `;
  } else if (fuelSettings.pumpMode === 'manual') {
    const mBounds = VALIDATION_BOUNDS.manualFuelPrice;
    controlsWrap.innerHTML = `
      <div class="grid-3">
        <div class="m3-field">
          <label for="input-manual-e95">${escapeHtml(FUEL_TYPES_META.euro95.label)} €/L</label>
          <input class="m3-input mono" id="input-manual-e95" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.euro95}" />
        </div>
        <div class="m3-field">
          <label for="input-manual-e98">${escapeHtml(FUEL_TYPES_META.super98.label)} €/L</label>
          <input class="m3-input mono" id="input-manual-e98" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.super98}" />
        </div>
        <div class="m3-field">
          <label for="input-manual-diesel">Diesel €/L</label>
          <input class="m3-input mono" id="input-manual-diesel" type="number" step="${mBounds.step}" min="${mBounds.min}" max="${mBounds.max}" value="${fuelSettings.manualPrices.diesel}" />
        </div>
      </div>
    `;
  } else {
    controlsWrap.innerHTML = '';
  }

  // Liter prices KPI cards
  document.getElementById('fuel-liter-prices-grid').innerHTML = `
    <div class="metric-tile">
      <div class="metric-tile-top"><span>Euro 95 (E10)</span><span class="status-badge status-neutral">${escapeHtml(fuelSettings.pumpMode === 'unmanned' ? 'Onbemand' : 'Koers')}</span></div>
      <div class="metric-value mono">${fmtEur(effectivePrices.euro95, 3)}</div>
      <div class="metric-detail">CBS landelijk: ${fmtEur(fuelData.latest.euro95, 3)} / liter</div>
    </div>
    <div class="metric-tile">
      <div class="metric-tile-top"><span>Super Plus 98 (E5)</span><span class="status-badge status-neutral">Pure benzine</span></div>
      <div class="metric-value mono">${fmtEur(effectivePrices.super98, 3)}</div>
      <div class="metric-detail">CBS landelijk: ${fmtEur(fuelData.latest.super98, 3)} / liter</div>
    </div>
    <div class="metric-tile">
      <div class="metric-tile-top"><span>Diesel (B7)</span><span class="status-badge status-neutral">Koers</span></div>
      <div class="metric-value mono">${fmtEur(effectivePrices.diesel, 3)}</div>
      <div class="metric-detail">CBS landelijk: ${fmtEur(fuelData.latest.diesel, 3)} / liter</div>
    </div>
  `;

  // Garage Motorcycle & Car cards
  renderVehicleEditorCard('garage-moto-card', 'motorcycle', '🏍️ Mijn Motor', VEHICLE_PRESETS.motorcycles, profile.garage.motorcycle);
  renderVehicleEditorCard('garage-car-card', 'car', '🚗 Vergelijkings-auto', VEHICLE_PRESETS.cars, profile.garage.car);

  // Sliders
  document.getElementById('slider-workdays-week').value = String(fuelSettings.workdaysPerWeek);
  document.getElementById('label-workdays-week').textContent = `${fuelSettings.workdaysPerWeek} dagen/wk`;
  document.getElementById('slider-moto-share').value = String(fuelSettings.motoSharePercent);
  document.getElementById('label-moto-share').textContent = `${fuelSettings.motoSharePercent}%`;

  document.getElementById('fuel-comparison-subtitle').textContent =
    `Enkele rit ${fmtNum(fuelComparison.distanceOneWayKm, 1)} km · Dagretour ${fmtNum(fuelComparison.distanceRoundTripKm, 1)} km`;

  const { moto, car, dailyDiff, monthlyDiff, annualDiff, annualMotoDays } = fuelComparison;
  const motoCheaper = dailyDiff >= 0;

  document.getElementById('fuel-comparison-cards').innerHTML = `
    <div class="metric-tile">
      <div class="metric-tile-top"><span>Volle tank ${escapeHtml(moto.name)}</span><span class="status-badge status-neutral">${moto.tankLiters} L</span></div>
      <div class="metric-value mono">${fmtEur(moto.fullTankCost)}</div>
      <div class="metric-detail">Reserve (80%): ${fmtEur(moto.reserveFillCost)} · Actieradius ~${moto.rangeKm} km (${moto.tripsPerFullTank} retours)</div>
    </div>

    <div class="metric-tile">
      <div class="metric-tile-top"><span>Volle tank ${escapeHtml(car.name)}</span><span class="status-badge status-neutral">${car.tankLiters} L</span></div>
      <div class="metric-value mono">${fmtEur(car.fullTankCost)}</div>
      <div class="metric-detail">Reserve (80%): ${fmtEur(car.reserveFillCost)} · Actieradius ~${car.rangeKm} km (${car.tripsPerFullTank} retours)</div>
    </div>

    <div class="metric-tile">
      <div class="metric-tile-top"><span>Woon-werk Dagretour</span><span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'}">${motoCheaper ? 'Motor goedkoper' : 'Auto goedkoper'}</span></div>
      <div class="metric-value mono">${fmtEur(moto.roundTripCost)} <span style="font-size:0.85rem; font-weight:600; opacity:0.7;">vs ${fmtEur(car.roundTripCost)}</span></div>
      <div class="metric-detail">Enkele rit: Motor ${fmtEur(moto.singleTripCost)} · Auto ${fmtEur(car.singleTripCost)}</div>
    </div>

    <div class="metric-tile">
      <div class="metric-tile-top"><span>Verschil op jaarbasis (${annualMotoDays} motordagen)</span><span class="status-badge ${motoCheaper ? 'status-green' : 'status-yellow'}">${motoCheaper ? 'Besparing' : 'Meerkosten'}</span></div>
      <div class="metric-value mono">${motoCheaper ? '+' : '-'}${fmtEur(Math.abs(annualDiff))}</div>
      <div class="metric-detail">Per maand: ${motoCheaper ? '+' : '-'}${fmtEur(Math.abs(monthlyDiff))} (${fmtNum(moto.consumption, 1)} vs ${fmtNum(car.consumption, 1)} L/100km)</div>
    </div>
  `;

  // Trend chart
  document.querySelectorAll('#fuel-range-seg .m3-seg-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.fuelRange) === Number(fuelSettings.chartRange));
  });
  renderFuelSvgChart(fuelData.series, fuelSettings.chartRange, animate);
}

function renderVehicleEditorCard(containerId, kind, title, presets, vehicle) {
  const el = document.getElementById(containerId);
  const consBounds = kind === 'motorcycle' ? VALIDATION_BOUNDS.motoConsumption : VALIDATION_BOUNDS.carConsumption;
  const tankBounds = kind === 'motorcycle' ? VALIDATION_BOUNDS.motoTankLiters : VALIDATION_BOUNDS.carTankLiters;
  el.innerHTML = `
    <div class="card-header">
      <div>
        <h3 class="card-title">${title}</h3>
        <p class="card-subtitle">Kies een preset of stel je exacte verbruik &amp; tankinhoud in</p>
      </div>
    </div>

    <div class="m3-field">
      <label for="preset-${kind}">Snelle preset</label>
      <select class="m3-select" id="preset-${kind}" data-vehicle-preset="${kind}">
        <option value="custom">Aangepast voertuig</option>
        ${presets
          .map(
            (p) => `<option value="${p.id}" ${vehicle.presetId === p.id ? 'selected' : ''}>${escapeHtml(p.name)} (${fmtNum(p.consumption, 1)} L/100km)</option>`
          )
          .join('')}
      </select>
    </div>

    <div class="m3-field">
      <label for="name-${kind}">Voertuignaam</label>
      <input class="m3-input" id="name-${kind}" data-vehicle-field="${kind}:name" type="text" maxlength="${VALIDATION_BOUNDS.maxStringLength}" value="${escapeHtml(vehicle.name)}" />
    </div>

    <div class="grid-3">
      <div class="m3-field">
        <label for="cons-${kind}">Verbruik (L/100km)</label>
        <input class="m3-input mono" id="cons-${kind}" data-vehicle-field="${kind}:consumption" type="number" step="${consBounds.step}" min="${consBounds.min}" max="${consBounds.max}" value="${vehicle.consumption}" />
      </div>
      <div class="m3-field">
        <label for="tank-${kind}">Tankinhoud (L)</label>
        <input class="m3-input mono" id="tank-${kind}" data-vehicle-field="${kind}:tankLiters" type="number" step="${tankBounds.step}" min="${tankBounds.min}" max="${tankBounds.max}" value="${vehicle.tankLiters}" />
      </div>
      <div class="m3-field">
        <label for="fuel-${kind}">Brandstof</label>
        <select class="m3-select" id="fuel-${kind}" data-vehicle-field="${kind}:fuelType">
          ${Object.values(FUEL_TYPES_META)
            .map((ft) => `<option value="${escapeHtml(ft.key)}" ${vehicle.fuelType === ft.key ? 'selected' : ''}>${escapeHtml(ft.label)}</option>`)
            .join('')}
        </select>
      </div>
    </div>
  `;
}

function formatChartDate(dateStr, formatter) {
  const dt = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return String(dateStr || '');
  return formatter.format(dt);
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
    wrap.innerHTML = '<p class="card-subtitle">Onvoldoende datapunten.</p>';
    return;
  }

  const activeMeta = FUEL_SERIES_META.filter((m) => visibleFuelSeries.has(m.key));
  const effectiveMeta = activeMeta.length ? activeMeta : [FUEL_SERIES_META[0]];
  const primaryMeta = effectiveMeta.find((m) => m.key === 'euro95') || effectiveMeta[0];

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
    const isVisible = visibleFuelSeries.has(m.key);
    const first = Number(slice[0][m.key] ?? 0);
    const last = Number(slice[slice.length - 1][m.key] ?? 0);
    const delta = last - first;
    const pct = first > 0 ? (delta / first) * 100 : 0;
    const deltaCls = delta < -0.004 ? 'down' : delta > 0.004 ? 'up' : 'flat';
    const arrow = delta < -0.004 ? '↓' : delta > 0.004 ? '↑' : '→';
    const deltaTxt =
      Math.abs(delta) < 0.005
        ? 'Stabiel'
        : `${arrow} ${delta > 0 ? '+' : '-'}${fmtEur(Math.abs(delta), 2)} (${pct > 0 ? '+' : ''}${fmtNum(pct, 1)}%)`;

    return `
      <button class="fuel-series-pill ${isVisible ? 'active' : 'inactive'}" type="button" data-fuel-series="${m.key}" style="--series-color:${m.colorVar};" aria-pressed="${isVisible}" title="Toon of verberg ${escapeHtml(m.label)}">
        <span class="fuel-series-left">
          <span class="fuel-series-dot"></span>
          <span class="fuel-series-meta">
            <span class="fuel-series-name">${escapeHtml(m.label)}</span>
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

  // 4. HTML X-as labels (5 Nederlandse datums)
  const lastIdx = slice.length - 1;
  const rawTickIndices = [0, Math.round(lastIdx * 0.25), Math.round(lastIdx * 0.5), Math.round(lastIdx * 0.75), lastIdx];
  const tickIndices = [...new Set(rawTickIndices)].sort((a, b) => a - b);
  const xLabelsHtml = tickIndices
    .map((idx, pos) => {
      const edgeCls = pos === 0 ? 'edge-start' : pos === tickIndices.length - 1 ? 'edge-end' : '';
      return `<span class="fuel-x-label ${edgeCls}" style="left:${xPct(idx).toFixed(3)}%;">${escapeHtml(formatChartDate(slice[idx].date, CHART_DATE_SHORT))}</span>`;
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

        <div class="fuel-plot-stage" id="fuel-plot-stage" role="img" aria-label="Brandstofprijstrend over ${slice.length} dagen">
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
        <span><strong>${escapeHtml(primaryMeta.shortLabel)}</strong> · ${slice.length} dagen</span>
        <div class="fuel-summary-stats">
          <span>Laagste: <strong class="mono">${fmtEur(minPt.val, 3)}</strong> (${escapeHtml(formatChartDate(minPt.date, CHART_DATE_SHORT))})</span>
          <span>Gemiddeld: <strong class="mono">${fmtEur(avgVal, 3)}</strong></span>
          <span>Hoogste: <strong class="mono">${fmtEur(maxPt.val, 3)}</strong> (${escapeHtml(formatChartDate(maxPt.date, CHART_DATE_SHORT))})</span>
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
      <div class="fuel-tooltip-date">${escapeHtml(formatChartDate(pt.date, CHART_DATE_LONG))}</div>
      ${effectiveMeta
        .map(
          (m) => `
          <div class="fuel-tooltip-row">
            <span class="fuel-tooltip-label">
              <span class="fuel-tooltip-swatch" style="background:${m.colorVar};"></span>
              <span>${escapeHtml(m.shortLabel)}</span>
            </span>
            <strong class="mono">${fmtEur(pt[m.key], 3)}</strong>
          </div>`
        )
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
    it.rainRating === 'light_shower' ? '🌦️ Kort buitje oké' : '☀️ Alleen droog';
  return `
    <div class="wardrobe-item-card ${isGoretex ? 'goretex' : ''}">
      <div class="wardrobe-item-top">
        <strong class="wardrobe-item-name">${isGoretex ? '💧 ' : ''}${escapeHtml(it.label)}</strong>
        <div class="wardrobe-item-actions">
          <button class="wardrobe-icon-btn" type="button" data-item-edit="${escapeHtml(it.id)}" title="Naam, eigenschappen of temperatuurbereik bewerken">✏️</button>
          <button class="wardrobe-icon-btn danger" type="button" data-item-delete="${escapeHtml(it.id)}" title="Verwijder uit kast">×</button>
        </div>
      </div>
      <div class="wardrobe-item-pills">
        ${
          isGoretex
            ? '<span class="wardrobe-mini-pill wp-badge">Gore-Tex / 100%</span>'
            : `<button class="wardrobe-mini-pill ${it.rainRating === 'light_shower' ? 'active' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:rainRating" title="Wissel tussen alleen droog en kort buitje (5–10 min)">${rainToggleLabel}</button>`
        }
        ${
          zoneCfg.canHaveRemovableThermal
            ? `<button class="wardrobe-mini-pill ${it.removableThermal ? 'active' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:removableThermal" title="Uitneembare thermovoering (verruimt naar 1 seizoen kouder)">+ Thermo</button>`
            : ''
        }
        ${
          zoneCfg.canBeHeated
            ? `<button class="wardrobe-mini-pill ${it.heated ? 'active-warm' : ''}" type="button" data-item-toggle="${escapeHtml(it.id)}:heated" title="Elektrisch verwarmd">🔥 Verwarmd</button>`
            : ''
        }
        ${
          customRange
            ? `<button class="wardrobe-mini-pill active mono" type="button" data-item-edit="${escapeHtml(it.id)}" title="Eigen temperatuurbereik">${escapeHtml(customRange)}</button>`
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

  // 1. Startpresets
  const presetsWrap = document.getElementById('wardrobe-presets-row');
  if (presetsWrap) {
    presetsWrap.innerHTML = Object.values(WARDROBE_PRESETS)
      .map((preset) => {
        const active = isPresetActive(wardrobe, preset);
        return `
          <button class="m3-chip ${active ? 'selected' : ''}" type="button" data-wardrobe-preset="${preset.id}" title="${escapeHtml(preset.desc)}">
            <span>${escapeHtml(preset.label)}</span>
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
      optimal: { cls: 'status-green', txt: 'Volledig' },
      layered: { cls: 'status-blue', txt: 'Met laag' },
      compromise: { cls: 'status-yellow', txt: 'Compromis' },
      missing: { cls: 'status-red', txt: 'Ontbreekt' },
    };
    const rainCols = [
      { id: 'DRY', label: '☀️ Droog' },
      { id: 'LIGHT_RAIN', label: '🌦️ Klein buitje' },
      { id: 'REAL_RAIN', label: '🌧️ Echte regen' },
    ];
    coverageWrap.innerHTML = coverage
      .map((row) => {
        const colsHtml = rainCols
          .map((rc) => {
            const c = row.cells[rc.id];
            const sm = statusMap[c.status] || statusMap.missing;
            const titleHint = c.missingLabels.length ? `Let op / ontbreekt: ${c.missingLabels.join(', ')}` : 'Alle 4 zones gedekt';
            return `
              <div class="coverage-cell" title="${escapeHtml(titleHint)}">
                <span class="coverage-rain-label">${rc.label}</span>
                <span class="status-badge ${sm.cls}">${sm.txt} (${c.coveredCount}/4)</span>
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
  if (winterLabel) winterLabel.textContent = `< ${t.winterMaxC} °C = Winter`;
  if (midLabel) midLabel.textContent = `${t.winterMaxC} – ${t.midMaxC} °C · > ${t.midMaxC} °C zomer`;

  // 4. 4-Zone 3x2 Matrix (Zomer/Mid/Winter x Regulier/Gore-Tex)
  const zonesWrap = document.getElementById('wardrobe-zones-wrap');
  if (zonesWrap) {
    const seasonRanges = {
      summer: `> ${t.midMaxC} °C`,
      mid: `${t.winterMaxC}–${t.midMaxC} °C`,
      winter: `< ${t.winterMaxC} °C`,
    };
    zonesWrap.innerHTML = WARDROBE_CONFIG.zones.map((zoneCfg) => {
      const zoneItems = wardrobe.items.filter((it) => it.zone === zoneCfg.id);
      const rowsHtml = WARDROBE_CONFIG.seasons
        .map((seasonCfg) => {
          const regularItems = zoneItems.filter(
            (it) => it.season === seasonCfg.id && it.rainRating !== 'waterproof'
          );
          const wpItems = zoneItems.filter(
            (it) => it.season === seasonCfg.id && it.rainRating === 'waterproof'
          );

          const regularCellHtml = regularItems.length
            ? regularItems.map((it) => renderWardrobeItemCard(it, zoneCfg, false)).join('')
            : `<button class="wardrobe-add-cell-btn" type="button" data-wardrobe-quick-add="${zoneCfg.id}:${seasonCfg.id}:regular">+ Regulier toevoegen</button>`;

          const wpCellHtml = wpItems.length
            ? wpItems.map((it) => renderWardrobeItemCard(it, zoneCfg, true)).join('')
            : `<button class="wardrobe-add-cell-btn goretex" type="button" data-wardrobe-quick-add="${zoneCfg.id}:${seasonCfg.id}:waterproof">+ Gore-Tex toevoegen</button>`;

          return `
            <div class="wardrobe-matrix-row">
              <div class="wardrobe-season-label">
                <strong>${seasonCfg.emoji} ${escapeHtml(seasonCfg.label)}</strong>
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
              <strong style="font-size:1rem;">${escapeHtml(zoneCfg.label)}</strong>
              <span class="status-badge status-neutral mono">${zoneItems.length} item${zoneItems.length === 1 ? '' : 's'}</span>
            </div>
            <button class="m3-btn m3-btn-tonal" style="height:34px; padding:0 14px; font-size:0.8rem;" type="button" data-wardrobe-add-zone="${zoneCfg.id}">+ Extra ${escapeHtml(zoneCfg.singular.toLowerCase())}</button>
          </div>
          <div class="wardrobe-matrix">
            <div class="wardrobe-matrix-head">
              <span>Seizoen</span>
              <span>☀️ / 🌦️ Regulier (droog of kort buitje)</span>
              <span>💧 Waterdicht (Gore-Tex)</span>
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
        const chipsHtml = grp.items
          .map((g) => {
            const owned = Boolean(wardrobe.extras[g.id]);
            return `
              <button class="m3-chip ${owned ? 'selected' : ''}" type="button" data-wardrobe-extra="${g.id}">
                <span>${g.emoji}</span>
                <span>${escapeHtml(g.label)}</span>
                ${owned ? '<strong>✓</strong>' : ''}
              </button>
            `;
          })
          .join('');
        return `
          <div class="wardrobe-extras-group">
            <p class="card-subtitle" style="margin-bottom:8px; font-weight:700;">${escapeHtml(grp.title)}</p>
            <div class="gear-toggle-grid">${chipsHtml}</div>
          </div>
        `;
      })
      .join('');
  }
}

  function populateWardrobeItemDialog(item, isNew = false, defaultZone = 'jacket') {
  const zoneId = item?.zone || defaultZone || 'jacket';
  const zoneCfg = WARDROBE_CONFIG.zones.find((z) => z.id === zoneId) || WARDROBE_CONFIG.zones[0];

  document.getElementById('wardrobe-dialog-title').textContent = isNew
    ? 'Nieuw kledingstuk toevoegen'
    : 'Kledingstuk bewerken';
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
              <strong>${escapeHtml(p.name)}</strong>
              <div style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(p.riderTag)}</div>
            </div>
            ${isActive ? '<span class="status-badge status-green">Actief</span>' : ''}
          </div>
          <div style="font-size:0.8rem; color:var(--md-sys-color-on-surface-variant);">
            <div>🛣️ ${escapeHtml(p.route.origin.name)} → ${escapeHtml(p.route.destination.name)} (${p.route.morningTime} / ${p.route.eveningTime})</div>
            <div>🏍️ ${escapeHtml(p.garage.motorcycle.name)} (${fmtNum(p.garage.motorcycle.consumption, 1)} L/100km)</div>
            <div>🧥 ${totalItems} kledingstukken (${wpCount} Gore-Tex)</div>
          </div>
          ${
            state.profiles.length > 1
              ? `<div style="display:flex; justify-content:flex-end;">
                   <button class="m3-btn m3-btn-text" style="height:30px; font-size:0.78rem; color:var(--m3-status-red-main);" type="button" data-delete-profile="${escapeHtml(p.id)}">Verwijder</button>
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
        <span class="status-badge status-neutral mono">👕 ${totalCount} items totaal</span>
        <span class="status-badge status-blue mono">💧 ${wpCount} waterdicht (Gore-Tex)</span>
        <span class="status-badge status-neutral mono">☀️ ${regCount} regulier</span>
        <span class="status-badge status-neutral mono">☔ ${activeExtras} extra lagen/opties</span>
        <span class="status-badge status-neutral mono">🌡️ Winter &lt; ${w.tempThresholds.winterMaxC}° · Mid ${w.tempThresholds.winterMaxC}–${w.tempThresholds.midMaxC}° · Zomer &gt; ${w.tempThresholds.midMaxC}°</span>
      </div>
    `;
  }

  // Split Morning vs Evening Rain Tolerance
  const renderTolColumn = (containerId, direction, currentId) => {
    document.getElementById(containerId).innerHTML = Object.values(TRIP_RAIN_TOLERANCES)
      .map((tol) => {
        const active = currentId === tol.id;
        return `
          <button class="tolerance-option ${active ? 'active' : ''}" type="button" data-trip-tolerance="${direction}:${tol.id}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong style="font-size:0.88rem;">${escapeHtml(tol.label)}</strong>
              ${active ? '<span class="status-badge status-blue">Gekozen</span>' : ''}
            </div>
            <span style="font-size:0.78rem; color:var(--md-sys-color-on-surface-variant);">${escapeHtml(tol.desc)}</span>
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
  document.getElementById('label-max-gusts').textContent = `${profile.preferences.maxGusts} km/u`;
}

  function renderSimpleMode(ctx) {
  const { dayScore, profile, fuelComparison, dayMode, state } = ctx;
  const hidePoints = Boolean(state?.settings?.hideIntermediateScores);
  document.getElementById('simple-route-label').textContent =
    `${profile.route.origin.name} → ${profile.route.destination.name} · ${dayMode === 'next_workday' ? 'Volgende werkdag' : 'Vandaag'}`;

  const wp = dayScore.weakestTrip?.weakestCheckpoint;
  document.getElementById('simple-hero-content').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:24px; flex-wrap:wrap;">
      <div>
        <div style="font-size:0.9rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; opacity:0.8;">Grip Score</div>
        <div class="mono" style="font-size:clamp(4rem, 11vw, 7rem); font-weight:800; line-height:0.95;">${dayScore.score}<span style="font-size:0.32em; opacity:0.7;">/100</span></div>
      </div>
      <div style="flex:1; min-width:240px;">
        <h2 style="font-size:clamp(1.8rem, 4vw, 3rem); font-weight:800; line-height:1.1;">${escapeHtml(dayScore.verdictMeta.headline)}</h2>
        <p style="font-size:1.05rem; margin-top:8px;">${escapeHtml(dayScore.verdictMeta.subline)}</p>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
      <div class="m3-card elevated">
        <strong>Heenrit (${escapeHtml(dayScore.morningTrip.departureClock)})</strong>
        <div class="mono" style="font-size:1.4rem; font-weight:800;">${hidePoints ? verdictLabel(dayScore.morningTrip.verdict) : `${dayScore.morningTrip.score} pt`} · ${fmtNum(dayScore.morningTrip.summary.maxRainMm, 1)} mm</div>
        <span class="card-subtitle">Min ${fmtNum(dayScore.morningTrip.summary.minTemp, 1)} °C · Stoot ${Math.round(dayScore.morningTrip.summary.maxGustsKmh)} km/u</span>
      </div>
      <div class="m3-card elevated">
        <strong>Terugrit (${escapeHtml(dayScore.eveningTrip.departureClock)})</strong>
        <div class="mono" style="font-size:1.4rem; font-weight:800;">${hidePoints ? verdictLabel(dayScore.eveningTrip.verdict) : `${dayScore.eveningTrip.score} pt`} · ${fmtNum(dayScore.eveningTrip.summary.maxRainMm, 1)} mm</div>
        <span class="card-subtitle">Min ${fmtNum(dayScore.eveningTrip.summary.minTemp, 1)} °C · Stoot ${Math.round(dayScore.eveningTrip.summary.maxGustsKmh)} km/u</span>
      </div>
      <div class="m3-card elevated">
        <strong>Zwakste 15m punt</strong>
        <div style="font-size:1.05rem; font-weight:800;">${wp ? `${escapeHtml(wp.clockTime)} (${escapeHtml(wp.areaLabel)})` : '--'}</div>
        <span class="card-subtitle">Grip ${dayScore.weakestTrip.summary.minGripPercent}% · Ritkosten ${fmtEur(fuelComparison.moto.roundTripCost)}/dag</span>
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
    memory: { cls: 'status-green', label: '⚡ Geheugencache (L1)' },
    storage: { cls: 'status-blue', label: '💾 Lokale cache (L2 · 0 API calls)' },
    network: { cls: 'status-neutral', label: '🌐 Live opgehaald' },
    local: { cls: 'status-neutral', label: '📍 Lokaal traject' },
    fallback: { cls: 'status-yellow', label: '🛡️ Offline fallback' },
  };
  const info = map[status] || map.network;
  return `<span class="status-badge ${info.cls}">${info.label}</span>`;
}

  function renderGuideView(ctx, options = {}) {
  const { dayScore, profile, originForecast, fuelData, state } = ctx;
  const { morningTrip, eveningTrip } = dayScore;
  const category = options.category || 'all';
  const rawQuery = String(options.query || '').trim();
  const qLower = rawQuery.toLowerCase();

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
                      ${d.contextLabel ? `<div style="font-size:0.74rem; opacity:0.75;">Checkpoint: ${escapeHtml(d.contextLabel)}</div>` : ''}
                    </div>
                    <strong class="mono" style="color:var(--m3-status-red-main);">${Number(d.points)} pt</strong>
                  </div>`
                  )
                  .join('')
              : '<div class="deduction-row"><span>✓ Geen aftrekposten op het zwakste 15-minuten punt.</span><strong class="mono">0 pt</strong></div>'
          }
          ${
            bestAlt
              ? `<div style="font-size:0.8rem; padding-top:4px; color:var(--md-sys-color-primary); font-weight:600;">💡 Uitwijktip: vertrek om ${escapeHtml(bestAlt.clockTime)} (${escapeHtml(bestAlt.label)}) voor ${bestAlt.score} / 100.</div>`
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
  const altSpanLabel = `${altOffsets[0]} tot +${altOffsets[altOffsets.length - 1]} min`;

  const wp = dayScore.weakestTrip?.weakestCheckpoint;
  const modelUsed = originForecast?._modelUsed || API_CONFIG.weatherModelLabels.primary;
  const weatherCacheStatus = originForecast?._cacheStatus || 'network';
  const routeCacheStatus = morningTrip?.routeCacheStatus || 'network';
  const fuelCacheStatus = fuelData?._cacheStatus || 'network';
  const fetchedTimeLabel = originForecast?._fetchedAt
    ? CLOCK_FMT_SIMPLE.format(new Date(originForecast._fetchedAt))
    : '--:--';
  const firstSlotGranularity = morningTrip?.checkpoints?.[0]?.weather?.sourceGranularity || '15-min KNMI';
  const fuelDate = fuelData?.latest?.date || '--';
  const hidePoints = Boolean(state?.settings?.hideIntermediateScores);

  const sections = [
    {
      id: 'breakdown',
      title: '📊 Huidige Score-opbouw (Live Ritberekening)',
      subtitle: `Dagscore ${dayScore.score} / 100 (${VERDICT_META[dayScore.verdict]?.headline || '--'})${wp ? ` · Zwakste checkpoint: ${wp.clockTime} (${wp.areaLabel})` : ''}`,
      layoutClass: 'grid-2',
      blocks: [renderTripBreakdownCard(morningTrip), renderTripBreakdownCard(eveningTrip)],
    },
    {
      id: 'how_it_works',
      title: '🧭 Hoe Grip werkt',
      subtitle: 'De zes pijlers achter woon-werk advies, routering, kledingkast en lokale privacy',
      layoutClass: 'info-guide-grid',
      blocks: [
        {
          searchText: 'cockpit verkeerslicht dagscore eindscore instellingen ride on opletten koekblik',
          html: `
            <div class="info-step-card">
              <strong>🚦 1. Cockpit &amp; Verkeerslicht</strong>
              <p>Je dagverdict combineert temperatuur, windstoten, neerslag, weggrip en je kledingkast tot één eindscore (0–100). Standaard toont de Cockpit alleen het schone eindresultaat; via Instellingen zet je desgewenst alle tussenscores aan.</p>
            </div>
          `,
        },
        {
          searchText: 'osrm 15 minuten route checkpoints knmi harmonie arome 2km corridor',
          html: `
            <div class="info-step-card">
              <strong>🗺️ 2. 15-Minuten Route Checkpoints</strong>
              <p>Via OSRM wordt de echte wegroute tussen thuis en werk opgeknipt in blokken van ${ROUTE_CONFIG.intervalMinutes} minuten. Voor elk doorkomstpunt en exact tijdstip haalt Grip lokaal de KNMI Harmonie-AROME 2km verwachting op.</p>
            </div>
          `,
        },
        {
          searchText: 'zwakste schakel uitwijkvenster vertrektijd alternatief regen',
          html: `
            <div class="info-step-card">
              <strong>⛓️ 3. Zwakste Schakel &amp; Uitwijkvensters</strong>
              <p>Eén glad of koud kwartier kan je rit bepalen: het zwakste checkpoint bepaalt de ritscore, en de laagste rit van heen en terug bepaalt je dagadvies. Bij regen berekent Grip direct alternatieve vertrektijden (${escapeHtml(altSpanLabel)}) zonder extra API-calls.</p>
            </div>
          `,
        },
        {
          searchText: 'kledingkast regulier gore-tex waterdicht winter mid-season zomer natte sokken',
          html: `
            <div class="info-step-card">
              <strong>🧥 4. Kledingkast (Regulier vs. Gore-Tex)</strong>
              <p>In het tabblad Kledingkast leg je per zone (jas, broek, handschoenen, laarzen) vast wat je bezit in zomer, mid-season en winter: regulier of waterdicht met Gore-Tex. Grip kiest automatisch de beste combinatie en waarschuwt bij lekkage of natte sokken.</p>
            </div>
          `,
        },
        {
          searchText: 'garage brandstof pompkoers cbs statline e10 e5 diesel jaarbesparing motor auto',
          html: `
            <div class="info-step-card">
              <strong>⛽ 5. Garage &amp; Pompkoers</strong>
              <p>Vergelijk je motor en referentie-auto op echte rittijden. Officiële Nederlandse pompprijzen (CBS StatLine 80416NED) worden omgerekend naar onbemande prijzen, tankbeurten, actieradius en jaarbesparing.</p>
            </div>
          `,
        },
        {
          searchText: 'privacy lokaal localstorage cache offline snelheid herladen refresh api',
          html: `
            <div class="info-step-card">
              <strong>🔒 6. Privacy, Snelheid &amp; Slimme Cache</strong>
              <p>Grip start anoniem zonder account en slaat profielen lokaal in je browser op. Weerdata blijft ${weatherTtlMin} minuten, OSRM-routes ${routeTtlDays} dagen en CBS-prijzen ${fuelTtlHours} uur gecachet. Kleding- of tijdwijzigingen herberekenen direct zonder netwerkverzoek.</p>
            </div>
          `,
        },
      ],
    },
    {
      id: 'point_system',
      title: '⚖️ Puntensysteem, Drempelwaarden & Wegdekgrip',
      subtitle: 'Elke rit start op 100 punten per checkpoint. Hieronder staan alle actieve drempels en strafpunten uit de engine.',
      layoutClass: 'guide-sections-stack',
      blocks: [
        {
          searchText: 'verdict indeling 100 punten ride on opletten koekblik no-go',
          html: `
            <div class="m3-card filled" style="padding:16px; font-size:0.85rem; gap:10px;">
              <strong>Verdict-indeling (start: 100 punten per checkpoint)</strong>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <span class="status-badge status-green">Ride On: ${t.VERDICT.RIDE_ON_MIN}–100 pt</span>
                <span class="status-badge status-yellow">Opletten: ${t.VERDICT.CAUTION_MIN}–${t.VERDICT.RIDE_ON_MIN - 1} pt (of ≥ ${fmtNum(t.RAIN.LIGHT_MM, 2)} mm regen)</span>
                <span class="status-badge status-red">No-Go: &lt; ${t.VERDICT.CAUTION_MIN} pt (of Instant No-Go cap ≤ ${r.CAPS.instantNoGo} pt)</span>
              </div>
            </div>
          `,
        },
        {
          searchText: 'instant no-go vorst ijzel sneeuw aanvriezende mist wmo 48 onweer hagel 95 99 stormstoten wolkbreuk stortregen',
          html: `
            <div class="m3-card filled" style="padding:16px; gap:10px;">
              <strong>Instant No-Go Triggers (plafond max ${r.CAPS.instantNoGo} punten · altijd rood)</strong>
              <div class="guide-table-wrap">
                <table class="threshold-table">
                  <thead>
                    <tr><th>Voorwaarde</th><th>Drempelwaarde</th><th>Aftrek</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Vorst, ijzel of sneeuw (incl. aanvriezende mist WMO 48)</td><td class="mono">≤ ${fmtNum(t.TEMP.FREEZING, 1)} °C / wintercode</td><td class="mono">${r.INSTANT_NOGO.freezing} pt</td></tr>
                    <tr><td>Onweer of hagel</td><td class="mono">WMO 95–99</td><td class="mono">${r.INSTANT_NOGO.thunder} pt</td></tr>
                    <tr><td>Stormstoten</td><td class="mono">&gt; ${t.WIND.DANGEROUS_GUSTS} km/u</td><td class="mono">${r.INSTANT_NOGO.stormGusts} pt</td></tr>
                    <tr><td>Wolkbreuk / stortregen</td><td class="mono">&gt; ${fmtNum(t.RAIN.CLOUDBURST_MM, 1)} mm / 15m</td><td class="mono">${r.INSTANT_NOGO.cloudburst.all_weather} tot ${r.INSTANT_NOGO.cloudburst.avoid} pt</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          `,
        },
        {
          searchText: 'aftrekregels neerslag zware matige lichte bui windstoten zijwind koud nat asfalt bandengrip verwarmde handschoenen handvatverwarming herfstbladeren',
          html: `
            <div class="m3-card filled" style="padding:16px; gap:10px;">
              <strong>Weer-, Wind- &amp; Temperatuuraftrek</strong>
              <div class="guide-table-wrap">
                <table class="threshold-table">
                  <thead>
                    <tr><th>Factor</th><th>Drempelwaarde</th><th>Aftrek</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Zware / matige / lichte regen (Kort buitje oké)</td><td class="mono">&gt; ${fmtNum(t.RAIN.SEVERE_MM, 1)} / ${fmtNum(t.RAIN.MODERATE_MM, 1)} / ${fmtNum(t.RAIN.LIGHT_MM, 2)} mm</td><td class="mono">${r.RAIN_TIERS.severe.flexible} / ${r.RAIN_TIERS.moderate.flexible} / ${r.RAIN_TIERS.light.flexible} pt</td></tr>
                    <tr><td>Boven persoonlijke windstotenlimiet (+10 km/u extra)</td><td class="mono">&gt; limiet (+10 km/u)</td><td class="mono">${r.WIND_TIERS.overUser} (${r.WIND_TIERS.overUserPlus10}) pt</td></tr>
                    <tr><td>Felle / matige windstoten</td><td class="mono">&gt; ${t.WIND.STRONG_GUSTS} / &gt; ${t.WIND.MODERATE_GUSTS} km/u</td><td class="mono">${r.WIND_TIERS.over50} / ${r.WIND_TIERS.over40} pt</td></tr>
                    <tr><td>Koud &amp; nat asfalt (verminderde bandengrip)</td><td class="mono">≤ ${fmtNum(t.TEMP.COMPOUND_COLD_WET, 1)} °C + ≥ ${fmtNum(t.RAIN.TRACE_MM, 2)} mm</td><td class="mono">${r.COMPOUND.coldWet} pt</td></tr>
                    <tr><td>Onder min. temperatuur (met vs. zonder verwarmde handschoenen ≥ ${fmtNum(t.TEMP.HEATED_GLOVES_FLOOR, 0)} °C)</td><td class="mono">&lt; minTemp</td><td class="mono">${r.COMPOUND.coldHeatedGloves} / ${r.COMPOUND.coldHeatedGrips} vs ${r.COMPOUND.coldNoHeatedGloves} pt</td></tr>
                    <tr><td>Herfstbladerdek (sept–dec bij neerslag of wind &gt; ${t.WIND.MODERATE_GUSTS} km/u)</td><td class="mono">Seizoen</td><td class="mono">${r.COMPOUND.autumnLeaves} pt</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          `,
        },
        {
          searchText: 'wegdek grip percentage glad vorst vochtig optimaal droog bladerdek',
          html: `
            <div class="m3-card filled" style="padding:16px; gap:10px;">
              <strong>Wegdekgrip-niveaus</strong>
              <div class="guide-table-wrap">
                <table class="threshold-table">
                  <thead>
                    <tr><th>Status</th><th>Grip</th><th>Wanneer actief</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>${escapeHtml(GRIP_LEVELS.dry.label)}</td><td class="mono">${GRIP_LEVELS.dry.percent}%</td><td>Droog asfalt zonder gladheidsrisico</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.trace.label)}</td><td class="mono">${GRIP_LEVELS.trace.percent}%</td><td>Spatje neerslag (≥ ${fmtNum(t.RAIN.TRACE_MM, 2)} mm)</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.damp.label)}</td><td class="mono">${GRIP_LEVELS.damp.percent}%</td><td>Neerslag &gt; ${fmtNum(t.RAIN.DAMP_MM, 1)} mm</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.autumnLeaves.label)}</td><td class="mono">${GRIP_LEVELS.autumnLeaves.percent}%</td><td>Sept–dec bij regen of rukwinden</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.heavyRain.label)}</td><td class="mono">${GRIP_LEVELS.heavyRain.percent}%</td><td>Zware regen (&gt; ${fmtNum(t.RAIN.SEVERE_MM, 1)} mm/15m)</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.coldWet.label)}</td><td class="mono">${GRIP_LEVELS.coldWet.percent}%</td><td>Nat wegdek bij ≤ ${fmtNum(t.TEMP.COMPOUND_COLD_WET, 1)} °C</td></tr>
                    <tr><td>${escapeHtml(GRIP_LEVELS.freezing.label)}</td><td class="mono">${GRIP_LEVELS.freezing.percent}%</td><td>Vorst ≤ ${fmtNum(t.TEMP.FREEZING, 1)} °C of winterneerslag</td></tr>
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
      title: '🧥 Kledingkast 3.0, Regenniveaus & Thermolagen',
      subtitle: `Standaardgrenzen: Winter < ${wt.winterMaxC} °C · Mid-season ${wt.winterMaxC}–${wt.midMaxC} °C · Zomer > ${wt.midMaxC} °C (per profiel instelbaar)`,
      layoutClass: 'info-guide-grid',
      blocks: [
        {
          searchText: 'regenniveaus dry droog light_rain buitje real_rain echte regen heavy_rain zware regen drempel',
          html: `
            <div class="info-step-card">
              <strong>🌦️ Vier regenniveaus (per 15 min)</strong>
              <p><strong>Droog (&lt; ${fmtNum(t.RAIN.TRACE_MM, 2)} mm):</strong> reguliere kleding is ideaal.</p>
              <p><strong>Klein buitje (≤ 1 nat punt, &lt; ${fmtNum(re.lightMaxMm15, 2)} mm/15m):</strong> waterafstotende kleding (<em>Kort buitje oké</em>) volstaat zonder Gore-Tex.</p>
              <p><strong>Echte regen (&lt; ${fmtNum(re.realMaxMm15, 1)} mm/15m, ≤ ${re.realMaxWetCount} natte punten) &amp; Zwaar:</strong> vereist Gore-Tex of een losse regenlaag.</p>
            </div>
          `,
        },
        {
          searchText: 'regulier gore-tex doorslag natte sokken regenpak regenjas regenbroek overschoenen overhandschoenen',
          html: `
            <div class="info-step-card">
              <strong>💧 Doorslag &amp; Natte Sokken</strong>
              <p>Ontbreekt waterdichte Gore-Tex of een losse regenlaag bij echte regen, dan trekt Grip strafpunten af per zone: Jas (${r.WARDROBE.soakRealRain.jacket} pt), Broek (${r.WARDROBE.soakRealRain.pants} pt), Laarzen (${r.WARDROBE.soakRealRain.boots} pt) en Handschoenen (${r.WARDROBE.soakRealRain.gloves} pt).</p>
              <p>Een losse regenjas, regenbroek, eendelig regenpak, regenoverschoenen of overhandschoenen dekt die zone net zo goed af (<em>Met laag</em>).</p>
            </div>
          `,
        },
        {
          searchText: 'thermovoering thermokleding verwarmd vest handvatverwarming windkol koudegrens seizoensgrens',
          html: `
            <div class="info-step-card">
              <strong>🌡️ Warmtelagen &amp; Seizoensrek</strong>
              <p>Lagen verruimen de ondergrens van je kleding automatisch: uitneembare thermovoering geeft <strong>-${toff.removableThermalGainC} °C</strong>, merino/thermokleding <strong>-${toff.baselayerGainC} °C</strong>, een verwarmd vest <strong>-${toff.heatedVestGainC} °C</strong> en handvatverwarming <strong>-${toff.heatedGripsColdGainC} °C</strong> (zomerhandschoenen -${toff.heatedGripsSummerGainC} °C).</p>
            </div>
          `,
        },
        {
          searchText: 'regentolerantie alleen droog klein buitje echte regen doorrijder ochtend avond apart',
          html: `
            <div class="info-step-card">
              <strong>🧭 Heen- vs. Terugrit Regentolerantie</strong>
              <p>Onder <em>Profielen</em> kies je voor 's ochtends en 's avonds afzonderlijk wat je accepteert: van <em>Alleen droog rijden</em> tot <em>Doorrijder</em>. Zo kun je 's ochtends droog willen aankomen maar 's avonds door echte regen terugrijden in Gore-Tex.</p>
            </div>
          `,
        },
      ],
    },
    {
      id: 'sources',
      title: '🛰️ Databronnen, Cache-efficiëntie & Systeemstatus',
      subtitle: 'Live overzicht van gebruikte modellen, caching (L1 geheugen + L2 browseropslag) en profielgegevens',
      layoutClass: 'guide-sections-stack',
      blocks: [
        {
          searchText: 'databronnen open-meteo knmi osrm route cbs statline cache status geheugen localstorage verversen',
          html: `
            <div class="m3-card filled" style="padding:16px; font-size:0.85rem; gap:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong>Actuele Databronnen &amp; Cachestatus</strong>
                <button class="m3-btn m3-btn-tonal" style="height:34px; padding:0 14px; font-size:0.8rem;" type="button" data-guide-action="refresh">Ververs alle bronnen</button>
              </div>
              <div class="tech-meta-grid">
                <div class="tech-meta-item">
                  <span class="tech-meta-label">Weermodel (Open-Meteo)</span>
                  <span>${escapeHtml(modelUsed)}</span>
                  <div style="margin-top:4px;">${formatCacheBadge(weatherCacheStatus)}</div>
                  <span style="opacity:0.75;">Resolutie: ${escapeHtml(firstSlotGranularity)} · Opgehaald: ${escapeHtml(fetchedTimeLabel)} · TTL ${weatherTtlMin}m</span>
                </div>
                <div class="tech-meta-item">
                  <span class="tech-meta-label">Routeberekening (OSRM)</span>
                  <span>${escapeHtml(morningTrip.routeSource)}</span>
                  <div style="margin-top:4px;">${formatCacheBadge(routeCacheStatus)}</div>
                  <span style="opacity:0.75;">${fmtNum(morningTrip.distanceKm, 1)} km · ${morningTrip.checkpoints.length} checkpoints · TTL ${routeTtlDays}d</span>
                </div>
                <div class="tech-meta-item">
                  <span class="tech-meta-label">Brandstofdata (CBS 80416NED)</span>
                  <span>${escapeHtml(fuelData?.source || 'CBS StatLine (80416NED)')}</span>
                  <div style="margin-top:4px;">${formatCacheBadge(fuelCacheStatus)}</div>
                  <span style="opacity:0.75;">Peildatum: ${escapeHtml(fuelDate)} · TTL ${fuelTtlHours}u</span>
                </div>
                <div class="tech-meta-item">
                  <span class="tech-meta-label">Actief profiel &amp; Opslag</span>
                  <span>${escapeHtml(profile.name)} (${hidePoints ? 'schone weergave' : 'volledige punten'})</span>
                  <span style="opacity:0.75;">Min. ${profile.preferences.minTemp} °C · Max. ${profile.preferences.maxGusts} km/u · ${(profile.wardrobe?.items || []).length} kastitems (${(profile.wardrobe?.items || []).filter((i) => i.rainRating === 'waterproof').length} Gore-Tex)</span>
                  <span style="opacity:0.75;">Max ${VALIDATION_BOUNDS.maxProfiles} lokale profielen · XSS-gefilterd</span>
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
            <h3 class="card-title">${sec.title}</h3>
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
    countEl.textContent = qLower
      ? `${matchedBlockTotal} treffer${matchedBlockTotal === 1 ? '' : 's'} in ${renderedSections.length} sectie${renderedSections.length === 1 ? '' : 's'}`
      : `${renderedSections.length} sectie${renderedSections.length === 1 ? '' : 's'}`;
  }

  if (!renderedSections.length) {
    contentEl.innerHTML = `
      <article class="m3-card guide-empty-state">
        <strong style="font-size:1.05rem;">Geen resultaten voor "${escapeHtml(rawQuery)}"</strong>
        <p class="card-subtitle">Probeer een andere zoekterm zoals <em>Gore-Tex</em>, <em>zijwind</em>, <em>OSRM</em>, <em>onweer</em> of wis het filter.</p>
        <button class="m3-btn m3-btn-filled" type="button" data-guide-action="reset-search">Toon alle documentatie</button>
      </article>
    `;
    return;
  }

  contentEl.innerHTML = renderedSections.join('');
}

  function renderSettingsView(ctx) {
    const settings = ctx.state?.settings || {};
    const theme = settings.theme || 'light';
    document.querySelectorAll('#settings-theme-seg [data-theme-choice]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeChoice === theme);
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
