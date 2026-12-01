/* ==========================================================================
   Grip - Ride Or Die — Material Design 3 Expressive Engine
   Dynamic Color (@material/material-color-utilities) + Spring Physics (motion)
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_SEED_HEX = '#2563eb';

  const CATPPUCCIN_ACCENT_PAIRS = Object.freeze({
    rosewater: ['flamingo', 'peach'],
    flamingo: ['pink', 'rosewater'],
    pink: ['mauve', 'flamingo'],
    mauve: ['lavender', 'sapphire'],
    red: ['maroon', 'flamingo'],
    maroon: ['red', 'peach'],
    peach: ['maroon', 'yellow'],
    yellow: ['peach', 'green'],
    green: ['teal', 'yellow'],
    teal: ['green', 'sky'],
    sky: ['teal', 'sapphire'],
    sapphire: ['sky', 'blue'],
    blue: ['sapphire', 'teal'],
    lavender: ['blue', 'mauve'],
  });

  const SPRING_PHYSICS = Object.freeze({
    type: 'spring',
    stiffness: 400,
    damping: 25,
  });

  const MORPH_SELECTORS =
    '.m3-btn, .m3-chip, .m3-seg-btn, .trip-pill, .alt-chip, .wardrobe-mini-pill, .gear-extra-chip, .fuel-series-pill, .cockpit-alt-tip, .icon-btn, .catppuccin-swatch-btn';

  const CARD_HOVER_SELECTORS =
    '.metric-tile, .gear-row, .live-weather-hero, .checkpoint-card, .hour-pill, .daily-row, .profile-card, .coverage-season-card, .info-step-card, .commute-leg-card, .cockpit-vehicle-box, .cockpit-sparkline-row';

  const ORGANIC_CHILD_SELECTOR =
    '.m3-organic-shape, .score-scallop-bg, .live-weather-emoji, .hour-icon, .daily-weather-icon, .gear-row-icon';

  const hoverStates = new WeakMap();
  const pressStates = new WeakMap();
  let lastPaletteKey = '';
  let interactionsBound = false;

  const prefersReducedMotion = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function getMotionApi() {
    return global.Motion || null;
  }

  function getColorUtils() {
    return global.MaterialColorUtilities || null;
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return { r: 0, g: 0, b: 0 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const toByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
  }

  function mixHex(hexA, hexB, weightA = 0.5) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightA));
    return rgbToHex(
      a.r * w + b.r * (1 - w),
      a.g * w + b.g * (1 - w),
      a.b * w + b.b * (1 - w)
    );
  }

  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function contrastRatio(hexA, hexB) {
    const lumA = relativeLuminance(hexA);
    const lumB = relativeLuminance(hexB);
    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function pickContrastColor(bgHex, lightHex, darkHex) {
    return contrastRatio(bgHex, lightHex) >= contrastRatio(bgHex, darkHex) ? lightHex : darkHex;
  }

  /**
   * Build Grip's fixed Material 3 tonal palette (Sky/Ice-Blue Light & Deep Navy-Slate Dark)
   * from DEFAULT_SEED_HEX using @material/material-color-utilities.
   */
  function applyDynamicSeedPalette(isDark = false) {
    const cleanSeed = DEFAULT_SEED_HEX;
    const paletteKey = `original:${cleanSeed}:${isDark ? 'dark' : 'light'}`;
    if (paletteKey === lastPaletteKey) return cleanSeed;

    const mcu = getColorUtils();
    if (!mcu) return cleanSeed;

    const {
      argbFromHex,
      hexFromArgb,
      Hct,
      TonalPalette,
      Blend,
      sanitizeDegreesDouble,
      redFromArgb,
      greenFromArgb,
      blueFromArgb,
    } = mcu;

    const seedArgb = argbFromHex(cleanSeed);
    const seedHct = Hct.fromInt(seedArgb);
    const h = seedHct.hue;
    const c = Math.max(48, seedHct.chroma);

    const primaryPal = TonalPalette.fromHueAndChroma(h, c);
    const secondaryPal = TonalPalette.fromHueAndChroma(
      sanitizeDegreesDouble(h - 26),
      Math.max(40, c * 0.74)
    );
    const tertiaryPal = TonalPalette.fromHueAndChroma(
      sanitizeDegreesDouble(h - 48),
      Math.max(42, c * 0.66)
    );
    const neutralLightPal = TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 32), 9);
    const neutralLightHighPal = TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 30), 12);
    const neutralDarkPal = TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 4), 20);
    const neutralDarkHighPal = TonalPalette.fromHueAndChroma(sanitizeDegreesDouble(h - 4), 25);
    const errorPal = TonalPalette.fromInt(Blend.harmonize(argbFromHex('#dc2626'), seedArgb));

    const rootStyle = document.documentElement.style;
    const setToken = (name, argb) => {
      if (typeof argb === 'number') {
        rootStyle.setProperty(name, hexFromArgb(argb));
      }
    };

    const schemeTokenMap = !isDark
      ? {
          '--md-sys-color-background': neutralLightPal.tone(96),
          '--md-sys-color-on-background': neutralDarkPal.tone(9),
          '--md-sys-color-surface': neutralLightPal.tone(96),
          '--md-sys-color-surface-dim': neutralLightHighPal.tone(91),
          '--md-sys-color-surface-bright': neutralLightPal.tone(100),
          '--md-sys-color-surface-container-lowest': neutralLightPal.tone(100),
          '--md-sys-color-surface-container-low': neutralLightPal.tone(98),
          '--md-sys-color-surface-container': neutralLightPal.tone(96),
          '--md-sys-color-surface-container-high': neutralLightHighPal.tone(94),
          '--md-sys-color-surface-container-highest': neutralLightHighPal.tone(91),
          '--md-sys-color-on-surface': neutralDarkPal.tone(9),
          '--md-sys-color-on-surface-variant': neutralDarkPal.tone(44),
          '--md-sys-color-outline': neutralLightHighPal.tone(72),
          '--md-sys-color-outline-variant': neutralLightHighPal.tone(86),
          '--md-sys-color-inverse-surface': neutralDarkPal.tone(9),
          '--md-sys-color-inverse-on-surface': neutralLightPal.tone(95),
          '--md-sys-color-inverse-primary': primaryPal.tone(74),
          '--md-sys-color-primary': primaryPal.tone(46),
          '--md-sys-color-on-primary': primaryPal.tone(100),
          '--md-sys-color-primary-container': secondaryPal.tone(92),
          '--md-sys-color-on-primary-container': primaryPal.tone(24),
          '--md-sys-color-secondary': secondaryPal.tone(52),
          '--md-sys-color-on-secondary': secondaryPal.tone(100),
          '--md-sys-color-secondary-container': secondaryPal.tone(90),
          '--md-sys-color-on-secondary-container': primaryPal.tone(24),
          '--md-sys-color-tertiary': tertiaryPal.tone(54),
          '--md-sys-color-on-tertiary': tertiaryPal.tone(100),
          '--md-sys-color-tertiary-container': tertiaryPal.tone(92),
          '--md-sys-color-on-tertiary-container': tertiaryPal.tone(22),
          '--md-sys-color-error': errorPal.tone(42),
          '--md-sys-color-on-error': errorPal.tone(100),
          '--md-sys-color-error-container': errorPal.tone(94),
          '--md-sys-color-on-error-container': errorPal.tone(14),
        }
      : {
          '--md-sys-color-background': neutralDarkPal.tone(6),
          '--md-sys-color-on-background': neutralLightPal.tone(92),
          '--md-sys-color-surface': neutralDarkPal.tone(6),
          '--md-sys-color-surface-dim': neutralDarkPal.tone(4),
          '--md-sys-color-surface-bright': neutralDarkHighPal.tone(24),
          '--md-sys-color-surface-container-lowest': neutralDarkPal.tone(12),
          '--md-sys-color-surface-container-low': neutralDarkPal.tone(10),
          '--md-sys-color-surface-container': neutralDarkHighPal.tone(16),
          '--md-sys-color-surface-container-high': neutralDarkHighPal.tone(20),
          '--md-sys-color-surface-container-highest': neutralDarkHighPal.tone(25),
          '--md-sys-color-on-surface': neutralLightPal.tone(92),
          '--md-sys-color-on-surface-variant': neutralLightPal.tone(68),
          '--md-sys-color-outline': neutralDarkHighPal.tone(36),
          '--md-sys-color-outline-variant': neutralDarkHighPal.tone(24),
          '--md-sys-color-inverse-surface': neutralLightPal.tone(94),
          '--md-sys-color-inverse-on-surface': neutralDarkPal.tone(10),
          '--md-sys-color-inverse-primary': primaryPal.tone(46),
          '--md-sys-color-primary': primaryPal.tone(72),
          '--md-sys-color-on-primary': primaryPal.tone(12),
          '--md-sys-color-primary-container': primaryPal.tone(24),
          '--md-sys-color-on-primary-container': secondaryPal.tone(92),
          '--md-sys-color-secondary': secondaryPal.tone(74),
          '--md-sys-color-on-secondary': primaryPal.tone(14),
          '--md-sys-color-secondary-container': secondaryPal.tone(26),
          '--md-sys-color-on-secondary-container': secondaryPal.tone(90),
          '--md-sys-color-tertiary': tertiaryPal.tone(78),
          '--md-sys-color-on-tertiary': tertiaryPal.tone(14),
          '--md-sys-color-tertiary-container': tertiaryPal.tone(28),
          '--md-sys-color-on-tertiary-container': tertiaryPal.tone(92),
          '--md-sys-color-error': errorPal.tone(72),
          '--md-sys-color-on-error': errorPal.tone(14),
          '--md-sys-color-error-container': errorPal.tone(22),
          '--md-sys-color-on-error-container': errorPal.tone(94),
        };

    for (const [cssVar, argb] of Object.entries(schemeTokenMap)) {
      setToken(cssVar, argb);
    }

    const invArgb = schemeTokenMap['--md-sys-color-inverse-surface'];
    const scrimAlpha = isDark ? 0.68 : 0.42;
    rootStyle.setProperty(
      '--md-sys-color-scrim',
      `rgba(${redFromArgb(invArgb)}, ${greenFromArgb(invArgb)}, ${blueFromArgb(invArgb)}, ${scrimAlpha})`
    );
    rootStyle.setProperty('--md-sys-seed-color', cleanSeed);

    // Harmonize semantic rider safety palettes (green, amber, red) with the active seed color
    const statusBases = {
      green: '#059669',
      yellow: '#d97706',
      red: '#dc2626',
    };

    for (const [key, baseHex] of Object.entries(statusBases)) {
      const harmonizedArgb = Blend.harmonize(argbFromHex(baseHex), seedArgb);
      const pal = TonalPalette.fromInt(harmonizedArgb);

      const mainHex = hexFromArgb(pal.tone(isDark ? 76 : 42));
      const onHex = hexFromArgb(pal.tone(isDark ? 12 : 100));
      const containerHex = hexFromArgb(pal.tone(isDark ? 22 : 94));
      const onContainerHex = hexFromArgb(pal.tone(isDark ? 93 : 12));
      const gradStart = hexFromArgb(pal.tone(isDark ? 16 : 97));
      const gradEnd = hexFromArgb(pal.tone(isDark ? 22 : 94));
      const orbHex = hexFromArgb(pal.tone(isDark ? 32 : 86));

      rootStyle.setProperty(`--m3-status-${key}-main`, mainHex);
      rootStyle.setProperty(`--m3-status-${key}-on`, onHex);
      rootStyle.setProperty(`--m3-status-${key}-container`, containerHex);
      rootStyle.setProperty(`--m3-status-${key}-on-container`, onContainerHex);

      rootStyle.setProperty(`--verdict-${key}-bg`, `linear-gradient(135deg, ${gradStart} 0%, ${gradEnd} 100%)`);
      rootStyle.setProperty(`--verdict-${key}-fg`, onContainerHex);
      rootStyle.setProperty(`--verdict-${key}-accent`, mainHex);
      rootStyle.setProperty(`--verdict-${key}-orb`, orbHex);
    }

    // Neutral verdict banner uses crisp primary/tertiary tonal wash
    const neutralStart = hexFromArgb(
      isDark ? neutralDarkHighPal.tone(18) : neutralLightPal.tone(98)
    );
    const neutralEnd = hexFromArgb(
      isDark ? secondaryPal.tone(24) : secondaryPal.tone(92)
    );
    rootStyle.setProperty('--verdict-neutral-bg', `linear-gradient(135deg, ${neutralStart} 0%, ${neutralEnd} 100%)`);
    rootStyle.setProperty('--verdict-neutral-fg', hexFromArgb(schemeTokenMap['--md-sys-color-on-primary-container']));
    rootStyle.setProperty('--verdict-neutral-accent', hexFromArgb(schemeTokenMap['--md-sys-color-primary']));
    rootStyle.setProperty('--verdict-neutral-orb', hexFromArgb(schemeTokenMap['--md-sys-color-tertiary']));

    // Fuel chart series harmonized with seed primary / tertiary / secondary
    rootStyle.setProperty('--fuel-color-e95', hexFromArgb(schemeTokenMap['--md-sys-color-primary']));
    rootStyle.setProperty('--fuel-color-e98', hexFromArgb(schemeTokenMap['--md-sys-color-tertiary']));
    rootStyle.setProperty('--fuel-color-diesel', hexFromArgb(schemeTokenMap['--md-sys-color-secondary']));

    // Update browser theme-color meta tag
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', hexFromArgb(schemeTokenMap['--md-sys-color-surface-container-low']));
    }

    lastPaletteKey = paletteKey;
    return cleanSeed;
  }

  /**
   * Apply an official Catppuccin flavor (Latte for light; Frappe, Macchiato, or Mocha
   * for dark) and one of the 14 official accent colors, following Catppuccin Style Guide
   * surface, typography, and semantic status mappings.
   */
  function applyCatppuccinPalette(flavorId = 'mocha', accentId = 'mauve') {
    const palettes = global.GRIP?.Config?.CATPPUCCIN_PALETTES;
    const pal = palettes?.[flavorId] || palettes?.mocha;
    if (!pal) return DEFAULT_SEED_HEX;

    const cleanAccent = pal[accentId] ? accentId : 'mauve';
    const paletteKey = `catppuccin:${pal.id}:${cleanAccent}`;
    if (paletteKey === lastPaletteKey) return pal[cleanAccent];

    const isDark = Boolean(pal.isDark);
    const rootStyle = document.documentElement.style;
    const setToken = (name, value) => {
      rootStyle.setProperty(name, value);
    };

    const [secondaryKey, tertiaryKey] = CATPPUCCIN_ACCENT_PAIRS[cleanAccent] || ['lavender', 'sapphire'];
    const primary = pal[cleanAccent];
    const secondary = pal[secondaryKey] || pal.sapphire;
    const tertiary = pal[tertiaryKey] || pal.teal;
    const lightOnCandidate = isDark ? pal.text : pal.base;
    const darkOnCandidate = isDark ? pal.crust : pal.text;

    const surfaceTokens = isDark
      ? {
          '--md-sys-color-background': pal.crust,
          '--md-sys-color-on-background': pal.text,
          '--md-sys-color-surface': pal.crust,
          '--md-sys-color-surface-dim': pal.crust,
          '--md-sys-color-surface-bright': pal.surface2,
          '--md-sys-color-surface-container-lowest': pal.base,
          '--md-sys-color-surface-container-low': pal.mantle,
          '--md-sys-color-surface-container': pal.base,
          '--md-sys-color-surface-container-high': pal.surface0,
          '--md-sys-color-surface-container-highest': pal.surface1,
          '--md-sys-color-on-surface': pal.text,
          '--md-sys-color-on-surface-variant': pal.subtext0,
          '--md-sys-color-outline': pal.overlay0,
          '--md-sys-color-outline-variant': pal.surface2,
          '--md-sys-color-inverse-surface': pal.text,
          '--md-sys-color-inverse-on-surface': pal.crust,
        }
      : {
          '--md-sys-color-background': pal.mantle,
          '--md-sys-color-on-background': pal.text,
          '--md-sys-color-surface': pal.mantle,
          '--md-sys-color-surface-dim': pal.crust,
          '--md-sys-color-surface-bright': pal.base,
          '--md-sys-color-surface-container-lowest': pal.base,
          '--md-sys-color-surface-container-low': pal.crust,
          '--md-sys-color-surface-container': pal.mantle,
          '--md-sys-color-surface-container-high': pal.crust,
          '--md-sys-color-surface-container-highest': pal.surface0,
          '--md-sys-color-on-surface': pal.text,
          '--md-sys-color-on-surface-variant': pal.subtext0,
          '--md-sys-color-outline': pal.overlay0,
          '--md-sys-color-outline-variant': pal.surface1,
          '--md-sys-color-inverse-surface': pal.text,
          '--md-sys-color-inverse-on-surface': pal.base,
        };

    for (const [cssVar, val] of Object.entries(surfaceTokens)) {
      setToken(cssVar, val);
    }

    const scrimRgb = hexToRgb(isDark ? pal.crust : pal.text);
    const scrimAlpha = isDark ? 0.72 : 0.42;
    setToken('--md-sys-color-scrim', `rgba(${scrimRgb.r}, ${scrimRgb.g}, ${scrimRgb.b}, ${scrimAlpha})`);
    setToken('--md-sys-seed-color', primary);

    const containerWeight = isDark ? 0.24 : 0.18;
    const primaryContainer = mixHex(primary, pal.base, containerWeight);
    const secondaryContainer = mixHex(secondary, pal.base, containerWeight);
    const tertiaryContainer = mixHex(tertiary, pal.base, containerWeight);

    const onPrimaryContainer = isDark ? pal.text : mixHex(primary, pal.text, 0.45);
    const onSecondaryContainer = isDark ? pal.text : mixHex(secondary, pal.text, 0.45);
    const onTertiaryContainer = isDark ? pal.text : mixHex(tertiary, pal.text, 0.45);

    const accentTokens = {
      '--md-sys-color-primary': primary,
      '--md-sys-color-on-primary': pickContrastColor(primary, lightOnCandidate, darkOnCandidate),
      '--md-sys-color-primary-container': primaryContainer,
      '--md-sys-color-on-primary-container': onPrimaryContainer,
      '--md-sys-color-inverse-primary': isDark
        ? mixHex(primary, pal.crust, 0.72)
        : mixHex(primary, pal.base, 0.65),
      '--md-sys-color-secondary': secondary,
      '--md-sys-color-on-secondary': pickContrastColor(secondary, lightOnCandidate, darkOnCandidate),
      '--md-sys-color-secondary-container': secondaryContainer,
      '--md-sys-color-on-secondary-container': onSecondaryContainer,
      '--md-sys-color-tertiary': tertiary,
      '--md-sys-color-on-tertiary': pickContrastColor(tertiary, lightOnCandidate, darkOnCandidate),
      '--md-sys-color-tertiary-container': tertiaryContainer,
      '--md-sys-color-on-tertiary-container': onTertiaryContainer,
      '--md-sys-color-error': pal.red,
      '--md-sys-color-on-error': pickContrastColor(pal.red, lightOnCandidate, darkOnCandidate),
      '--md-sys-color-error-container': mixHex(pal.red, pal.base, isDark ? 0.22 : 0.16),
      '--md-sys-color-on-error-container': isDark ? pal.text : mixHex(pal.red, pal.text, 0.4),
    };

    for (const [cssVar, val] of Object.entries(accentTokens)) {
      setToken(cssVar, val);
    }

    const statusBases = {
      green: pal.green,
      yellow: pal.yellow,
      red: pal.red,
    };

    for (const [key, mainHex] of Object.entries(statusBases)) {
      const onHex = pickContrastColor(mainHex, lightOnCandidate, darkOnCandidate);
      const containerHex = mixHex(mainHex, pal.base, isDark ? 0.22 : 0.16);
      const onContainerHex = isDark ? pal.text : mixHex(mainHex, pal.text, 0.4);
      const gradStart = mixHex(mainHex, pal.base, isDark ? 0.14 : 0.10);
      const gradEnd = mixHex(mainHex, pal.base, isDark ? 0.24 : 0.20);
      const orbHex = mixHex(mainHex, pal.base, isDark ? 0.36 : 0.30);

      setToken(`--m3-status-${key}-main`, mainHex);
      setToken(`--m3-status-${key}-on`, onHex);
      setToken(`--m3-status-${key}-container`, containerHex);
      setToken(`--m3-status-${key}-on-container`, onContainerHex);

      setToken(`--verdict-${key}-bg`, `linear-gradient(135deg, ${gradStart} 0%, ${gradEnd} 100%)`);
      setToken(`--verdict-${key}-fg`, onContainerHex);
      setToken(`--verdict-${key}-accent`, mainHex);
      setToken(`--verdict-${key}-orb`, orbHex);
    }

    setToken('--verdict-neutral-bg', `linear-gradient(135deg, ${pal.base} 0%, ${primaryContainer} 100%)`);
    setToken('--verdict-neutral-fg', onPrimaryContainer);
    setToken('--verdict-neutral-accent', primary);
    setToken('--verdict-neutral-orb', tertiary);

    setToken('--fuel-color-e95', primary);
    setToken('--fuel-color-e98', tertiary);
    setToken('--fuel-color-diesel', secondary);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', surfaceTokens['--md-sys-color-surface-container-low']);
    }

    lastPaletteKey = paletteKey;
    return primary;
  }

  function applyThemePalette({
    isDark = false,
    themePack = 'original',
    catppuccinDarkFlavor = 'mocha',
    catppuccinAccent = 'mauve',
  } = {}) {
    if (themePack === 'catppuccin') {
      const flavorId = isDark ? catppuccinDarkFlavor || 'mocha' : 'latte';
      return applyCatppuccinPalette(flavorId, catppuccinAccent || 'mauve');
    }
    return applyDynamicSeedPalette(isDark);
  }

  /**
   * Expose the Motion-computed CSS linear() spring curve (stiffness: 400, damping: 25)
   * onto :root so CSS-driven fallback transitions also share exact overshoot physics.
   */
  function publishSpringTokens() {
    const mot = getMotionApi();
    if (!mot?.spring) return;
    try {
      const springStr = mot.spring({ stiffness: 400, damping: 25, keyframes: [0, 1] }).toString();
      const parts = springStr.match(/^(\d+ms)\s+(linear\(.+\))$/);
      if (parts) {
        document.documentElement.style.setProperty('--md-sys-motion-spring-duration', parts[1]);
        document.documentElement.style.setProperty('--md-sys-motion-spring-linear', parts[2]);
      }
    } catch (_err) {
      // Keep CSS fallback tokens if spring string serialization fails
    }
  }

  function isPillRestElement(el) {
    if (!el) return false;
    if (el.classList.contains('m3-seg-btn')) return el.classList.contains('active');
    if (
      el.classList.contains('alt-chip') ||
      el.classList.contains('fuel-series-pill') ||
      el.classList.contains('catppuccin-swatch-btn')
    ) {
      return false;
    }
    if (el.classList.contains('m3-chip') && el.classList.contains('selected')) return false;
    return true;
  }

  function getRestRadiusPx(el) {
    if (el.classList.contains('m3-seg-btn')) {
      return el.classList.contains('active') ? Math.max(18, Math.round(el.offsetHeight / 2) || 20) : 12;
    }
    if (
      el.classList.contains('alt-chip') ||
      el.classList.contains('fuel-series-pill') ||
      el.classList.contains('catppuccin-swatch-btn')
    ) {
      return 16;
    }
    if (el.classList.contains('m3-chip') && el.classList.contains('selected')) {
      return 16;
    }
    const minSide = Math.min(el.offsetWidth || 44, el.offsetHeight || 44);
    return Math.max(12, Math.round(minSide / 2));
  }

  function getMorphRadiiPx(el, restPx) {
    if (
      (el.classList.contains('m3-chip') && el.classList.contains('selected')) ||
      el.classList.contains('alt-chip') ||
      el.classList.contains('fuel-series-pill') ||
      el.classList.contains('catppuccin-swatch-btn')
    ) {
      return { hoverPx: 20, pressPx: 10 };
    }
    if (el.classList.contains('m3-seg-btn') && !el.classList.contains('active')) {
      return { hoverPx: 16, pressPx: 10 };
    }
    if (restPx <= 15) {
      return { hoverPx: 8, pressPx: 6 };
    }
    return { hoverPx: 14, pressPx: 10 };
  }

  function animateMorphElement(el, targetState) {
    if (!el || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    const restPx = getRestRadiusPx(el);
    const { hoverPx, pressPx } = getMorphRadiiPx(el, restPx);
    const parsedInline = parseFloat(el.style.borderRadius);
    const activeRadius =
      Number.isFinite(parsedInline) && parsedInline <= 100
        ? `${parsedInline}px`
        : el.dataset.m3RadiusPx
          ? `${el.dataset.m3RadiusPx}px`
          : '';

    if (targetState === 'press') {
      const fromRadius = activeRadius || `${hoverPx}px`;
      el.dataset.m3RadiusPx = String(pressPx);
      mot.animate(
        el,
        {
          borderRadius: [fromRadius, `${pressPx}px`],
          scale: 0.95,
        },
        SPRING_PHYSICS
      );
      return;
    }

    if (targetState === 'hover') {
      const fromRadius = activeRadius || `${restPx}px`;
      el.dataset.m3RadiusPx = String(hoverPx);
      mot.animate(
        el,
        {
          borderRadius: [fromRadius, `${hoverPx}px`],
          scale: 1.035,
        },
        SPRING_PHYSICS
      );
      return;
    }

    // Rest state
    const currentFrom = activeRadius || `${hoverPx}px`;
    el.dataset.m3RadiusPx = String(restPx);
    const anim = mot.animate(
      el,
      {
        borderRadius: [currentFrom, `${restPx}px`],
        scale: 1,
      },
      SPRING_PHYSICS
    );
    if (anim?.finished) {
      anim.finished
        .then(() => {
          if (!hoverStates.get(el) && !pressStates.get(el)) {
            el.style.borderRadius = '';
            el.style.transform = '';
            delete el.dataset.m3RadiusPx;
          }
        })
        .catch(() => {});
    }
  }

  function animateCardHover(cardEl, entering) {
    if (!cardEl || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    mot.animate(
      cardEl,
      {
        y: entering ? -3 : 0,
        scale: entering ? 1.015 : 1,
      },
      SPRING_PHYSICS
    );

    const organic = cardEl.querySelector(ORGANIC_CHILD_SELECTOR);
    if (organic) {
      const isShape = organic.classList.contains('m3-organic-shape') || organic.classList.contains('score-scallop-bg');
      mot.animate(
        organic,
        isShape
          ? { rotate: entering ? 16 : 0, scale: entering ? 1.12 : 1 }
          : { y: entering ? -2 : 0, scale: entering ? 1.14 : 1 },
        SPRING_PHYSICS
      );
    }
  }

  /**
   * Bind delegated Motion spring interactions (hover, press, focus, and organic
   * shape micro-motion) once on document.
   */
  function bindExpressiveInteractions() {
    if (interactionsBound) return;
    interactionsBound = true;

    document.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'touch') return;
        const morphTarget = e.target.closest(MORPH_SELECTORS);
        if (morphTarget && !morphTarget.contains(e.relatedTarget)) {
          hoverStates.set(morphTarget, true);
          animateMorphElement(morphTarget, 'hover');
        }

        const cardTarget = e.target.closest(CARD_HOVER_SELECTORS);
        if (cardTarget && !cardTarget.contains(e.relatedTarget)) {
          animateCardHover(cardTarget, true);
        }

        const scoreWrap = e.target.closest('.score-ring-wrap');
        if (scoreWrap && !scoreWrap.contains(e.relatedTarget)) {
          const bg = scoreWrap.querySelector('.score-scallop-bg');
          if (bg && !prefersReducedMotion()) {
            getMotionApi()?.animate(bg, { rotate: 22.5, scale: 1.08 }, SPRING_PHYSICS);
          }
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        if (e.pointerType === 'touch') return;
        const morphTarget = e.target.closest(MORPH_SELECTORS);
        if (morphTarget && !morphTarget.contains(e.relatedTarget)) {
          hoverStates.set(morphTarget, false);
          pressStates.set(morphTarget, false);
          animateMorphElement(morphTarget, 'rest');
        }

        const cardTarget = e.target.closest(CARD_HOVER_SELECTORS);
        if (cardTarget && !cardTarget.contains(e.relatedTarget)) {
          animateCardHover(cardTarget, false);
        }

        const scoreWrap = e.target.closest('.score-ring-wrap');
        if (scoreWrap && !scoreWrap.contains(e.relatedTarget)) {
          const bg = scoreWrap.querySelector('.score-scallop-bg');
          if (bg && !prefersReducedMotion()) {
            getMotionApi()?.animate(bg, { rotate: 0, scale: 1 }, SPRING_PHYSICS);
          }
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerdown',
      (e) => {
        const morphTarget = e.target.closest(MORPH_SELECTORS);
        if (morphTarget) {
          pressStates.set(morphTarget, true);
          animateMorphElement(morphTarget, 'press');
        }
        const fab = e.target.closest('.brand-fab, .mobile-brand-btn');
        if (fab && !prefersReducedMotion()) {
          getMotionApi()?.animate(fab, { scale: 0.92, rotate: -6 }, SPRING_PHYSICS);
        }
      },
      { passive: true }
    );

    const handlePointerRelease = (e) => {
      const morphTarget = e.target.closest(MORPH_SELECTORS);
      if (morphTarget && pressStates.get(morphTarget)) {
        pressStates.set(morphTarget, false);
        animateMorphElement(morphTarget, hoverStates.get(morphTarget) ? 'hover' : 'rest');
      }
      const fab = e.target.closest('.brand-fab, .mobile-brand-btn');
      if (fab && !prefersReducedMotion()) {
        getMotionApi()?.animate(fab, { scale: 1, rotate: 0 }, SPRING_PHYSICS);
      }
    };

    document.addEventListener('pointerup', handlePointerRelease, { passive: true });
    document.addEventListener('pointercancel', handlePointerRelease, { passive: true });

    // Subtle organic orb tracking inside Hero Verdict Banner (rAF-throttled, cached rect)
    let heroRect = null;
    let heroMoveRaf = null;
    let pendingHeroEvent = null;

    window.addEventListener('resize', () => { heroRect = null; }, { passive: true });

    document.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'touch') return;
        const hero = e.target.closest('#hero-verdict-card');
        if (hero && !hero.contains(e.relatedTarget)) {
          heroRect = hero.getBoundingClientRect();
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch' || prefersReducedMotion()) return;
        const hero = e.target.closest('#hero-verdict-card');
        if (!hero) return;
        pendingHeroEvent = { hero, clientX: e.clientX, clientY: e.clientY };
        if (heroMoveRaf) return;
        heroMoveRaf = requestAnimationFrame(() => {
          heroMoveRaf = null;
          if (!pendingHeroEvent) return;
          const { hero: targetHero, clientX, clientY } = pendingHeroEvent;
          pendingHeroEvent = null;
          const rect = heroRect || (heroRect = targetHero.getBoundingClientRect());
          if (!rect.width || !rect.height) return;
          const orbA = targetHero.querySelector('.hero-organic-orb--a');
          const orbB = targetHero.querySelector('.hero-organic-orb--b');
          if (!orbA && !orbB) return;
          const nx = (clientX - rect.left) / rect.width - 0.5;
          const ny = (clientY - rect.top) / rect.height - 0.5;
          const mot = getMotionApi();
          if (!mot?.animate) return;
          if (orbA) {
            mot.animate(orbA, { x: nx * 24, y: ny * 18, rotate: nx * 18 }, SPRING_PHYSICS);
          }
          if (orbB) {
            mot.animate(orbB, { x: -nx * 18, y: -ny * 14, rotate: -ny * 20 }, SPRING_PHYSICS);
          }
        });
      },
      { passive: true }
    );
  }

  function animateViewEntrance(viewEl) {
    if (!viewEl || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    const blocks = viewEl.querySelectorAll(':scope > .hero-verdict-card, :scope > .m3-card, :scope > .grid-4 > .metric-tile, :scope > .grid-2 > .m3-card, :scope > .roadmap-banner, :scope > .guide-sections-stack > .m3-card');
    if (!blocks.length) {
      mot.animate(viewEl, { y: [14, 0], scale: [0.985, 1] }, SPRING_PHYSICS);
      mot.animate(viewEl, { opacity: [0, 1] }, { duration: 0.22, ease: 'easeOut' });
      return;
    }

    const delay = mot.stagger ? mot.stagger(0.04, { startDelay: 0.01 }) : 0;
    mot.animate(blocks, { y: [20, 0], scale: [0.96, 1] }, { ...SPRING_PHYSICS, delay });
    mot.animate(blocks, { opacity: [0, 1] }, { duration: 0.24, ease: 'easeOut', delay });
  }

  function animateNavSwitch(activeView) {
    if (prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    document.querySelectorAll(`[data-nav="${activeView}"] .nav-pill`).forEach((pill) => {
      mot.animate(
        pill,
        {
          scaleX: [0.76, 1],
          scaleY: [0.88, 1],
        },
        SPRING_PHYSICS
      );
    });
  }

  function animateContainerChildren(container, selector) {
    if (!container || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    const items = container.querySelectorAll(selector);
    if (!items.length) return;
    const capped = Array.from(items).slice(0, 18);
    const delay = mot.stagger ? mot.stagger(0.03) : 0;

    mot.animate(capped, { y: [14, 0], scale: [0.94, 1] }, { ...SPRING_PHYSICS, delay });
    mot.animate(capped, { opacity: [0, 1] }, { duration: 0.2, ease: 'easeOut', delay });
  }

  function animateModalOpen(dialogEl) {
    if (!dialogEl || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;
    const inner = dialogEl.querySelector('.dialog-inner') || dialogEl;
    mot.animate(
      inner,
      {
        y: [28, 0],
        scale: [0.9, 1],
        borderRadius: ['40px', '28px'],
      },
      SPRING_PHYSICS
    );
    mot.animate(inner, { opacity: [0, 1] }, { duration: 0.2, ease: 'easeOut' });
  }

  function animateSnackbar(snackbarEl, isShowing) {
    if (!snackbarEl || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    if (isShowing) {
      mot.animate(
        snackbarEl,
        {
          y: [24, 0],
          scale: [0.9, 1],
          borderRadius: ['28px', '18px'],
        },
        SPRING_PHYSICS
      );
      mot.animate(snackbarEl, { opacity: [0, 1] }, { duration: 0.18, ease: 'easeOut' });
    } else {
      mot.animate(snackbarEl, { y: [0, 18], scale: [1, 0.94] }, SPRING_PHYSICS);
      mot.animate(snackbarEl, { opacity: 0 }, { duration: 0.16, ease: 'easeOut' });
    }
  }

  function animateStatePulse(targetEl) {
    if (!targetEl || prefersReducedMotion()) return;
    const mot = getMotionApi();
    if (!mot?.animate) return;

    const restPx = getRestRadiusPx(targetEl);
    mot.animate(
      targetEl,
      {
        scale: [0.92, 1],
        borderRadius: ['10px', isPillRestElement(targetEl) ? `${restPx}px` : '16px'],
      },
      SPRING_PHYSICS
    );
  }

  function animateHeroRingSpring(ringEl, circumference, targetOffset) {
    if (!ringEl) return;
    const mot = getMotionApi();
    if (prefersReducedMotion() || !mot?.animate) {
      ringEl.style.strokeDashoffset = String(targetOffset);
      return;
    }
    mot.animate(
      ringEl,
      { strokeDashoffset: [circumference, targetOffset] },
      { type: 'spring', stiffness: 120, damping: 16 }
    );
  }

  function init() {
    publishSpringTokens();
    bindExpressiveInteractions();
  }

  global.GRIP = global.GRIP || {};
  global.GRIP.M3Expressive = {
    DEFAULT_SEED_HEX,
    SPRING_PHYSICS,
    applyDynamicSeedPalette,
    applyCatppuccinPalette,
    applyThemePalette,
    publishSpringTokens,
    bindExpressiveInteractions,
    animateViewEntrance,
    animateNavSwitch,
    animateContainerChildren,
    animateModalOpen,
    animateSnackbar,
    animateStatePulse,
    animateHeroRingSpring,
    init,
  };
})(window);
