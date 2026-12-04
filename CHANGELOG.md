# Changelog — Grip - Ride Or Die

Alle wijzigingen in **Grip - Ride Or Die** staan hieronder per versie beschreven.

---

## [2.4.0] — 2026-12-03

### Nieuw
- **Twee zuivere designtalen op het Ride Or Die-kleurenpalet:** schakel onder *Instellingen* tussen **Standaard** (gelaagd frosted glass, `1px` specular lichtranden en functionele subtiele glows op het dagverdict, `HEEN` amber, `TERUG` kobaltblauw, `NU`, zwakste checkpoint en actieve switches) en zuiver **Material Design 3** (matte tonale vlakken met hoog contrast volgens `m3.material.io`, strakke outlined/elevated kaarten en M3 shape-morphing zonder glows), beide in *Licht*, *Automatisch* en *Donker*.
- **Hybride Cockpit met prominente Ochtendrit- en Avondrit-kaarten:** direct onder het dagverdict staan nu twee volwaardige ritkaarten naast elkaar met eigen KPI-balk (*Temp*, *Regen*, *Stoten*), droog/nat-statusbadge, ritconclusie en klikbare uitwijktip.
- **Snelle `⇄ Wissel`-knop in de bovenbalk:** draai vertrek en bestemming direct vanuit elk scherm om zonder naar *Route 15m* te wisselen.

### Verbeterd
- **Uniforme `CacheStore` en snellere koude start:** alle API-diensten ([weather-service.js](js/weather-service.js), [route-engine.js](js/route-engine.js) en [fuel-service.js](js/fuel-service.js)) gebruiken nu dezelfde `CacheStore` met `Europe/Amsterdam` daggrenzen, vooraf geparste `Float64Array` epoch-timestamps voor kwartier-matching en niet-blokkerend laden van CBS StatLine brandstofprijzen.
- **Lagere footprint en rustigere vormtaal:** Catppuccin-paletten, de 4-assige `Roboto Flex`-fontbundel, gekartelde bloem-/scallop-maskers, muisvolgende orbs en dubbele desktop-icoonknoppen in de bovenbalk zijn verwijderd.

---

## [2.3.0] — 2026-11-19

### Nieuw
- **Tweetalige ondersteuning (Nederlands standaard en Engels):** nieuwe module [i18n.js](js/i18n.js) op `window.GRIP.I18n` met volledige woordenboeken voor `nl` en `en`, inclusief 100% `file://`-compatibiliteit zonder build-stap of losse vertaalmappen.
- **Taalkeuze onder Instellingen:** schakel op een eigen kaart *Taal / Language* bovenin *Instellingen* tussen *Nederlands* en *English*. De taalkeuze blijft bewaard in `localStorage` en JSON-back-ups.
- **Locale-afhankelijke opmaak:** getallen, eurobedragen en datums in Cockpit, grafieken, Route 15m en Uitleg volgen automatisch `nl-NL` (komma) of `en-GB` (punt).

### Verbeterd
- **Directe hervertaling zonder netwerkverkeer:** wisselen tussen Nederlands en Engels vertaalt alle schermen, checkpoints, kledingkastadviezen, brandstofvergelijkingen, Uitleg-documentatie en het dynamische browsertabblad direct opnieuw in het geheugen met nul extra API-calls.
- **Nederlandse copy volgens TA-writing:** UI-teksten, documentatie en changelog gebruiken actieve zinnen, beknopte formuleringen en minimale hoofdletters in Nederlandse koppen.

---

## [2.2.0] — 2026-11-19

### Nieuw
- **Doorzoekbare Uitleg & Documentatie-pagina:** de voormalige info-modal is vervangen door het volwaardige tabblad *Uitleg* in Material Design 3 Expressive met realtime zoekfunctie, categorie-filters, actuele score-opbouw, dynamische drempelwaarden en live databronstatus.
- **Grip vectorlogo & dynamisch browsertabblad:** nieuw app-logo in [grip-logo.svg](assets/grip-logo.svg) voor navigatierail, mobiele topbalk en PWA-manifest, gecombineerd met een dynamisch bijgewerkt browsertabblad (`☀️ Grip - Ride Or Die 🏍️`) inclusief live temperatuur, korte dagstatus en weerspecifieke vector-favicon.
- **Zero-hardcoding configuratie:** alle weerdrempels, kleding-offsets, wegdekgrip-niveaus, brandstofmeta, werkdagen, UI-dimensies en validatiegrenzen staan centraal in [js/config.js](js/config.js) en worden automatisch naar HTML-controls gesynchroniseerd via `syncStaticBoundsFromConfig()`.

