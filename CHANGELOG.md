# Changelog — Grip - Ride Or Die

Alle belangrijke wijzigingen in **Grip - Ride Or Die** worden in dit bestand bijgehouden.

Vanaf **`0.1.0-beta`** volgt dit project [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH[-prerelease]`) en de structuur van [Keep a Changelog 1.1.0](https://keepachangelog.com/). Alle eerdere iteraties maakten deel uit van de **alpha-testfase** (`0.0.1-alpha` t/m `0.0.5-alpha`).

> [!NOTE]
> Dezelfde changelog is ook direct in de app te lezen en te doorzoeken onder **Uitleg → Changelog en versies** (gevoed vanuit [js/changelog-data.js](js/changelog-data.js) zodat `file://` zonder CORS blijft werken). Werk bij elke release zowel dit bestand als `js/changelog-data.js` en `APP_META.version` in [js/config.js](js/config.js) bij.
>
> **Gestandaardiseerde labelkleuren (Keep a Changelog 1.1.0 × Grip verkeerslicht):**
> - **Groen:** `Toegevoegd` (`added`, `+`) — nieuwe functies en uitbreidingen.
> - **Oranje:** `Gewijzigd` (`changed`, `~`) en `Verouderd` (`deprecated`, `!`) — wijzigingen en uitfaseringen.
> - **Rood:** `Opgelost` (`fixed`, `✓`), `Verwijderd` (`removed`, `−`) en `Beveiliging` (`security`, `⚑`) — bugfixes, verwijderingen en beveiligingsaanpassingen.

---

## [0.2.0-beta] — 2026-12-04

*Minor release in de bètafase.*

### Toegevoegd
- **Changelog-tijdlijn met verticale rail ([js/ui/guide.js](js/ui/guide.js), [css/styles.css](css/styles.css)):** de pagina *Uitleg → Changelog en versies* toont releases nu als verticale tijdlijn met datum/versie-rail, continue verbindingslijn, statusnodes (*Actueel*, *Beta*, *Alpha*) en compacte overzichtsbadges per release (responsief op desktop en mobiel).
- **Gestandaardiseerde groen/oranje/rood categorie-metadata ([js/changelog-data.js](js/changelog-data.js), [js/i18n.js](js/i18n.js)):** `CHANGE_TYPES`, `CHANGE_TYPE_MAP` en `RELEASE_STAGES` toegevoegd als centrale bron voor Keep a Changelog 1.1.0 op het Grip-verkeerslichtpalet (groen voor *Toegevoegd*, oranje voor *Gewijzigd* / *Verouderd*, rood voor *Opgelost* / *Verwijderd* / *Beveiliging*).
- **Interactieve typefilter- en legendabalk ([js/ui/guide.js](js/ui/guide.js), [js/app.js](js/app.js)):** klikbare gekleurde filterpills met aantallen om de release-tijdlijn direct per wijzigingstype te filteren.

### Gewijzigd
- **Projectdocumentatie & standaarden ([GEMINI.md](GEMINI.md), [CHANGELOG.md](CHANGELOG.md), [README.md](README.md)):** gestandaardiseerde groen/oranje/rood changelog-categorieën vastgelegd voor alle toekomstige releases en versie bijgewerkt naar `0.2.0-beta`.

---

## [0.1.1-beta] — 2026-12-04

*Patchrelease in de bètafase.*

### Toegevoegd
- **Gemini / Agent-instructies ([GEMINI.md](GEMINI.md)):** projectregels toegevoegd die verplichten om bij elke wijziging Semantic Versioning 2.0.0 toe te passen, zowel [CHANGELOG.md](CHANGELOG.md) als [js/changelog-data.js](js/changelog-data.js) synchroon bij te werken en iedere afgeronde change direct in Git te committen.

### Gewijzigd
- **Versiegeschiedenis opgeschoond:** verouderde legacy-versiebadges en interne hernummeringsverwijzingen verwijderd uit [CHANGELOG.md](CHANGELOG.md), [README.md](README.md), [js/changelog-data.js](js/changelog-data.js), [js/i18n.js](js/i18n.js) en [js/ui/guide.js](js/ui/guide.js).

### Opgelost
- **Horizontale overflow voorkomen ([css/styles.css](css/styles.css)):** `overflow-x: clip` toegevoegd op `html` en `body` (met behoud van `position: sticky` op navigatierail en bovenbalk), `width: 100%; max-width: 100%; min-width: 0` aangescherpt op de hoofdkolommen, bovenbalk, kaarten en `.hourly-scroll`, en mobiele `1fr`-grids omgezet naar `minmax(0, 1fr)`.

---

## [0.1.0-beta] — 2026-12-04

*Eerste bètarelease onder SemVer 2.0.0.*

### Toegevoegd
- **SemVer 2.0.0-versiebeheer:** app-versie bijgewerkt naar `0.1.0-beta` in [js/config.js](js/config.js) (incl. `releaseStage: 'beta'` en `semverSpec: 'SemVer 2.0.0'`) en `appVersion` opgenomen in JSON-back-ups via [js/state.js](js/state.js).
- **In-app leesbare en doorzoekbare changelog:** nieuwe module [js/changelog-data.js](js/changelog-data.js) en nieuw filtertabblad *Changelog en versies* onder *Uitleg* ([js/ui/guide.js](js/ui/guide.js)), plus een directe snelknop met actuele versie onder *Instellingen* ([js/ui/profiles-settings.js](js/ui/profiles-settings.js)).
- **Twee schakelbare designtalen op het Ride Or Die-palet:** kies onder *Instellingen* tussen **Standaard** (gelaagd frosted glass, `1px` specular lichtranden en subtiele functionele glows op het dagverdict, `HEEN` amber, `TERUG` kobaltblauw, `NU`, zwakste checkpoint en actieve switches) en zuiver **Material Design 3** (matte tonale vlakken met hoog contrast, strakke outlined/elevated kaarten en M3 shape-morphing zonder glows), beide in *Licht*, *Automatisch* en *Donker*.
- **Hybride Cockpit met prominente Ochtendrit- en Avondrit-kaarten:** direct onder het dagverdict staan twee volwaardige ritkaarten naast elkaar met eigen KPI-balk (*Temp*, *Regen*, *Stoten*), droog/nat-statusbadge, ritconclusie en klikbare uitwijktip.
- **Snelle `⇄ Wissel`-knop in de bovenbalk:** draai vertrek en bestemming vanuit elk scherm direct om zonder naar *Route 15m* te schakelen.

### Gewijzigd
- **Documentatie en ingebouwde uitleg volledig herschreven:** [README.md](README.md) en de *Uitleg*-pagina ([js/ui/guide.js](js/ui/guide.js) + [js/i18n.js](js/i18n.js)) bijgewerkt op basis van een volledige analyse van alle modules, inclusief hitte-/fris-/herfstdrempels, neerslagtiers, zonnestand, zijwind, kledingkast-straffen/bonussen, extra lagen, cache-TTL's en databronnen.
- **Uniforme `CacheStore` en snellere koude start:** [js/weather-service.js](js/weather-service.js), [js/route-engine.js](js/route-engine.js) en [js/fuel-service.js](js/fuel-service.js) gebruiken nu één gedeelde [js/cache-store.js](js/cache-store.js) met `Europe/Amsterdam`-daggrenzen, vooraf geparste `Float64Array` epoch-timestamps voor kwartier-matching en niet-blokkerend laden van CBS StatLine-pompprijzen.
- **Standaard-thema en Material Design 3-contrast aangescherpt:** gelaagde oppervlakken van het *Standaard*-thema verfijnd en contrast- en kleurtokens voor *Material Design 3* in [css/m3-tokens.css](css/m3-tokens.css) en [css/styles.css](css/styles.css) verbeterd.

### Opgelost
- **Randclipping bij knoppenbalken voorkomen:** teruglopende gesegmenteerde knoppenbalken behouden nu hun volledige rand in [css/styles.css](css/styles.css).
- **Verouderde verwijzingen opgeruimd:** dode links naar de verwijderde `reference/`-map verwijderd uit [README.md](README.md), [CHANGELOG.md](CHANGELOG.md) en [js/score-engine.js](js/score-engine.js).

### Verwijderd
- Catppuccin-kleurthema's, de zware 4-assige `Roboto Flex`-fontbundel, gekartelde bloem-/scallop-maskers, muisvolgende orbs, dubbele desktop-actieknoppen in de bovenbalk en de legacy `reference/`-map.

---

## [0.0.5-alpha] — 2026-12-01

*Alpha-testfase.*

### Toegevoegd
- **Tweetalige interface (NL standaard / EN):** nieuwe module [js/i18n.js](js/i18n.js) op `window.GRIP.I18n` met volledige woordenboeken voor Nederlands (`nl-NL`) en Engels (`en-GB`), directe hervertaling in het geheugen met nul extra API-calls en opslag in `localStorage` en JSON-back-ups.
- **Taalkeuzekaart onder Instellingen:** eigen kaart *Taal / Language* bovenin *Instellingen*.

### Gewijzigd
- **Zero-dependency native motion:** 290 KB aan externe vendor-bibliotheken en ongebruikte SVG-definities vervangen door native Web Animations API-interacties in [js/m3-expressive.js](js/m3-expressive.js) en CSS-tokens, met respect voor `prefers-reduced-motion`.
- **Modulaire UI-structuur en gedeelde cache:** monolithische UI-renderer opgesplitst in [js/ui/core.js](js/ui/core.js), [js/ui/cockpit.js](js/ui/cockpit.js), [js/ui/route.js](js/ui/route.js), [js/ui/wardrobe.js](js/ui/wardrobe.js), [js/ui/garage.js](js/ui/garage.js), [js/ui/profiles-settings.js](js/ui/profiles-settings.js) en [js/ui/guide.js](js/ui/guide.js); gedeelde cache-logica geëxtraheerd naar [js/cache-store.js](js/cache-store.js).
- **Netwerk, privacy en toegankelijkheid:** OSRM-geometrie vereenvoudigd (`overview=simplified`), fetch-privacy aangescherpt (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`) en moderne HTML5/ARIA-patronen toegepast (`<dialog>`, `<search>`, `popover`, `inert`, toetsenbordnavigatie op locatie-comboboxes).

### Opgelost
- Dubbele entree-animaties bij eerste paginaload en tabwissels geëlimineerd.
- Hover-clipping op dagelijkse vooruitblik- en lijstkaarten voorkomen.
- Bovenbalk-iconen, profielpil en labels uitgelijnd op een uniforme 44px-middenlijn.

---

## [0.0.4-alpha] — 2026-11-19

*Alpha-testfase.*

### Toegevoegd
- **Doorzoekbare Uitleg & Documentatie-pagina:** de voormalige info-modal is vervangen door het volwaardige tabblad *Uitleg* ([js/ui/guide.js](js/ui/guide.js)) met realtime zoekfunctie, categoriefilters, actuele score-opbouw, dynamische drempelwaarden en live databronstatus.
- **Grip vectorlogo & dynamisch browsertabblad:** nieuw app-logo in [assets/grip-logo.svg](assets/grip-logo.svg) voor navigatierail, mobiele topbalk en [manifest.json](manifest.json), gecombineerd met een dynamisch bijgewerkt browsertabblad inclusief live weer-emoji, temperatuur, korte dagstatus en weerspecifieke vector-favicon.
- **Zero-hardcoding configuratie:** alle weerdrempels, kleding-offsets, wegdekgrip-niveaus, brandstofmeta, werkdagen, UI-dimensies en validatiegrenzen staan centraal in [js/config.js](js/config.js) en synchroniseren automatisch naar HTML-controls via `syncStaticBoundsFromConfig()`.

### Gewijzigd
- **Sneller laden zonder herhaalde API-pulls:** weercache verruimd naar 30 minuten met hergebruik van volledige vertrekdata voor nabijgelegen route-checkpoints (`full → slim`), plus L1+L2 caching voor OSRM-weggeometrie (30 dagen), stadzoeker (7 dagen) en CBS-brandstofprijzen (12 uur + in-flight deduplicatie).
- **Synchrone herberekening (`rescoreCommuteTrip`):** wijzigingen in kledingkast, temperatuursliders, regentolerantie of vertrektijden berekenen ritten en uitwijkvensters direct in het geheugen opnieuw zonder extra netwerkverzoeken.
- **Consistente merknaam:** alle zichtbare titels, knoppen, metadata en documentatie gelijkgetrokken naar **Grip** en **Grip - Ride Or Die**.

---

## [0.0.3-alpha] — 2026-11-19

*Alpha-testfase.*

### Toegevoegd
- **Dedicated Kledingkast ([js/wardrobe-engine.js](js/wardrobe-engine.js)):** eigen hoofdtabblad met een `3 × 2`-inventarismatrix per zone (*Motorjassen*, *Motorbroeken*, *Handschoenen*, *Laarzen & Schoenen*) om onderscheid te maken tussen reguliere en waterdichte (Gore-Tex) kleding voor zomer, mid-season en winter.
- **Flexibele seizoensgrenzen & dekkingsmatrix:** instelbare temperatuurgrens per profiel (standaard `< 9 °C` winter, `9–18 °C` mid-season, `> 18 °C` zomer), losse regen- en warmtelagen in elf opties, vier startpresets, eigen temperatuurbereik per kledingstuk en een live `3 × 3`-dekkingsmatrix.
- **Automatische migratie v2 → v3:** bestaande profielen uit schema v2 worden in [js/state.js](js/state.js) automatisch omgezet naar `schemaVersion: 3`.
- **Aparte regentolerantie per ritrichting:** onafhankelijke keuze voor de ochtend- en avondrit onder *Profielen*.
- **Initiële projectdocumentatie:** eerste [README.md](README.md) toegevoegd.

### Gewijzigd
- **Brandstofprijstrendgrafiek & tabulaire typografie:** vernieuwde interactieve SVG-grafiek met schakelbare brandstofseries, crosshair-tooltip en uniforme `Plus Jakarta Sans` tabular-nums typografie.
- **Consistente Cockpit & mobiele weergave:** uitgebalanceerde kaarten voor *Persoonlijk uitrustingsadvies* en *Actueel weer en pompkoers* (inclusief 14-daagse minisparkline), zonder horizontale overflow op smalle schermen.

---

## [0.0.2-alpha] — 2026-11-18

*Alpha-testfase.*

### Toegevoegd
- **Serverloze v2-webapplicatie:** interactieve webapplicatie zonder build-stap of backend, direct te openen via `file://` dankzij classic IIFE-modules op `window.GRIP` ([index.html](index.html), [js/app.js](js/app.js)).
- **15-minuten corridoranalyse ([js/route-engine.js](js/route-engine.js)):** OSRM-wegroutering met kwartiercheckpoints langs het traject, zijwindberekening, laagstaande-zoncontrole en directe uitwijkvensters (`-30` tot `+90` min).
- **Live KNMI Harmonie-AROME 2 km-weermodel ([js/weather-service.js](js/weather-service.js)):** actueel weer, uurlijkse trend (27 uur), 7-daagse vooruitblik, 30 Nederlandse steden, Open-Meteo geocoding en GPS-locatiedetectie via Nominatim.
- **CBS StatLine-brandstofcalculator ([js/fuel-service.js](js/fuel-service.js)):** koppeling met `80416NED` voor Euro 95, Super Plus 98 en Diesel inclusief negen motor- en negen autopresets.
- **Anonieme start, thema's & Stuurmodus:** licht/automatisch/donker thema, instelling voor schone eindscores zonder tussenscores en schermvullende kioskmodus (`#simple`, `#widget`, `#fullscreen`).

---

## [0.0.1-alpha] — 2026-11-18

*Alpha-testfase.*

### Toegevoegd
- **Initiële alpha-architectuur en puntensysteem:** eerste opzet van het motorweer-verkeerslicht (*Ride On* / *Opletten* / *Die Hard Only*) en de rekenregels vastgelegd als uitgangspunt voor de doorontwikkeling.
