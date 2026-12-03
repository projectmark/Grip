/* ==========================================================================
   Grip - Ride Or Die — Dual-Theme Motion & Interaction Engine
   Liquid Glass: Tactile iOS-style scale & lift (fixed corner radii)
   Material Design 3: Spring physics + M3 button/chip shape morphing
   ========================================================================== */

(function (global) {
  'use strict';

  const DEFAULT_SEED_HEX = '#2563eb';
  const SPRING_EASING =
    'linear(0, 0.151, 0.4462, 0.728, 0.9286, 1.0387, 1.0784, 1.0755, 1.054, 1.0299, 1.0109, 0.9994, 0.9943, 0.9935, 0.9949, 0.9969, 0.9986, 0.9998, 1.0004, 1)';
  const FALLBACK_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
  const SPRING_DURATION_MS = 520;

  const SPRING_PHYSICS = Object.freeze({
    type: 'spring',
    stiffness: 400,
    damping: 25,
  });

  const INTERACTIVE_SELECTORS =
    '.m3-btn, .m3-chip, .m3-seg-btn, .alt-chip, .wardrobe-mini-pill, .gear-extra-chip, .fuel-series-pill, .cockpit-alt-tip, .icon-btn';

  const CARD_HOVER_SELECTORS =
    '.metric-tile, .commute-hero-card, .gear-row, .live-weather-hero, .checkpoint-card, .hour-pill, .daily-row, .profile-card, .coverage-season-card, .info-step-card, .cockpit-vehicle-box, .cockpit-sparkline-row';

  const hoverStates = new WeakMap();
  const pressStates = new WeakMap();
  const activeAnims = new WeakMap();
  let interactionsBound = false;
  let resolvedSpringEasing = null;

  const prefersReducedMotion = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const isM3Theme = () => document.documentElement.getAttribute('data-theme-pack') === 'm3';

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

  function applyThemePalette({ isDark = false } = {}) {
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#081121' : '#eef4fb');
    }
    return DEFAULT_SEED_HEX;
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
    const minSide = Math.min(el.offsetWidth || 42, el.offsetHeight || 42);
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

  function animateInteractiveElement(el, targetState) {
    if (!el || prefersReducedMotion()) return;

    const currentTransform = el.dataset.m3Transform || 'scale(1)';

    // Liquid Glass: crisp iOS tactile scale without altering border-radius
    if (!isM3Theme()) {
      delete el.dataset.m3RadiusPx;
      if (targetState === 'press') {
        const toTf = 'scale(0.96)';
        el.dataset.m3Transform = toTf;
        waapiAnimate(el, [{ transform: currentTransform }, { transform: toTf }], { fill: 'forwards', duration: 220 }, 'morph');
        return;
      }
      if (targetState === 'hover') {
        const toTf = 'scale(1.025)';
        el.dataset.m3Transform = toTf;
        waapiAnimate(el, [{ transform: currentTransform }, { transform: toTf }], { fill: 'forwards', duration: 340 }, 'morph');
        return;
      }
      delete el.dataset.m3Transform;
      waapiAnimate(el, [{ transform: currentTransform }, { transform: 'scale(1)' }], { fill: 'none', duration: 360 }, 'morph');
      return;
    }

    // Material Design 3: signature M3 border-radius morphing + spring physics
    const restPx = getRestRadiusPx(el);
    const { hoverPx, pressPx } = getMorphRadiiPx(el, restPx);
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
      const toTransform = 'scale(1.03)';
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
    const hoverTf = isWideRow ? 'translateY(-1.5px) scale(1.003)' : 'translateY(-2px) scale(1.01)';

    waapiAnimate(
      cardEl,
      entering
        ? [{ transform: 'translateY(0) scale(1)' }, { transform: hoverTf }]
        : [{ transform: hoverTf }, { transform: 'translateY(0) scale(1)' }],
      { fill: entering ? 'forwards' : 'none', duration: 380 },
      'cardHover'
    );
  }

  function bindExpressiveInteractions() {
    if (interactionsBound) return;
    interactionsBound = true;

    document.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'touch') return;
        const morphTarget = e.target.closest(INTERACTIVE_SELECTORS);
        if (morphTarget && !morphTarget.contains(e.relatedTarget)) {
          hoverStates.set(morphTarget, true);
          animateInteractiveElement(morphTarget, 'hover');
        }

        const cardTarget = e.target.closest(CARD_HOVER_SELECTORS);
        if (cardTarget && !cardTarget.contains(e.relatedTarget)) {
          animateCardHover(cardTarget, true);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        if (e.pointerType === 'touch') return;
        const morphTarget = e.target.closest(INTERACTIVE_SELECTORS);
        if (morphTarget && !morphTarget.contains(e.relatedTarget)) {
          hoverStates.set(morphTarget, false);
          pressStates.set(morphTarget, false);
          animateInteractiveElement(morphTarget, 'rest');
        }

        const cardTarget = e.target.closest(CARD_HOVER_SELECTORS);
        if (cardTarget && !cardTarget.contains(e.relatedTarget)) {
          animateCardHover(cardTarget, false);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerdown',
      (e) => {
        const morphTarget = e.target.closest(INTERACTIVE_SELECTORS);
        if (morphTarget) {
          pressStates.set(morphTarget, true);
          animateInteractiveElement(morphTarget, 'press');
        }
        const fab = e.target.closest('.brand-fab, .mobile-brand-btn');
        if (fab && !prefersReducedMotion()) {
          waapiAnimate(
            fab,
            [{ transform: 'scale(1)' }, { transform: 'scale(0.93)' }],
            { fill: 'forwards', duration: 200 },
            'fabPress'
          );
        }
      },
      { passive: true }
    );

    const handlePointerRelease = (e) => {
      const morphTarget = e.target.closest(INTERACTIVE_SELECTORS);
      if (morphTarget && pressStates.get(morphTarget)) {
        pressStates.set(morphTarget, false);
        animateInteractiveElement(morphTarget, hoverStates.get(morphTarget) ? 'hover' : 'rest');
      }
      const fab = e.target.closest('.brand-fab, .mobile-brand-btn');
      if (fab && !prefersReducedMotion()) {
        waapiAnimate(
          fab,
          [{ transform: 'scale(0.93)' }, { transform: 'scale(1)' }],
          { fill: 'none', duration: 340 },
          'fabPress'
        );
      }
    };

    document.addEventListener('pointerup', handlePointerRelease, { passive: true });
    document.addEventListener('pointercancel', handlePointerRelease, { passive: true });
  }

  function animateViewEntrance(viewEl) {
    if (!viewEl || prefersReducedMotion()) return;

    const blocks = viewEl.querySelectorAll(
      ':scope > .hero-verdict-card, :scope > .commute-trips-grid > .commute-hero-card, :scope > .m3-card, :scope > .grid-4 > .metric-tile, :scope > .grid-2 > .m3-card, :scope > .roadmap-banner, :scope > .guide-sections-stack > .m3-card'
    );
    if (!blocks.length) {
      waapiAnimate(
        viewEl,
        [{ transform: 'translateY(8px) scale(0.992)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 300 },
        'viewEntranceTransform'
      );
      waapiAnimate(viewEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }, 'viewEntranceOpacity');
      return;
    }

    blocks.forEach((block, idx) => {
      const delay = Math.min(idx * 22, 130);
      waapiAnimate(
        block,
        [{ transform: 'translateY(10px) scale(0.988)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 320, delay, fill: 'backwards' },
        'viewEntranceTransform'
      );
      waapiAnimate(
        block,
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 180, easing: 'ease-out', delay, fill: 'backwards' },
        'viewEntranceOpacity'
      );
    });
  }

  function animateNavSwitch(activeView) {
    if (prefersReducedMotion()) return;
    document.querySelectorAll(`[data-nav="${activeView}"] .nav-pill`).forEach((pill) => {
      waapiAnimate(pill, [{ transform: 'scaleX(0.8) scaleY(0.9)' }, { transform: 'scaleX(1) scaleY(1)' }], {}, 'navPill');
    });
  }

  function animateContainerChildren(container, selector) {
    if (!container || prefersReducedMotion()) return;
    const items = container.querySelectorAll(selector);
    if (!items.length) return;
    const capped = Array.from(items).slice(0, 18);

    capped.forEach((item, idx) => {
      const delay = Math.min(idx * 20, 160);
      waapiAnimate(
        item,
        [{ transform: 'translateY(8px) scale(0.98)' }, { transform: 'translateY(0) scale(1)' }],
        { duration: 280, delay, fill: 'backwards' },
        'childEntranceTransform'
      );
      waapiAnimate(
        item,
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 170, easing: 'ease-out', delay, fill: 'backwards' },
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
        { transform: 'translateY(20px) scale(0.94)' },
        { transform: 'translateY(0) scale(1)' },
      ],
      {},
      'modalOpen'
    );
    waapiAnimate(inner, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }

  function animateSnackbar(snackbarEl, isShowing) {
    if (!snackbarEl || prefersReducedMotion()) return;
    if (isShowing) {
      waapiAnimate(
        snackbarEl,
        [
          { transform: 'translateX(-50%) translateY(20px) scale(0.94)', opacity: 0 },
          { transform: 'translateX(-50%) translateY(0) scale(1)', opacity: 1 },
        ],
        { duration: 220, easing: 'ease-out' },
        'snackbar'
      );
    } else {
      waapiAnimate(
        snackbarEl,
        [
          { transform: 'translateX(-50%) translateY(0) scale(1)', opacity: 1 },
          { transform: 'translateX(-50%) translateY(14px) scale(0.96)', opacity: 0 },
        ],
        { duration: 150, easing: 'ease-out' },
        'snackbar'
      );
    }
  }

  function animateStatePulse(targetEl) {
    if (!targetEl || prefersReducedMotion()) return;
    if (!isM3Theme()) {
      waapiAnimate(targetEl, [{ transform: 'scale(0.94)' }, { transform: 'scale(1)' }], { duration: 300 }, 'pulse');
      return;
    }
    const restPx = getRestRadiusPx(targetEl);
    waapiAnimate(
      targetEl,
      [
        { transform: 'scale(0.93)', borderRadius: '10px' },
        { transform: 'scale(1)', borderRadius: isPillRestElement(targetEl) ? `${restPx}px` : '16px' },
      ],
      {},
      'pulse'
    );
  }

  function animateHeroRingSpring(ringEl, circumference, targetOffset) {
    if (!ringEl || prefersReducedMotion()) {
      if (ringEl) ringEl.style.strokeDashoffset = String(targetOffset);
      return;
    }
    const currentOffset = parseFloat(ringEl.style.strokeDashoffset) || circumference;
    ringEl.style.strokeDashoffset = String(targetOffset);
    waapiAnimate(
      ringEl,
      [{ strokeDashoffset: `${currentOffset}px` }, { strokeDashoffset: `${targetOffset}px` }],
      {},
      'heroRing'
    );
  }

  function init() {
    bindExpressiveInteractions();
  }

  global.GRIP = global.GRIP || {};
  global.GRIP.M3Expressive = {
    SPRING_PHYSICS,
    init,
    applyThemePalette,
    animateViewEntrance,
    animateNavSwitch,
    animateContainerChildren,
    animateModalOpen,
    animateSnackbar,
    animateStatePulse,
    animateHeroRingSpring,
  };
})(window);
