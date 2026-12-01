/* ==========================================================================
   Grip - Ride Or Die — Material Design 3 Expressive Engine
   Zero-Dependency Native WAAPI Springs + Pre-baked M3 / Catppuccin Tokens
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_SEED_HEX = '#2563eb';
  const SPRING_EASING =
    'linear(0, 0.151, 0.4462, 0.728, 0.9286, 1.0387, 1.0784, 1.0755, 1.054, 1.0299, 1.0109, 0.9994, 0.9943, 0.9935, 0.9949, 0.9969, 0.9986, 0.9998, 1.0004, 1)';
  const FALLBACK_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
  const SPRING_DURATION_MS = 600;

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
  const activeAnims = new WeakMap();
  const appliedInlineTokens = new Set();
  let lastPaletteKey = '';
  let interactionsBound = false;
  let resolvedSpringEasing = null;

  const prefersReducedMotion = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function getSpringEasing() {
    if (resolvedSpringEasing) return resolvedSpringEasing;
    try {
      if (
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('animation-timing-function', SPRING_EASING)
      ) {
        resolvedSpringEasing = SPRING_EASING;
        return resolvedSpringEasing;
      }
    } catch {
      // Fallback below
    }
    resolvedSpringEasing = FALLBACK_EASING;
    return resolvedSpringEasing;
  }

  function waapiAnimate(el, keyframes, options = {}, trackKey = null) {
    if (!el || typeof el.animate !== 'function') return null;
    if (trackKey) {
      let map = activeAnims.get(el);
      if (!map) {
        map = new Map();
        activeAnims.set(el, map);
      }
      const prev = map.get(trackKey);
      if (prev) {
        try {
          prev.cancel();
        } catch {
          // Ignore
        }
      }
      const anim = el.animate(keyframes, {
        duration: SPRING_DURATION_MS,
        easing: getSpringEasing(),
        ...options,
      });
      map.set(trackKey, anim);
      return anim;
    }
    return el.animate(keyframes, {
      duration: SPRING_DURATION_MS,
      easing: getSpringEasing(),
      ...options,
    });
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
   * Restore Grip's pre-baked Material 3 tonal palette (defined in css/m3-tokens.css)
   * by clearing any runtime Catppuccin token overrides.
   */
  function applyDynamicSeedPalette(isDark = false) {
    const cleanSeed = DEFAULT_SEED_HEX;
    const paletteKey = `original:${cleanSeed}:${isDark ? 'dark' : 'light'}`;
    if (paletteKey === lastPaletteKey) return cleanSeed;

    const rootStyle = document.documentElement.style;
    for (const cssVar of appliedInlineTokens) {
      rootStyle.removeProperty(cssVar);
    }
    appliedInlineTokens.clear();

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const surfaceLow =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--md-sys-color-surface-container-low')
          .trim() || (isDark ? '#111b31' : '#f6faff');
      themeMeta.setAttribute('content', surfaceLow);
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
      appliedInlineTokens.add(name);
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
    // Spring tokens are declared directly in css/m3-tokens.css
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

    const restPx = getRestRadiusPx(el);
    const { hoverPx, pressPx } = getMorphRadiiPx(el, restPx);
    const currentTransform = el.dataset.m3Transform || 'scale(1)';
    const activeRadius = el.dataset.m3RadiusPx ? `${el.dataset.m3RadiusPx}px` : '';

    if (targetState === 'press') {
      const fromRadius = activeRadius || `${hoverPx}px`;
      const toTransform = 'scale(0.95)';
      el.dataset.m3RadiusPx = String(pressPx);
      el.dataset.m3Transform = toTransform;
      waapiAnimate(
        el,
        [
          { borderRadius: fromRadius, transform: currentTransform },
          { borderRadius: `${pressPx}px`, transform: toTransform },
        ],
        { fill: 'forwards' },
        'morph'
      );
      return;
    }

    if (targetState === 'hover') {
      const fromRadius = activeRadius || `${restPx}px`;
      const toTransform = 'scale(1.035)';
      el.dataset.m3RadiusPx = String(hoverPx);
      el.dataset.m3Transform = toTransform;
      waapiAnimate(
        el,
        [
          { borderRadius: fromRadius, transform: currentTransform },
          { borderRadius: `${hoverPx}px`, transform: toTransform },
        ],
        { fill: 'forwards' },
        'morph'
      );
      return;
    }

    const currentFrom = activeRadius || `${hoverPx}px`;
    el.dataset.m3RadiusPx = String(restPx);
    delete el.dataset.m3Transform;
    const anim = waapiAnimate(
      el,
      [
        { borderRadius: currentFrom, transform: currentTransform },
        { borderRadius: `${restPx}px`, transform: 'scale(1)' },
      ],
      { fill: 'none' },
      'morph'
    );
    if (anim?.finished) {
      anim.finished
        .then(() => {
          if (!hoverStates.get(el) && !pressStates.get(el)) {
            delete el.dataset.m3RadiusPx;
          }
        })
        .catch(() => {});
    }
  }

  function animateCardHover(cardEl, entering) {
    if (!cardEl || prefersReducedMotion()) return;

    const isWideRow = cardEl.classList.contains('daily-row');
    const hoverTf = isWideRow ? 'translateY(-2px) scale(1.004)' : 'translateY(-3px) scale(1.015)';

    waapiAnimate(
      cardEl,
      entering
        ? [{ transform: 'translateY(0) scale(1)' }, { transform: hoverTf }]
        : [{ transform: hoverTf }, { transform: 'translateY(0) scale(1)' }],
      { fill: entering ? 'forwards' : 'none' },
      'cardHover'
    );

    const organic = cardEl.querySelector(ORGANIC_CHILD_SELECTOR);
    if (organic) {
      const isShape = organic.classList.contains('m3-organic-shape') || organic.classList.contains('score-scallop-bg');
      const restTf = isShape ? 'rotate(0deg) scale(1)' : 'translateY(0) scale(1)';
      const activeTf = isShape ? 'rotate(16deg) scale(1.12)' : 'translateY(-2px) scale(1.14)';
      waapiAnimate(
        organic,
        entering
          ? [{ transform: restTf }, { transform: activeTf }]
          : [{ transform: activeTf }, { transform: restTf }],
        { fill: entering ? 'forwards' : 'none' },
        'organicHover'
      );
    }
  }

  /**
   * Bind delegated native WAAPI spring interactions (hover, press, focus, and organic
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
            waapiAnimate(
              bg,
              [{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(22.5deg) scale(1.08)' }],
              { fill: 'forwards' },
              'scoreBg'
            );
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
            waapiAnimate(
              bg,
              [{ transform: 'rotate(22.5deg) scale(1.08)' }, { transform: 'rotate(0deg) scale(1)' }],
              { fill: 'none' },
              'scoreBg'
            );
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
          waapiAnimate(
            fab,
            [{ transform: 'scale(1) rotate(0deg)' }, { transform: 'scale(0.92) rotate(-6deg)' }],
            { fill: 'forwards' },
            'fabPress'
          );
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
        waapiAnimate(
          fab,
          [{ transform: 'scale(0.92) rotate(-6deg)' }, { transform: 'scale(1) rotate(0deg)' }],
          { fill: 'none' },
          'fabPress'
        );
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
          if (orbA) {
            waapiAnimate(
              orbA,
              [{ transform: `translate(${(nx * 24).toFixed(1)}px, ${(ny * 18).toFixed(1)}px) rotate(${(nx * 18).toFixed(1)}deg)` }],
              { fill: 'forwards', duration: 220, easing: 'ease-out' },
              'orbA'
            );
          }
          if (orbB) {
            waapiAnimate(
              orbB,
              [{ transform: `translate(${(-nx * 18).toFixed(1)}px, ${(-ny * 14).toFixed(1)}px) rotate(${(-ny * 20).toFixed(1)}deg)` }],
              { fill: 'forwards', duration: 220, easing: 'ease-out' },
              'orbB'
            );
          }
        });
      },
      { passive: true }
    );
  }

  function animateViewEntrance(viewEl) {
    if (!viewEl || prefersReducedMotion()) return;

    const blocks = viewEl.querySelectorAll(
      ':scope > .hero-verdict-card, :scope > .m3-card, :scope > .grid-4 > .metric-tile, :scope > .grid-2 > .m3-card, :scope > .roadmap-banner, :scope > .guide-sections-stack > .m3-card'
    );
    if (!blocks.length) {
      waapiAnimate(
        viewEl,
        [{ transform: 'translateY(10px) scale(0.99)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 320 },
        'viewEntranceTransform'
      );
      waapiAnimate(
        viewEl,
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, easing: 'ease-out' },
        'viewEntranceOpacity'
      );
      return;
    }

    blocks.forEach((block, idx) => {
      const delay = Math.min(idx * 24, 140);
      waapiAnimate(
        block,
        [{ transform: 'translateY(12px) scale(0.985)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 340, delay, fill: 'backwards' },
        'viewEntranceTransform'
      );
      waapiAnimate(
        block,
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 200, easing: 'ease-out', delay, fill: 'backwards' },
        'viewEntranceOpacity'
      );
    });
  }

  function animateNavSwitch(activeView) {
    if (prefersReducedMotion()) return;

    document.querySelectorAll(`[data-nav="${activeView}"] .nav-pill`).forEach((pill) => {
      waapiAnimate(
        pill,
        [{ transform: 'scaleX(0.76) scaleY(0.88)' }, { transform: 'scaleX(1) scaleY(1)' }],
        {},
        'navPill'
      );
    });
  }

  function animateContainerChildren(container, selector) {
    if (!container || prefersReducedMotion()) return;

    const items = container.querySelectorAll(selector);
    if (!items.length) return;
    const capped = Array.from(items).slice(0, 18);

    capped.forEach((item, idx) => {
      const delay = Math.min(idx * 24, 180);
      waapiAnimate(
        item,
        [{ transform: 'translateY(10px) scale(0.97)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 320, delay, fill: 'backwards' },
        'childEntranceTransform'
      );
      waapiAnimate(
        item,
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, easing: 'ease-out', delay, fill: 'backwards' },
        'childEntranceOpacity'
      );
    });
  }

  function animateModalOpen(dialogEl) {
    if (!dialogEl || prefersReducedMotion()) return;
    const inner = dialogEl.querySelector('.dialog-inner') || dialogEl;
    waapiAnimate(
      inner,
      [
        { transform: 'translateY(28px) scale(0.9)', borderRadius: '40px' },
        { transform: 'translateY(0) scale(1)', borderRadius: '28px' },
      ],
      {},
      'modalOpen'
    );
    waapiAnimate(inner, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }

  function animateSnackbar(snackbarEl, isShowing) {
    if (!snackbarEl || prefersReducedMotion()) return;

    if (isShowing) {
      waapiAnimate(
        snackbarEl,
        [
          { transform: 'translateX(-50%) translateY(24px) scale(0.9)', borderRadius: '28px', opacity: 0 },
          { transform: 'translateX(-50%) translateY(0) scale(1)', borderRadius: '9999px', opacity: 1 },
        ],
        { duration: 240, easing: 'ease-out' },
        'snackbar'
      );
    } else {
      waapiAnimate(
        snackbarEl,
        [
          { transform: 'translateX(-50%) translateY(0) scale(1)', opacity: 1 },
          { transform: 'translateX(-50%) translateY(18px) scale(0.94)', opacity: 0 },
        ],
        { duration: 160, easing: 'ease-out' },
        'snackbar'
      );
    }
  }

  function animateStatePulse(targetEl) {
    if (!targetEl || prefersReducedMotion()) return;

    const restPx = getRestRadiusPx(targetEl);
    waapiAnimate(
      targetEl,
      [
        { transform: 'scale(0.92)', borderRadius: '10px' },
        { transform: 'scale(1)', borderRadius: isPillRestElement(targetEl) ? `${restPx}px` : '16px' },
      ],
      {},
      'pulse'
    );
  }

  function animateHeroRingSpring(ringEl, circumference, targetOffset) {
    if (!ringEl) return;
    ringEl.style.strokeDashoffset = String(targetOffset);
    if (prefersReducedMotion()) return;
    waapiAnimate(
      ringEl,
      [{ strokeDashoffset: circumference }, { strokeDashoffset: targetOffset }],
      { duration: 720, fill: 'none' },
      'heroRing'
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
