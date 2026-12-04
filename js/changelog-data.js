/* ==========================================================================
   Grip - Ride Or Die — SemVer 2.0.0 Changelog Data (NL & EN)
   Gesynchroniseerd met CHANGELOG.md voor directe in-app weergave (file:// safe)
   ========================================================================== */

(function (global) {
  'use strict';

  const SEMVER_POLICY = Object.freeze({
    nl: 'Vanaf 0.1.0-beta volgt Grip Semantic Versioning 2.0.0 (MAJOR.MINOR.PATCH[-prerelease]) en Keep a Changelog 1.1.0. Alle voorgaande iteraties vormden de alpha-testfase en zijn hernummerd naar 0.0.1-alpha t/m 0.0.5-alpha.',
    en: 'Starting from 0.1.0-beta, Grip follows Semantic Versioning 2.0.0 (MAJOR.MINOR.PATCH[-prerelease]) and Keep a Changelog 1.1.0. All prior iterations formed the alpha testing phase and have been renumbered to 0.0.1-alpha through 0.0.5-alpha.',
  });

  /**
   * Gestandaardiseerde wijzigingstypen (Keep a Changelog 1.1.0 × Grip verkeerslichtkleuren).
   * - green  (groen)  : Nieuwe functies en uitbreidingen (added)
   * - orange (oranje) : Wijzigingen en uitfaseringen (changed, deprecated)
   * - red    (rood)   : Fixes, verwijderingen en beveiliging (fixed, removed, security)
   */
  const CHANGE_TYPES = Object.freeze([
    Object.freeze({
      key: 'added',
      tone: 'green',
      badgeClass: 'status-green',
      symbol: '+',
      i18nKey: 'guide.changelogCatAdded',
      markdownHeading: Object.freeze({ nl: 'Toegevoegd', en: 'Added' }),
      fallback: Object.freeze({ nl: 'Toegevoegd', en: 'Added' }),
    }),
    Object.freeze({
      key: 'changed',
      tone: 'orange',
      badgeClass: 'status-yellow',
      symbol: '~',
      i18nKey: 'guide.changelogCatChanged',
      markdownHeading: Object.freeze({ nl: 'Gewijzigd', en: 'Changed' }),
      fallback: Object.freeze({ nl: 'Gewijzigd', en: 'Changed' }),
    }),
    Object.freeze({
      key: 'deprecated',
      tone: 'orange',
      badgeClass: 'status-yellow',
      symbol: '!',
      i18nKey: 'guide.changelogCatDeprecated',
      markdownHeading: Object.freeze({ nl: 'Verouderd', en: 'Deprecated' }),
      fallback: Object.freeze({ nl: 'Verouderd', en: 'Deprecated' }),
    }),
    Object.freeze({
      key: 'fixed',
      tone: 'red',
      badgeClass: 'status-red',
      symbol: '✓',
      i18nKey: 'guide.changelogCatFixed',
      markdownHeading: Object.freeze({ nl: 'Opgelost', en: 'Fixed' }),
      fallback: Object.freeze({ nl: 'Opgelost', en: 'Fixed' }),
    }),
    Object.freeze({
      key: 'removed',
      tone: 'red',
      badgeClass: 'status-red',
      symbol: '−',
      i18nKey: 'guide.changelogCatRemoved',
      markdownHeading: Object.freeze({ nl: 'Verwijderd', en: 'Removed' }),
      fallback: Object.freeze({ nl: 'Verwijderd', en: 'Removed' }),
    }),
    Object.freeze({
      key: 'security',
      tone: 'red',
      badgeClass: 'status-red',
      symbol: '⚑',
      i18nKey: 'guide.changelogCatSecurity',
      markdownHeading: Object.freeze({ nl: 'Beveiliging', en: 'Security' }),
      fallback: Object.freeze({ nl: 'Beveiliging', en: 'Security' }),
    }),
  ]);

  const CHANGE_TYPE_MAP = Object.freeze(
    CHANGE_TYPES.reduce((acc, type) => {
      acc[type.key] = type;
      return acc;
    }, {})
  );

  const RELEASE_STAGES = Object.freeze({
    stable: Object.freeze({
      badgeClass: 'status-green',
      i18nKey: 'guide.stageStable',
      fallback: Object.freeze({ nl: 'Stabiel', en: 'Stable' }),
    }),
    rc: Object.freeze({
      badgeClass: 'status-tertiary',
      i18nKey: 'guide.stageRc',
      fallback: Object.freeze({ nl: 'RC', en: 'RC' }),
    }),
    beta: Object.freeze({
      badgeClass: 'status-blue',
      i18nKey: 'guide.stageBeta',
      fallback: Object.freeze({ nl: 'Beta', en: 'Beta' }),
    }),
    alpha: Object.freeze({
      badgeClass: 'status-neutral',
      i18nKey: 'guide.stageAlpha',
      fallback: Object.freeze({ nl: 'Alpha', en: 'Alpha' }),
    }),
  });

  const RELEASES = Object.freeze([
    {
      version: '0.2.0-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Changelog-tijdlijn & gestandaardiseerde groen/oranje/rood labels',
        summary:
          'Vernieuwt de in-app changelog tot een verticale release-tijdlijn met centrale Keep a Changelog 1.1.0-standaardisatie op het Grip-verkeerslichtpalet en klikbare typefilters.',
        added: [
          'Verticale release-tijdlijn onder Uitleg → Changelog en versies met datum/versie-rail, continue verbindingslijn, release-nodes (Actueel, Beta, Alpha) en compacte overzichtsbadges per release.',
          'Centrale CHANGE_TYPES-, CHANGE_TYPE_MAP- en RELEASE_STAGES-standaardisatie in js/changelog-data.js (groen: Toegevoegd, oranje: Gewijzigd / Verouderd, rood: Opgelost / Verwijderd / Beveiliging).',
          'Klikbare typefilter- en legendabalk met aantallen om de tijdlijn direct op wijzigingstype te filteren.',
        ],
        changed: [
          'Gestandaardiseerde groen/oranje/rood labelindeling vastgelegd in GEMINI.md, CHANGELOG.md en README.md voor alle toekomstige releases.',
        ],
      },
      en: {
        title: 'Changelog timeline & standardized green/orange/red labels',
        summary:
          'Transforms the in-app changelog into a vertical release timeline with centralized Keep a Changelog 1.1.0 traffic-light labels and interactive type filter pills.',
        added: [
          'Vertical release timeline under Guide → Changelog & Versions featuring a date/version rail, continuous spine, milestone nodes (Latest, Beta, Alpha), and compact per-release stat pills.',
          'Centralized CHANGE_TYPES, CHANGE_TYPE_MAP, and RELEASE_STAGES standardization in js/changelog-data.js (green: Added, orange: Changed / Deprecated, red: Fixed / Removed / Security).',
          'Interactive type filter and legend bar with item counts to filter the timeline by change category.',
        ],
        changed: [
          'Documented the standardized green/orange/red changelog label schema across GEMINI.md, CHANGELOG.md, and README.md for future releases.',
        ],
      },
    },
    {
      version: '0.1.1-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Patchrelease · Horizontale overflow-fix, opschoning & Gemini-instructies',
        summary:
          'Voorkomt ongewenst horizontaal scrollen, schoont legacy-versieverwijzingen op en legt verplichte SemVer-, changelog- en commit-regels vast in GEMINI.md.',
        added: [
          'Projectinstructies in GEMINI.md met verplichte regels voor Semantic Versioning 2.0.0, dubbele changelog-synchronisatie (CHANGELOG.md + js/changelog-data.js) en het altijd committen van elke wijziging in Git.',
        ],
        changed: [
          'Legacy-versiebadges en oude interne versieverwijzingen opgeruimd uit CHANGELOG.md, README.md, js/changelog-data.js, js/i18n.js en js/ui/guide.js.',
        ],
        fixed: [
          'Ongewenste horizontale pagina-overflow voorkomen met overflow-x: clip en aangescherpte flex/grid-containment (minmax(0, 1fr) en min-width: 0) in css/styles.css.',
        ],
      },
      en: {
        title: 'Patch release · Horizontal overflow fix, cleanup & Gemini rules',
        summary:
          'Prevents unwanted horizontal scrolling, removes legacy version references, and adds mandatory SemVer, changelog, and Git commit rules in GEMINI.md.',
        added: [
          'Added GEMINI.md project instructions enforcing Semantic Versioning 2.0.0, dual changelog synchronization (CHANGELOG.md + js/changelog-data.js), and committing every change in Git.',
        ],
        changed: [
          'Removed legacy version badges and old internal version references across CHANGELOG.md, README.md, js/changelog-data.js, js/i18n.js, and js/ui/guide.js.',
        ],
        fixed: [
          'Prevented unwanted horizontal page scroll with overflow-x: clip and tightened flex/grid containment (minmax(0, 1fr) and min-width: 0) in css/styles.css.',
        ],
      },
    },
    {
      version: '0.1.0-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Eerste bètarelease · Dual-theme UI, hybride Cockpit & SemVer',
        summary:
          'Eerste bètarelease onder SemVer 2.0.0 met twee schakelbare designtalen, vernieuwde hybride Cockpit, uniforme caching, herschreven documentatie en ingebouwde changelog.',
        added: [
          'Eerste bètarelease onder Semantic Versioning 2.0.0 (0.1.0-beta) met formele SemVer-metadata in js/config.js en appVersion in JSON-back-ups.',
          'Twee schakelbare designtalen op het Ride Or Die-palet: Standaard (gelaagd frosted glass, 1px lichtranden en subtiele functionele glows) en zuiver Material Design 3 (matte tonale vlakken en shape-morphing zonder glows), beide in Licht, Automatisch en Donker.',
          'Hybride Cockpit met prominente Ochtendrit- en Avondrit-kaarten naast elkaar, inclusief eigen KPI-balk (Temp, Regen, Stoten), statusbadge, ritconclusie en klikbare uitwijktip.',
          'Snelle ⇄ Wissel-knop in de bovenbalk om vertrek en bestemming vanuit elk scherm direct om te draaien.',
          'In-app leesbare en doorzoekbare Changelog en versies onder Uitleg, inclusief directe snelknop met actuele versie onder Instellingen.',
        ],
        changed: [
          'README.md en de ingebouwde Uitleg volledig herschreven op basis van een volledige code-analyse (inclusief alle drempels, neerslag-/wind-/koude-/hitte-/herfstregels, zonnestand, kledingkastlogica, cache-TTL’s en databronnen).',
          'Uniforme CacheStore (js/cache-store.js) met Europe/Amsterdam-daggrenzen, vooraf geparste Float64Array epoch-timestamps voor kwartier-matching en niet-blokkerend laden van CBS StatLine-pompprijzen.',
          'Standaard-thema aangescherpt en Material Design 3-contrast en tonale tokens verbeterd.',
        ],
        fixed: [
          'Randclipping voorkomen bij teruglopende gesegmenteerde knoppenbalken (o.a. op smallere schermen).',
          'Dode verwijzingen naar de verwijderde reference/-map opgeruimd uit CHANGELOG.md, README.md en js/score-engine.js.',
        ],
        removed: [
          'Catppuccin-thema’s, zware 4-assige Roboto Flex-fontbundel, gekartelde bloem-/scallop-maskers, muisvolgende orbs, dubbele desktop-actieknoppen en de legacy reference/-map.',
        ],
      },
      en: {
        title: 'First beta release · Dual-theme UI, hybrid Cockpit & SemVer',
        summary:
          'First beta release under SemVer 2.0.0 with two switchable design languages, hybrid Cockpit ride cards, unified caching, rewritten documentation, and an in-app changelog.',
        added: [
          'First beta release under Semantic Versioning 2.0.0 (0.1.0-beta) with SemVer metadata in js/config.js and appVersion in JSON backups.',
          'Two switchable design languages on the Ride Or Die palette: Default (layered frosted glass, 1px specular borders, and subtle functional glows) and pure Material Design 3 (high-contrast matte tonal surfaces and shape morphing without glows), both in Light, Automatic, and Dark.',
          'Hybrid Cockpit with prominent side-by-side Morning and Evening Ride cards featuring per-leg KPI strips (Temp, Rain, Gusts), status badges, ride summaries, and one-click departure tips.',
          'Quick ⇄ Swap button in the top bar to reverse departure and destination from any screen.',
          'In-app readable and searchable Changelog & Versions tab inside Guide, plus a direct versioned shortcut button under Settings.',
        ],
        changed: [
          'Completely rewrote README.md and the built-in Guide from a full codebase audit (covering all scoring rules, rain/wind/cold/heat/autumn penalties, solar glare, wardrobe matching, cache TTLs, and data sources).',
          'Unified CacheStore (js/cache-store.js) with Europe/Amsterdam day boundaries, pre-parsed Float64Array epoch timestamps for 15-min slot matching, and non-blocking CBS StatLine fuel fetching.',
          'Refined the Default theme and improved Material Design 3 contrast and tonal tokens.',
        ],
        fixed: [
          'Prevented border clipping on wrapped segmented button bars.',
          'Cleaned up dead links to the removed reference/ directory across CHANGELOG.md, README.md, and js/score-engine.js.',
        ],
        removed: [
          'Catppuccin themes, heavy 4-axis Roboto Flex font bundle, jagged scallop masks, cursor-tracking orbs, duplicate desktop topbar action buttons, and the legacy reference/ directory.',
        ],
      },
    },
    {
      version: '0.0.5-alpha',
      date: '2026-12-01',
      stage: 'alpha',
      nl: {
        title: 'Alpha-testfase · Tweetaligheid, modulaire UI & native motion',
        summary:
          'Introduceerde Nederlandse en Engelse ondersteuning, native WAAPI-animaties zonder vendor-bundels, opgesplitste UI-modules en moderne toegankelijkheid.',
        added: [
          'Tweetalige interface (js/i18n.js) met Nederlands als standaard en Engels als tweede taal, inclusief locale-afhankelijke notatie (nl-NL / en-GB) en directe hervertaling in het geheugen.',
          'Eigen kaart Taal / Language onder Instellingen (opgeslagen in localStorage en JSON-back-ups).',
        ],
        changed: [
          '290 KB externe vendor-bibliotheken vervangen door native Web Animations API-interacties (js/m3-expressive.js) met respect voor prefers-reduced-motion.',
          'Monolithische UI-renderer opgesplitst in gerichte modules onder js/ui/ (core, cockpit, route, wardrobe, garage, profiles-settings, guide).',
          'Gedeelde CacheStore geëxtraheerd, OSRM-geometrie vereenvoudigd (overview=simplified), en fetch-privacy aangescherpt (credentials: omit, referrerPolicy: no-referrer).',
          'Moderne HTML5/a11y-verbeteringen toegevoegd (<dialog>, <search>, popover, inert en volledige toetsenbordnavigatie op comboboxes).',
        ],
        fixed: [
          'Dubbele entree-animaties bij eerste pagina-load en schermwissels opgelost.',
          'Hover-clipping op dagelijkse vooruitblik- en lijstkaarten voorkomen.',
          'Bovenbalk-iconen, profielpil en labels op een uniforme 44px-middenlijn uitgelijnd.',
        ],
      },
      en: {
        title: 'Alpha testing · Bilingual UI, modular views & native motion',
        summary:
          'Introduced Dutch and English localization, zero-dependency WAAPI motion, split UI view modules, and modern web accessibility.',
        added: [
          'Bilingual interface (js/i18n.js) defaulting to Dutch with full English support, locale-aware formatting (nl-NL / en-GB), and instant in-memory re-translation.',
          'Dedicated Language card under Settings persisted in localStorage and JSON backups.',
        ],
        changed: [
          'Replaced 290 KB of vendor libraries with native Web Animations API motion (js/m3-expressive.js) respecting prefers-reduced-motion.',
          'Split the monolithic UI renderer into focused modules under js/ui/ (core, cockpit, route, wardrobe, garage, profiles-settings, guide).',
          'Extracted shared CacheStore, simplified OSRM geometry (overview=simplified), and hardened fetch privacy (credentials: omit, referrerPolicy: no-referrer).',
          'Adopted modern HTML5/a11y primitives (<dialog>, <search>, popover, inert, and full keyboard navigation for comboboxes).',
        ],
        fixed: [
          'Eliminated double entrance animations on initial load and view switches.',
          'Prevented hover clipping on daily forecast and timeline cards.',
          'Aligned top bar icons, profile pill, and labels on a uniform 44px centerline.',
        ],
      },
    },
    {
      version: '0.0.4-alpha',
      date: '2026-11-19',
      stage: 'alpha',
      nl: {
        title: 'Alpha-testfase · Doorzoekbare Uitleg, Grip-logo & zero-hardcoding',
        summary:
          'Vervangt de info-modal door het hoofdtabblad Uitleg, voegt het vectorlogo met dynamisch browsertabblad toe en centraliseert alle constanten.',
        added: [
          'Doorzoekbaar hoofdtabblad Uitleg met categoriefilters, realtime zoekbalk, live score-opbouw, drempeltabellen en databronstatus.',
          'Vectorlogo (assets/grip-logo.svg) en dynamisch browsertabblad met weer-emoji, temperatuur, korte dagstatus en live SVG-favicon.',
          'Zero-hardcoding configuratie in js/config.js inclusief automatische synchronisatie van HTML-slidergrenzen via syncStaticBoundsFromConfig().',
        ],
        changed: [
          'Weercache verruimd naar 30 minuten met hergebruik van volledige vertrekdata voor nabijgelegen checkpoints (full → slim), plus L1+L2 caching voor OSRM (30 dagen), stadzoeker (7 dagen) en CBS (12 uur).',
          'Synchrone herberekening in het geheugen (rescoreCommuteTrip) bij aanpassingen aan kledingkast, tolerantie of vertrektijden.',
          'Alle zichtbare merkvermeldingen en metadata gelijkgetrokken naar Grip en Grip - Ride Or Die.',
        ],
      },
      en: {
        title: 'Alpha testing · Searchable Guide, Grip branding & zero hardcoding',
        summary:
          'Replaced the old info modal with a dedicated searchable Guide tab, added the vector logo with a dynamic weather tab, and centralized all constants.',
        added: [
          'Searchable Guide main tab with category tabs, live search, current score breakdown, threshold tables, and data source status.',
          'Vector logo (assets/grip-logo.svg) and dynamic browser tab showing live weather emoji, temperature, verdict, and live SVG favicon.',
          'Zero-hardcoding configuration in js/config.js with automatic HTML slider bound synchronization via syncStaticBoundsFromConfig().',
        ],
        changed: [
          'Extended weather cache to 30 minutes with full-to-slim origin reuse for route checkpoints, plus L1+L2 caching for OSRM (30 days), geocoding (7 days), and CBS (12 hours).',
          'Synchronous in-memory rescoring (rescoreCommuteTrip) when changing wardrobe items, tolerances, or departure times.',
          'Unified all visible titles, metadata, and docs under Grip and Grip - Ride Or Die.',
        ],
      },
    },
    {
      version: '0.0.3-alpha',
      date: '2026-11-19',
      stage: 'alpha',
      nl: {
        title: 'Alpha-testfase · Kledingkast (Regulier vs. Gore-Tex) & brandstofgrafiek',
        summary:
          'Introduceerde het eigen tabblad Kledingkast met bijbehorende matching-engine, aparte heen/terug-regentolerantie en de vernieuwde SVG-brandstofgrafiek.',
        added: [
          'Dedicated Kledingkast (js/wardrobe-engine.js) met een 3 × 2-matrix per zone (jas, broek, handschoenen, laarzen) voor reguliere vs. waterdichte (Gore-Tex) kleding.',
          'Instelbare seizoensgrenzen (standaard < 9 °C winter, 9–18 °C mid-season, > 18 °C zomer), 4 startpresets, 11 extra lagen en een live 3 × 3-dekkingsmatrix.',
          'Aparte regentolerantie voor ochtend- en avondrit onder Profielen en automatische profielmigratie van schema v2 naar schemaVersion: 3.',
          'Initiële README.md met projectoverzicht.',
        ],
        changed: [
          'Interactieve SVG-brandstofprijstrendgrafiek met schakelbare series, crosshair-tooltip en tabulaire typografie.',
          'Uitgebalanceerde Cockpit-kaarten voor Persoonlijk uitrustingsadvies en Actueel weer en pompkoers (met 14-daagse minisparkline).',
        ],
      },
      en: {
        title: 'Alpha testing · Wardrobe (Regular vs. Gore-Tex) & fuel trend chart',
        summary:
          'Introduced the dedicated Wardrobe tab and matching engine, separate outbound/return rain tolerance, and the interactive SVG fuel trend chart.',
        added: [
          'Dedicated Wardrobe engine (js/wardrobe-engine.js) with a 3 × 2 inventory matrix per zone (jacket, pants, gloves, boots) separating regular vs. waterproof (Gore-Tex) gear.',
          'Adjustable season temperature sliders (defaults < 9 °C winter, 9–18 °C mid-season, > 18 °C summer), 4 starter presets, 11 extra layers, and a live 3 × 3 coverage matrix.',
          'Independent morning and evening rain tolerances under Profiles plus automatic schema v2 to schemaVersion: 3 migration.',
          'Initial README.md project documentation.',
        ],
        changed: [
          'Interactive SVG fuel price trend chart with toggleable series pills, crosshair tooltip, and tabular typography.',
          'Balanced Cockpit cards for Personal Gear Advice and Live Weather & Fuel Rate (with 14-day mini sparkline).',
        ],
      },
    },
    {
      version: '0.0.2-alpha',
      date: '2026-11-18',
      stage: 'alpha',
      nl: {
        title: 'Alpha-testfase · Eerste complete v2-webapplicatie zonder build-stap',
        summary:
          'Bouwde de interactieve serverloze app met 15-minuten routeanalyse, KNMI-weerdata, CBS-brandstofvergelijker, profielen en Stuurmodus.',
        added: [
          'Volledige client-side app architectuur via classic IIFE-modules op window.GRIP (direct te openen via file:// zonder CORS-fouten).',
          '15-minuten routeanalyse (js/route-engine.js) met OSRM-wegroutering, zijwindberekening, laagstaande-zoncontrole en uitwijkvensters (-30 tot +90 min).',
          'Live KNMI Harmonie-AROME 2 km-weermodel via Open-Meteo (js/weather-service.js) voor actueel weer, 27-uurs trend en 7-daagse vooruitblik.',
          'CBS StatLine 80416NED-brandstofvergelijker (js/fuel-service.js) met motor- en autopresets, 4 pompmodi en verbruiksvergelijking.',
          'Lokale profielen met JSON-back-up, anonieme start (Utrecht → Amersfoort), Instellingen (licht/auto/donker, alleen eindscore tonen) en Stuur-/kioskmodus (#simple / #fullscreen).',
        ],
      },
      en: {
        title: 'Alpha testing · First complete zero-build web application',
        summary:
          'Built the serverless interactive web app featuring 15-minute corridor checkpoints, KNMI weather, CBS fuel comparator, local profiles, and Handlebar Mode.',
        added: [
          'Complete client-side app architecture using classic IIFE modules on window.GRIP (opens directly via file:// with no build step or CORS issues).',
          '15-minute route analysis (js/route-engine.js) with OSRM road routing, crosswind calculation, low sun glare detection, and departure windows (-30 to +90 min).',
          'Live KNMI Harmonie-AROME 2 km weather model via Open-Meteo (js/weather-service.js) for current weather, 27-hour strip, and 7-day outlook.',
          'CBS StatLine 80416NED fuel comparator (js/fuel-service.js) with motorcycle and car presets, 4 pump modes, and commute cost comparison.',
          'Local profiles with JSON backup, anonymous defaults (Utrecht → Amersfoort), Settings (light/auto/dark, clean score-only mode), and Handlebar/Kiosk mode (#simple / #fullscreen).',
        ],
      },
    },
    {
      version: '0.0.1-alpha',
      date: '2026-11-18',
      stage: 'alpha',
      nl: {
        title: 'Alpha-testfase · Initiële architectuur & puntensysteem',
        summary:
          'Eerste vastlegging van het motorweer-puntensysteem en de oorspronkelijke Ride Or Die-referentiespecificatie.',
        added: [
          'Oorspronkelijke architectuur, verkeerslichtverdict (Ride On / Opletten / Die Hard Only) en puntensysteemspecificatie vastgelegd als startpunt voor de doorontwikkeling.',
        ],
      },
      en: {
        title: 'Alpha testing · Initial architecture & point system specification',
        summary:
          'Initial definition of the motorcycle weather scoring model and the original Ride Or Die reference specification.',
        added: [
          'Defined the initial architecture, traffic-light verdict tiers (Ride On / Caution / Die Hard Only), and point deduction model as the foundation for further development.',
        ],
      },
    },
  ]);

  global.GRIP = global.GRIP || {};
  global.GRIP.Changelog = {
    SEMVER_POLICY,
    CHANGE_TYPES,
    CHANGE_TYPE_MAP,
    RELEASE_STAGES,
    RELEASES,
  };
})(window);
