/* ==========================================================================
   Grip - Ride Or Die — Material Design 3 Expressive Engine
   Dynamic Color (@material/material-color-utilities) + Spring Physics (motion)
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_SEED_HEX = '#2563eb';

  const SPRING_PHYSICS = Object.freeze({
    type: 'spring',
    stiffness: 400,
    damping: 25,
  });

  const MORPH_SELECTORS =
    '.m3-btn, .m3-chip, .m3-seg-btn, .trip-pill, .alt-chip, .wardrobe-mini-pill, .gear-extra-chip, .fuel-series-pill, .cockpit-alt-tip, .icon-btn';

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

  /**
   * Build Grip's fixed Material 3 tonal palette (Sky/Ice-Blue Light & Deep Navy-Slate Dark)
   * from DEFAULT_SEED_HEX using @material/material-color-utilities.
   */
  function applyDynamicSeedPalette(isDark = false) {
    const cleanSeed = DEFAULT_SEED_HEX;
    const paletteKey = `${cleanSeed}:${isDark ? 'dark' : 'light'}`;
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
    if (el.classList.contains('alt-chip') || el.classList.contains('fuel-series-pill')) return false;
    if (el.classList.contains('m3-chip') && el.classList.contains('selected')) return false;
    return true;
  }

  function getRestRadiusPx(el) {
    if (el.classList.contains('m3-seg-btn')) {
      return el.classList.contains('active') ? Math.max(18, Math.round(el.offsetHeight / 2) || 20) : 12;
    }
    if (el.classList.contains('alt-chip') || el.classList.contains('fuel-series-pill')) {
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
      el.classList.contains('fuel-series-pill')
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

    // Subtle organic orb tracking inside Hero Verdict Banner
    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch' || prefersReducedMotion()) return;
        const hero = e.target.closest('#hero-verdict-card');
        if (!hero) return;
        const orbA = hero.querySelector('.hero-organic-orb--a');
        const orbB = hero.querySelector('.hero-organic-orb--b');
        if (!orbA && !orbB) return;
        const rect = hero.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const mot = getMotionApi();
        if (!mot?.animate) return;
        if (orbA) {
          mot.animate(orbA, { x: nx * 24, y: ny * 18, rotate: nx * 18 }, SPRING_PHYSICS);
        }
        if (orbB) {
          mot.animate(orbB, { x: -nx * 18, y: -ny * 14, rotate: -ny * 20 }, SPRING_PHYSICS);
        }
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