### Verbeterd
- **Sneller laden zonder herhaalde API-pulls:** weercache verruimd naar 30 minuten met behoud van originele vervaltijden bij paginarefresh, automatische hergebruik van volledige KNMI-data door nabijgelegen route-checkpoints en L1+L2 caching toegevoegd voor OSRM-weggeometrie (30 dagen), stadzoeker (7 dagen) en CBS-brandstofprijzen (12 uur + in-flight deduplicatie).
- **Synchrone herberekening (`rescoreCommuteTrip`):** wijzigingen in kledingkast, temperatuursliders, regentolerantie of vertrektijden berekenen ritten en uitwijkvensters direct in het geheugen opnieuw zonder extra netwerkverzoeken.
- **Consistente merknaam:** alle zichtbare titels, knoppen, metadata en documentatie gelijkgetrokken naar **Grip** en **Grip - Ride Or Die**.

---

## [2.1.0] — 2026-11-19

### Nieuw
- **Dedicated Kledingkast 3.0 ([js/wardrobe-engine.js](js/wardrobe-engine.js)):** eigen hoofdtabblad met een `3 × 2`-inventarismatrix per zone (*Motorjassen*, *Motorbroeken*, *Handschoenen*, *Laarzen & Schoenen*) om onderscheid te maken tussen reguliere en waterdichte (Gore-Tex) kleding voor zomer, mid-season en winter.
- **Flexibele seizoensgrenzen & dekkingsmatrix:** instelbare temperatuurgrens per profiel (standaard `< 9 °C` winter, `9–18 °C` mid-season, `> 18 °C` zomer), losse regen- en warmtelagen in elf opties, plus een live `3 × 3` dekkingsmatrix.
- **Automatische migratie v2 → v3:** bestaande profielen uit schema v2 worden in [js/state.js](js/state.js) automatisch omgezet naar `schemaVersion: 3`.
- **Aparte regentolerantie per ritrichting:** onafhankelijke keuze voor de ochtend- en avondrit onder *Profielen*.
- **Projectdocumentatie:** initiële [README.md](README.md) toegevoegd en [reference/reference_point_system.md](reference/reference_point_system.md) bijgewerkt.

### Verbeterd
- **Material Design 3 Expressive redesign:** vernieuwde brandstofprijstrend-SVG-grafiek met interactieve tooltip, toggle-pills voor brandstofsoorten en uniforme `Plus Jakarta Sans` tabular-nums typografie.
- **Consistente Cockpit & mobiele weergave:** uitgebalanceerde kaarten voor *Persoonlijk Uitrustingsadvies* en *Actueel Weer, Rit & Pompkoers* (met klikbare uitwijktip en 14-daagse minisparkline), zonder horizontale overflow op smalle schermen.

---

## [2.0.0] — 2026-11-18

### Nieuw
- **Volledige v2-opzet in Material Design 3:** interactieve webapplicatie zonder build-stap of backend, direct te openen via `file://` dankzij classic IIFE-modules op `window.GRIP`.
- **15-minuten corridoranalyse ([js/route-engine.js](js/route-engine.js)):** OSRM-wegroutering met kwartiercheckpoints langs het traject, zijwindberekening, laagstaande-zoncontrole en directe uitwijkvensters (`-30` tot `+90` min).
- **Live KNMI Harmonie-AROME 2 km-weermodel ([js/weather-service.js](js/weather-service.js)):** actueel weer, uurlijkse trend (27 uur) en 7-daagse vooruitblik.
- **CBS StatLine-brandstofcalculator ([js/fuel-service.js](js/fuel-service.js)):** koppeling met `80416NED` voor Euro 95, Super Plus 98 en Diesel inclusief motor- versus auto-presets.
- **Anonieme start, thema's & Stuurmodus:** licht/automatisch/donker thema, instellingen voor schone eindscores zonder tussenscores en schermvullende kioskmodus (`#simple` / `#fullscreen`).

---

## [1.0.0] — 2026-11-18

### Toegevoegd
- **Referentiespecificatie:** oorspronkelijke v1-architectuur en puntensysteem vastgelegd in [reference/reference_old-app.md](reference/reference_old-app.md) en [reference/reference_point_system.md](reference/reference_point_system.md).
