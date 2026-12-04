/* ==========================================================================
   Grip - Ride Or Die — SemVer 2.0.0 Changelog Data (NL & EN)
   Gesynchroniseerd met CHANGELOG.md voor directe in-app weergave (file:// safe)
   ========================================================================== */

(function (global) {
  'use strict';

  const SEMVER_POLICY = Object.freeze({
    nl: 'Vanaf 0.1.0-beta gebruikt Grip overzichtelijke versienummers (Semantic Versioning 2.0.0) en vaste kleurlabels: groen voor nieuwe functies, oranje voor wijzigingen en rood voor opgeloste problemen.',
    en: 'Starting from 0.1.0-beta, Grip uses clear Semantic Versioning 2.0.0 release numbers and standardized color labels: green for new features, orange for changes, and red for fixes.',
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
      version: '0.2.1-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Leesbaardere changelog & schrijfrichtlijnen',
        summary:
          'Alle release-omschrijvingen herschreven naar korte, begrijpelijke taal zonder technisch jargon.',
        changed: [
          'Alle changelog-versies herschreven naar heldere, compacte punten voor eindgebruikers.',
          'Vaste richtlijnen toegevoegd om toekomstige updates overzichtelijk en begrijpelijk te beschrijven.',
        ],
      },
      en: {
        title: 'More readable changelog & writing guidelines',
        summary:
          'Rewrote all release notes into short, plain language free of technical jargon.',
        changed: [
          'Rewrote all changelog entries into clear, compact summaries for end users.',
          'Added writing guidelines to keep future release notes concise and easy to read.',
        ],
      },
    },
    {
      version: '0.2.0-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Changelog-tijdlijn & gekleurde labels',
        summary:
          'De changelog-pagina heeft nu een overzichtelijke tijdlijn met gekleurde labels en filters.',
        added: [
          'Verticale tijdlijn op de changelog-pagina met datum, versie, statusbadge en compacte tellingen per release.',
          'Gestandaardiseerde groen-, oranje- en roodlabels voor nieuwe functies, wijzigingen en opgeloste problemen.',
          'Klikbare filterknoppen boven de tijdlijn om direct op type wijziging te filteren.',
        ],
      },
      en: {
        title: 'Changelog timeline & color-coded labels',
        summary:
          'The changelog page now features a clean vertical timeline with color-coded labels and filters.',
        added: [
          'Vertical timeline on the changelog page showing dates, versions, status badges, and per-release counts.',
          'Standardized green, orange, and red labels for new features, changes, and fixes.',
          'Clickable filter pills above the timeline to filter directly by change type.',
        ],
      },
    },
    {
      version: '0.1.1-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Lay-outfix & opschoning',
        summary:
          'Oplossing voor ongewenst zijwaarts scrollen en algemene opschoning van de app.',
        changed: [
          'Algemene opschoning van verouderde tekst- en versieverwijzingen.',
          'Interne richtlijnen toegevoegd voor consistente versie- en updateverwerking.',
        ],
        fixed: [
          'Ongewenst horizontaal scrollen opgelost op mobiel en desktop.',
        ],
      },
      en: {
        title: 'Layout fix & general cleanup',
        summary:
          'Fixed unwanted sideways scrolling and cleaned up outdated references.',
        changed: [
          'Cleaned up outdated text and version references across the app.',
          'Added internal guidelines for consistent version and release updates.',
        ],
        fixed: [
          'Fixed unwanted horizontal scrolling on mobile and desktop screens.',
        ],
      },
    },
    {
      version: '0.1.0-beta',
      date: '2026-12-04',
      stage: 'beta',
      nl: {
        title: 'Eerste bètarelease · Vernieuwde Cockpit & twee thema’s',
        summary:
          'Grote stap naar de bètafase met twee visuele stijlen, een overzichtelijkere Cockpit en een ingebouwde changelog.',
        added: [
          'Keuze uit twee visuele stijlen onder Instellingen: Standaard (glas-effect) en Material Design 3 (strak en contrastrijk), beide in Licht, Automatisch en Donker.',
          'Vernieuwde Cockpit met duidelijke kaarten voor de ochtend- en avondrit naast elkaar, inclusief temperatuur, regen, windstoten en klikbare vertrektips.',
          'Snelle wisselknop in de bovenbalk om vertrek en bestemming vanaf elk scherm om te draaien.',
          'Ingebouwde changelog onder Uitleg en een directe snelknop onder Instellingen.',
        ],
        changed: [
          'Uitlegpagina volledig vernieuwd met actuele beschrijvingen van het puntensysteem, kledingadvies en databronnen.',
          'Snelheidsverbeteringen bij het opstarten en het ophalen van weer-, route- en brandstofgegevens.',
          'Vormgeving en contrast van beide thema’s verder verfijnd.',
        ],
        fixed: [
          'Randen van knoppenbalken worden op smallere schermen niet langer afgesneden.',
          'Verouderde verwijzingen opgeruimd.',
        ],
        removed: [
          'Overbodige thema’s, zware lettertypebundels en dubbele knoppen verwijderd voor een lichtere en rustigere app.',
        ],
      },
      en: {
        title: 'First beta release · Redesigned Cockpit & dual themes',
        summary:
          'First beta milestone featuring two visual styles, side-by-side commute cards, and an in-app changelog.',
        added: [
          'Choice of two visual styles in Settings: Default (frosted glass) and Material Design 3 (clean, high-contrast surfaces), both in Light, Automatic, and Dark.',
          'Redesigned Cockpit with side-by-side Morning and Evening Ride cards showing temperature, rain, gusts, and clickable departure tips.',
          'Quick swap button in the top bar to reverse origin and destination from any screen.',
          'In-app changelog under Guide with a direct shortcut in Settings.',
        ],
        changed: [
          'Rewrote the Guide page with up-to-date explanations of scoring rules, gear advice, and data sources.',
          'Performance improvements for startup and loading weather, route, and fuel data.',
          'Refined styling and contrast across both themes.',
        ],
        fixed: [
          'Fixed clipped borders on wrapped button bars on narrower screens.',
          'Cleaned up outdated references.',
        ],
        removed: [
          'Removed unused themes, heavy font bundles, and duplicate buttons for a lighter, cleaner app.',
        ],
      },
    },
    {
      version: '0.0.5-alpha',
      date: '2026-12-01',
      stage: 'alpha',
      nl: {
        title: 'Tweetaligheid, vloeiendere animaties & verbeteringen',
        summary:
          'Engelse taalondersteuning toegevoegd en de app sneller, lichter en toegankelijker gemaakt.',
        added: [
          'Volledige Engelse vertaling naast Nederlands, direct te wisselen onder Instellingen.',
        ],
        changed: [
          'Externe bibliotheken verwijderd en vervangen door lichtere, vloeiendere animaties.',
          'Algemene verbeteringen onder de motorkap voor snellere weergave, betere privacy en toetsenbordbediening.',
        ],
        fixed: [
          'Dubbele startanimaties bij het openen en wisselen van schermen opgelost.',
          'Kleine weergavefouten bij kaarten en uitlijning in de bovenbalk opgelost.',
        ],
      },
      en: {
        title: 'Bilingual support, smoother motion & polish',
        summary:
          'Added English language support and made the app faster, lighter, and more accessible.',
        added: [
          'Full English translation alongside Dutch, switchable anytime in Settings.',
        ],
        changed: [
          'Replaced heavy external libraries with lighter, smoother native animations.',
          'Under-the-hood improvements for faster rendering, stronger privacy, and keyboard navigation.',
        ],
        fixed: [
          'Fixed double entrance animations on load and screen switches.',
          'Fixed minor card clipping and top bar alignment issues.',
        ],
      },
    },
    {
      version: '0.0.4-alpha',
      date: '2026-11-19',
      stage: 'alpha',
      nl: {
        title: 'Doorzoekbare Uitleg, nieuw logo & snellere app',
        summary:
          'Eigen Uitleg-tabblad met zoekfunctie, herkenbaar Grip-logo en snellere berekeningen.',
        added: [
          'Volwaardig tabblad Uitleg met zoekbalk, categoriefilters, actuele score-opbouw en status van databronnen.',
          'Nieuw Grip-logo en live weerstatus (temperatuur en advies) direct in het browsertabblad.',
        ],
        changed: [
          'Weer-, route- en brandstofgegevens worden slimmer bewaard zodat de app sneller laadt.',
          'Aanpassingen aan kleding, voorkeuren of vertrektijden werken de ritscore nu direct bij zonder opnieuw te laden.',
          'Naamgeving overal gelijkgetrokken naar Grip - Ride Or Die.',
        ],
      },
      en: {
        title: 'Searchable Guide, new logo & faster updates',
        summary:
          'Dedicated searchable Guide tab, new Grip branding, and instant score recalculation.',
        added: [
          'Dedicated Guide tab with live search, category filters, current score breakdown, and data source status.',
          'New Grip logo and live weather status (temperature and verdict) directly in the browser tab.',
        ],
        changed: [
          'Smarter caching for weather, route, and fuel data so the app loads noticeably faster.',
          'Changes to gear, preferences, or departure times now recalculate scores instantly without reloading data.',
          'Unified app naming under Grip - Ride Or Die.',
        ],
      },
    },
    {
      version: '0.0.3-alpha',
      date: '2026-11-19',
      stage: 'alpha',
      nl: {
        title: 'Kledingkast & vernieuwde brandstofgrafiek',
        summary:
          'Eigen kledingkast voor persoonlijke uitrusting, aparte regentolerantie per rit en een interactieve brandstofgrafiek.',
        added: [
          'Tabblad Kledingkast om eigen motorjassen, broeken, handschoenen en laarzen (regulier of waterdicht) per seizoen bij te houden.',
          'Instelbare seizoensgrenzen, extra lagen, startpresets en een overzicht van je kledingdekking.',
          'Aparte regentolerantie voor de ochtend- en avondrit onder Profielen.',
        ],
        changed: [
          'Interactieve brandstofgrafiek met betere leesbaarheid en duidelijke prijstrends.',
          'Overzichtelijkere kaarten op de Cockpit voor kledingadvies, actueel weer en brandstofprijs.',
        ],
      },
      en: {
        title: 'Wardrobe & redesigned fuel trend chart',
        summary:
          'Personal gear wardrobe, separate rain tolerance per commute leg, and an interactive fuel chart.',
        added: [
          'Wardrobe tab to track your jackets, pants, gloves, and boots (regular or waterproof) across seasons.',
          'Adjustable season thresholds, extra layers, starter presets, and a live gear coverage overview.',
          'Separate rain tolerance settings for morning and evening rides under Profiles.',
        ],
        changed: [
          'Interactive fuel price trend chart with improved readability.',
          'Cleaner Cockpit cards for personal gear advice, current weather, and fuel rates.',
        ],
      },
    },
    {
      version: '0.0.2-alpha',
      date: '2026-11-18',
      stage: 'alpha',
      nl: {
        title: 'Eerste complete versie van de web-app',
        summary:
          'Volledige app met routeweer per kwartier, brandstofvergelijker, profielen en Stuurmodus.',
        added: [
          'Complete web-app die direct in de browser werkt zonder installatie of account.',
          'Routeanalyse per kwartier langs je woon-werktraject inclusief zijwind, laagstaande zon en uitwijktijden.',
          'Actueel weer, uurlijkse trend en 7-daagse vooruitblik op basis van KNMI-weerdata, inclusief stadzoeker en GPS.',
          'Brandstofvergelijker op basis van Nederlandse pompprijzen voor motor versus auto.',
          'Lokale profielen met back-upfunctie, licht/donker thema en schermvullende Stuurmodus.',
        ],
      },
      en: {
        title: 'First complete web app version',
        summary:
          'Full app with 15-minute route weather, fuel comparator, local profiles, and Handlebar Mode.',
        added: [
          'Complete web app that runs directly in the browser without installation or an account.',
          '15-minute route weather analysis including crosswinds, low sun glare, and alternative departure times.',
          'Live weather, hourly trend, and 7-day forecast using KNMI data, with city search and GPS.',
          'Fuel cost comparator based on Dutch pump prices comparing motorcycle vs. car.',
          'Local profiles with backup support, light/dark themes, and fullscreen Handlebar Mode.',
        ],
      },
    },
    {
      version: '0.0.1-alpha',
      date: '2026-11-18',
      stage: 'alpha',
      nl: {
        title: 'Eerste opzet & puntensysteem',
        summary:
          'Basis van het motorweer-verkeerslicht en het puntensysteem vastgelegd.',
        added: [
          'Eerste opzet van het motorweer-advies (Ride On, Opletten, Die Hard Only) en de bijbehorende rekenregels.',
        ],
      },
      en: {
        title: 'Initial concept & scoring model',
        summary:
          'Laid down the foundation for the motorcycle weather traffic-light verdict and scoring model.',
        added: [
          'Initial design of the motorcycle weather verdict (Ride On, Caution, Die Hard Only) and scoring rules.',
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
