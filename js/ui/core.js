/* ==========================================================================
   Grip - Ride Or Die — UI Core Helpers, Icons, Theme & Global Chrome
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    CATPPUCCIN_PALETTES,
    VERDICT_META,
    VALIDATION_BOUNDS,
    WARDROBE_CONFIG,
    WEATHER_DEFAULTS,
  } = global.GRIP.Config;
  const { getWmoInfo } = global.GRIP.ScoreEngine;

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
    return i18n ? i18n.tr(keyPath, params, fallback) : fallback ?? keyPath;
  };
  const displayName = (rawName) => {
    const i18n = getI18n();
    return i18n ? i18n.tBuiltInName(rawName) : String(rawName || '');
  };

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
    const defs = '<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f97316"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#dbeafe"/></linearGradient></defs>';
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

  global.GRIP = global.GRIP || {};
  global.GRIP.UICore = {
    ICONS,
    getI18n,
    getExpressive,
    tr,
    displayName,
    escapeHtml,
    fmtNum,
    fmtEur,
    fmtDate,
    triggerBarFill,
    badgeClass,
    verdictLabel,
    buildMonotoneSvgPath,
    resolveThemeSettings,
    applyTheme,
    injectStaticIcons,
    syncStaticBoundsFromConfig,
    updateBrowserTab,
    renderGlobalChrome,
  };

  global.GRIP.UIRenderer = Object.assign(global.GRIP.UIRenderer || {}, {
    escapeHtml,
    fmtNum,
    fmtEur,
    injectStaticIcons,
    syncStaticBoundsFromConfig,
    applyTheme,
    updateBrowserTab,
    renderGlobalChrome,
  });
})(window);
