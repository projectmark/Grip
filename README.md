# Grip - Ride Or Die

**Grip - Ride Or Die** (`v0.2.1-beta`) is een serverloze webapplicatie voor Nederlandse motorrijders die woon-werkverkeer, 15-minuten KNMI-weerdata, persoonlijke kledingkast-matching en brandstofkostenvergelijking samenbrengt in één snelle browser-app. Je opent de app rechtstreeks vanaf schijf (`file://`) of via GitHub Pages, zonder build-stap, bundlers of backend. Standaard start Grip in het Nederlands (`nl-NL`) en onder *Instellingen* schakel je direct om naar Engels (`en-GB`).

---

## Functies per scherm

### 1. Cockpit
- **Dagverdict met geanimeerde score-ring:** toont de dagscore (`0–100`), het woon-werktraject met enkele reisafstand en het advies `RIDE ON!` (`80–100`), `OPLETTEN` (`50–79`, nat wegdek `≥ 0,15 mm` of koud/nat asfalt) of `DIE HARD ONLY · KOEKBLIK DAG` (`< 50`, nat bij *Alleen droog* of een Instant No-Go trigger).
- **Prominente Ochtendrit- en Avondrit-kaarten:** toont direct onder het verdict beide ritten naast elkaar met eigen KPI-balk (*Temp*, *Regen*, *Stoten*), droog/nat- of scorebadge, ritconclusie en klikbare uitwijktip die je vertrektijd met één klik aanpast zonder extra API-aanvragen.
- **Vier live veiligheidsmeters:**
  - *Zijwind en stoten:* maximale windstoten (`km/u`), Beaufort-schaal en hoogste berekende zijwind langs de route.
  - *Wegdek en grip:* laagste wegdekgrip in procenten (`25%` t/m `100%`) met statusbadge en oorzaak.
  - *Neerslag en buien:* piekneerslag (`mm` per 15 min), hoogste neerslagkans (`%`) en het corridorscenario (*Volledig droog traject*, *Je rijdt een bui in*, *Nat vertrek, klaart op* of *Regen over het hele traject*).
  - *Thermisch en vizier:* temperatuurbereik, gevoelstemperatuur en directe waarschuwing voor laagstaande zon in je rijrichting.
- **Persoonlijk uitrustingsadvies:** opent met een weer-eis banner (*Gedekt* / *Let op* / *Ontbreekt*), toont per zone het best passende kledingstuk uit jouw kast, meldt automatische route-extra's (*Pinlock*, *Zonnevizier*, *Windkol*, *Thermokleding*, *Handvatverwarming*) en waarschuwt bij heen/terug-regenverschillen of een temperatuurschommeling van `≥ 8 °C`.
- **Actueel weer en pompkoers:** actueel weer op je vertrekpunt (temperatuur, gevoelstemperatuur, wind/stoot, zicht/luchtdruk) naast dagretour- en tankkosten voor motor en referentie-auto plus een klikbare 14-daagse Euro 95-sparkline.
- **Uurlijkse trend (27 uurslots) en 7-daagse vooruitblik:** toont 27 uur (vanaf 2 uur terug) met markeringen voor `NU`, `HEEN` (amber) en `TERUG` (kobaltblauw), een link naar Buienradar en een 7-daagse temperatuurbalk-vooruitblik.
- **Snelle dagwissel en `⇄ Wissel`:** schakel bovenin tussen *Vandaag* en *Volgende werkdag* (op basis van jouw gekozen werkdagen) of draai vertrek en bestemming vanuit elk scherm direct om.

### 2. Route 15m
- **Echte wegroute via OSRM:** berekent het traject met `overview=simplified` en valt offline automatisch terug op een geschatte wegroute (hemelsbrede afstand `× 1,28` bij `76 km/u`, min. `8 min`). Ritten korter dan `0,5 km` worden als *Lokale rit* afgehandeld.
- **Checkpoints per kwartier:** knipt de rit op in blokken van 15 minuten, zoekt per punt de dichtstbijzijnde plaatsnaam (binnen `16 km` van 30 Nederlandse steden) en haalt lokaal KNMI Harmonie-AROME 2 km-verwachtingen op.
- **Zijwindhoek en laagstaande zon:** berekent per checkpoint de exacte zijwindcomponent uit wegkoers en windrichting en controleert astronomisch of de zon laag (`0,5°–18°`) en binnen `±35°` recht voor je staat.
- **Klikbare uitwijkvensters (`-30` tot `+90` min):** berekent 8 vertrekalternatieven (`-30`, `-15`, `Gepland`, `+15`, `+30`, `+45`, `+60`, `+90 min`) volledig in het geheugen zonder extra netwerkcalls, markeert de `★ Beste optie` (score `≥ 80` en `< 0,1 mm`, of minimaal `+8 pt` winst) en past met één klik je vertrektijd aan.
- **Locatiekiezer, GPS en corridors:** combineert 30 Nederlandse steden met Open-Meteo Geocoding (`countryCode=NL`), GPS-bepaling met reverse geocoding via Nominatim, zes vaste Nederlandse woon-werkcorridors (`A2`, `A9`, `A13`, `A58`, `A325`, `A28`) en instelbare werkdagen (`Ma–Zo`).

### 3. Kledingkast (Regulier vs. Gore-Tex)
- **Inventaris voor 4 zones:** beheer tot `48` kledingstukken voor *Motorjassen*, *Motorbroeken*, *Handschoenen* en *Laarzen & Schoenen*.
- **`3 × 2`-matrix per zone:** leg voor *Zomer*, *Mid-season* en *Winter* afzonderlijk vast wat je bezit aan reguliere kleding en waterdichte (Gore-Tex) kleding.
- **Instelbare seizoensgrenzen:** standaard geldt `< 9 °C` als winter, `9–18 °C` als mid-season en `> 18 °C` als zomer (aanpasbaar per profiel met sliders met minimaal `3 °C` tussenruimte).
- **Eigenschappen en eigen bereik:** wissel op reguliere kleding direct tussen *Alleen droog* en *Kort buitje oké (5–10m)*, schakel `+ Thermo` (`-7 °C` voor jas/broek) of `🔥 Verwarmd` (vloer tot `0 °C` voor jas/handschoenen) en geef optioneel een eigen naam en temperatuurbereik op.
- **4 startpresets en live `3 × 3`-dekkingsmatrix:** kies uit *Allround forens*, *4-Seizoenen Gore-Tex*, *Zomer / Droogrijder* of *Lege kast* en zie direct voor *Zomer*, *Mid-season* en *Winter* wat jouw kast aankan bij *Droog*, *Klein buitje* en *Echte regen*.
- **11 extra's in drie groepen:**
  - *Regenoverkleding:* losse regenjas, losse regenbroek, eendelig regenpak, regenoverschoenen en waterdichte overhandschoenen.
  - *Warmtelagen en verwarming:* thermokleding/merino onderlaag (`-4 °C`), handvatverwarming (`-4 °C` / `-2 °C` bij zomerhandschoenen) en verwarmd vest (`-5 °C`).
  - *Helm en nek:* Pinlock anti-condens vizier, zonnevizier/donker vizier en windkol/nekwarmer.

### 4. Garage en brandstofvergelijker
- **CBS StatLine pompprijzen (`80416NED`):** haalt officiële Nederlandse prijzen (afgelopen 120 dagen) voor Euro 95 (E10), Super Plus 98 (E5) en Diesel (B7) niet-blokkerend op met 12-uurs cache en een 90-daagse fallback-reeks.
- **Vier pompmodi:** *Onbemand* (standaard `-10 ct/L`, instelbaar `2–25 ct/L`), *CBS gemiddelde*, *Snelweg* (`+15 ct/L`) en *Handmatig*.
- **Motor vs. Referentie-auto:** kies uit 9 motorpresets en 9 autopresets of vul zelf naam, verbruik (`L/100km`), tankinhoud (`L`) en brandstoftype in.
- **Kostenvergelijking en interactieve SVG-grafiek:** berekent volle tank, reservevulling (`80%`), actieradius, enkele rit, dagretour en maand-/jaarbesparing (op basis van `48` werkweken per jaar, `1–7` werkdagen/week en `10–100%` motoraandeel) en tekent een 30- of 90-daagse trendgrafiek met schakelbare brandstofseries en crosshair-tooltip.

### 5. Profielen en lokale back-up
- **Tot 25 lokale profielen:** sla aparte profielen op voor woon-werk, weekend of winter, elk met eigen traject, garage, kledingkast, `minTemp` (`0–18 °C`) en `maxGusts` (`35–80 km/u`).
- **Aparte regentolerantie per rit:** kies voor heen- en terugrit afzonderlijk uit *Alleen droog rijden*, *Klein buitje oké (5–10 min)*, *Echte regen oké met Gore-Tex / regenpak* en *Doorrijder (nat is prima)*.
- **JSON-back-up en migratie:** exporteer en importeer alle profielen, taal- en weergave-instellingen (max `512 KB`, inclusief `appVersion` en `schemaVersion: 3`). Oudere profielen uit schema v2 worden bij laden of importeren automatisch gemigreerd.

### 6. Instellingen, thema's, talen en stuurmodus
- **Taalkeuze (`nl` standaard / `en`):** wisselt de complete interface, scores, kledingadviezen, getal-/valuta-/datumnotatie (`nl-NL` of `en-GB`) en browsertitel direct in het geheugen zonder extra API-calls.
- **Twee designtalen op het Ride Or Die-palet:**
  - **Standaard:** gelaagd frosted glass, `1px` specular lichtranden en subtiele functionele glows op het dagverdict, `HEEN` (amber), `TERUG` (kobaltblauw), `NU` en het zwakste checkpoint.
  - **Material Design 3:** matte tonale vlakken met hoog contrast, strakke outlined/elevated kaarten en M3 shape-morphing zonder glows.
  - Beide beschikbaar in *Licht*, *Automatisch* (systeemvoorkeur) en *Donker*.
- **Alleen eindscore tonen:** standaard actief; verbergt tussenscores bij ritkaarten, weekdagen, uitwijkvensters en 15-minuten checkpoints voor een rustig schermbeeld.
- **Stuur- en kioskmodus (`#simple`, `#widget`, `#fullscreen`):** schermvullende weergave voor op het stuur of een tweede scherm, toegankelijk via de navigatierail, mobiele topbalk, Instellingen of URL-hash.
- **Dynamisch browsertabblad en vectorlogo:** toont de actuele weer-emoji, korte naam, temperatuur en dagstatus in de tabtitel met een weerspecifieke vector-favicon.

### 7. Uitleg en ingebouwde changelog
- **Doorzoekbare documentatiepagina:** zesde hoofdtabblad (*Uitleg*) met realtime zoekbalk en zes categoriefilters:
  1. *Huidige score-opbouw* (live aftrekposten en uitwijktip voor jouw ochtend- en avondrit)
  2. *Hoe Grip werkt* (overzicht van alle 8 onderdelen)
  3. *Puntensysteem en drempels* (alle tabellen direct gevoed vanuit [js/config.js](js/config.js))
  4. *Kledingkast en regenlogica* (4 regenniveaus, doorslag, seizoensmismatch, thermolagen, regentoleranties)
  5. *Databronnen en cachestatus* (actueel model, granulariteit, cachestatus L1/L2/live/fallback, app-versie en SemVer)
  6. *Changelog en versies* (in-app leesbare en doorzoekbare releasegeschiedenis gevoed uit [js/changelog-data.js](js/changelog-data.js))

---

## Puntensysteem en kledingkastlogica in het kort

Elke rit start op `100` punten per 15-minuten checkpoint. Het slechtste checkpoint bepaalt de ritscore (zwakste-schakelprincipe) en de laagste van heen- en terugrit bepaalt de dagscore.

### Instant No-Go triggers (altijd rood, plafond `30` punten)

| Factor | Voorwaarde | Strafpunten |
| :--- | :--- | :---: |
| **Vorst, ijzel of sneeuw** | Temperatuur `≤ 1,5 °C` of wintercode (incl. aanvriezende mist WMO `48`) | `-65 pt` |
| **Onweer of hagel** | WMO-code `95–99` | `-60 pt` |
| **Stormstoten** | Windstoten `> 75 km/u` | `-55 pt` |
| **Wolkbreuk / stortregen** | Neerslag `> 3,5 mm` per 15 min | `-50` / `-55` / `-60 pt` |

### Weer-, wind- en temperatuuraftrek per checkpoint

- **Neerslag (Doorrijder / Flexibel / Alleen droog):** zwaar (`> 2,0 mm` of `> 1,5 mm` + `> 75%`): `-28 / -38 / -50 pt` · matig (`> 0,8 mm` of `> 0,3 mm` + `> 60%`): `-16 / -26 / -38 pt` · licht (`> 0,15 mm`): `-9 / -18 / -28 pt` · spatje (`> 0,05 mm`): `-3 / -7 / -10 pt` · alleen hoge regenkans (`≤ 0,05 mm` + `> 65%`): `0 / 0 / -10 pt`.
- **Windstoten (`≤ 75 km/u`):** boven persoonlijke limiet `+10 km/u`: `-30 pt` · boven persoonlijke limiet: `-20 pt` · `> 50 km/u`: `-15 pt` · `> 40 km/u`: `-5 pt`.
- **Koud & nat asfalt:** `≤ 7,0 °C` én `≥ 0,05 mm` neerslag: `-22 pt` (verlaagt dagscoreplafond naar maximaal geel `78`).
- **Koude onder `minTemp` (of `< 3 °C`):** met verwarmde handschoenen (`≥ 3 °C`): `-5 pt` · met handvatverwarming (`≥ 4 °C` + mid/winterhandschoenen): `-10 pt` · zonder: `-20 pt`.
- **Fris droog weer (`≥ minTemp` en `< 8,0 °C`):** `-10 pt` · **Extreme hitte (`> 31 °C`):** `-12 pt` met doorwaaijas, `-20 pt` zonder · **Herfstbladerdek (sept–dec bij neerslag of windstoten `≥ 40 km/u`):** `-8 pt`.

### Vier regenniveaus en kledingkast-matching

De `WardrobeEngine` normaliseert uurlijkse data automatisch naar een 15-minuten equivalent (`÷ 4`) en deelt elke rit in vier niveaus in:

| Niveau | Voorwaarde (per rit) | Vereiste uitrusting |
| :--- | :--- | :--- |
| **`DRY`** | Max `< 0,05 mm` en totaal `< 0,05 mm` | Reguliere kleding volstaat |
| **`LIGHT_RAIN`** | `≤ 1` nat punt, max `< 0,45 mm/15m` en totaal `< 0,6 mm` | Waterafstotend (*Kort buitje oké*) volstaat |
| **`REAL_RAIN`** | Max `< 1,5 mm/15m`, `≤ 3` natte punten en totaal `< 3,0 mm` | Waterdicht (Gore-Tex) of losse regenlaag vereist |
| **`HEAVY_RAIN`** | Boven drempels van `REAL_RAIN` | Volledig waterdichte uitrusting vereist |

- **Doorslagaftrek:** bij echte/zware regen zonder waterdichte laag trekt Grip per ontbrekende zone af: Jas `-10 pt`, Broek `-8 pt`, Laarzen `-8 pt` (*Risico op natte sokken!*), Handschoenen `-6 pt` (bij `LIGHT_RAIN` zonder waterafstotende laag: `-5 / -4 / -4 / -3 pt`). Onder *Doorrijder* tellen doorslagstraffen voor `35%` mee.
- **Seizoensmismatch:** te koud: `-8 / -6 / -6 / -3 pt` (plafond `-16 pt`); te warm: `-7 / -4 / -3 / -2 pt` (plafond `-10 pt`).
- **Regentoleranties op ritniveau:** *Alleen droog* bestraft neerslag met `-15 pt` (altijd rood); *Klein buitje oké* geeft `+5 pt` bonus (tot `86`) als je kast dekt, maar `-14 pt` bij echte regen; *Echte regen oké* geeft `+8 pt` verlichting (tot `78`) met volledige waterdichtheid of `-12 pt` als een zone mist.

---

## Architectuur, caching en privacy

- **Klassieke IIFE-modules op `window.GRIP`:** geen ES-module imports, zodat de app probleemloos vanaf schijf (`file://`) draait zonder CORS-fouten.
- **Uniforme `CacheStore` ([js/cache-store.js](js/cache-store.js)):** L1-geheugencache + L2-`localStorage` + `INFLIGHT`-deduplicatie voor alle externe bronnen, met `Europe/Amsterdam`-daggrenzen voor weerdata en automatische opschoning van verlopen sleutels bij opstarten.
- **Snelle kwartier-matching en niet-blokkerend laden:** weersreeksen worden éénmalig verrijkt met geparste `Float64Array` epoch-timestamps; CBS StatLine-prijzen laden met `priority: 'low'` op de achtergrond terwijl Cockpit eerst met gecachete of fallback-koersen rendert.
- **Synchrone herberekening (`rescoreCommuteTrip`):** wijzigingen aan kledingkast, seizoensgrenzen, regentolerantie of vertrektijden berekenen ritten en uitwijkvensters direct in het geheugen opnieuw.
- **Privacy en beveiliging:** anonieme start (*Utrecht → Amersfoort*), geen account of tracking, alle `fetch()`-aanvragen gebruiken `credentials: 'omit'` en `referrerPolicy: 'no-referrer'`, en alle invoervelden worden geclamped en HTML-escaped tegen XSS.

---

## Snel starten

1. **Direct vanaf schijf (`file://`):**
   Open [index.html](index.html) rechtstreeks in een moderne browser.
2. **Via een lokale webserver (aanbevolen voor PWA-manifest en GPS):**
   ```bash
   npx serve .
   # of:
   python3 -m http.server 8000
   ```
3. **Snelle weergavemodi via URL-hash:**
   - `index.html#simple` of `index.html#widget` opent direct in Stuurmodus.
   - `index.html#fullscreen&simple` combineert fullscreen met Stuurmodus.

---

## Projectstructuur

| Bestand | Rol |
| :--- | :--- |
| [index.html](index.html) | Hoofdpagina, navigatie (6 hoofdtabbladen + Instellingen), kledingstuk-dialoog en Stuurmodus |
| [manifest.json](manifest.json) | PWA-manifest voor installatie als web-app |
| [assets/grip-logo.svg](assets/grip-logo.svg) | Vector-logo van Grip |
| [README.md](README.md) | Projectoverzicht, functies, architectuur en SemVer-beleid |
| [CHANGELOG.md](CHANGELOG.md) | Chronologisch overzicht van versies en wijzigingen (Keep a Changelog 1.1.0) |
| [GEMINI.md](GEMINI.md) | Verplichte agent-instructies voor SemVer 2.0.0, dubbele changelog-sync en Git-commits |
| [css/m3-tokens.css](css/m3-tokens.css) | Design tokens voor Standaard (frosted glass) en Material Design 3 (licht & donker) |
| [css/styles.css](css/styles.css) | Dual-theme component-, matrix-, grafiek-, changelog- en responsive stijlen |
| [js/config.js](js/config.js) | Single source of truth: versie (`0.2.1-beta`), API-config, drempelwaarden, presets en validatiegrenzen |
| [js/changelog-data.js](js/changelog-data.js) | Tweetalige SemVer-releasegegevens voor de in-app changelog onder *Uitleg* |
| [js/i18n.js](js/i18n.js) | Tweetalige woordenboekmodule (`nl` standaard / `en`), datum-, getal- en valutaopmaak |
| [js/state.js](js/state.js) | `StateStore` voor `localStorage`, invoervalidatie, JSON-back-up en schema v2 → v3 migratie |
| [js/cache-store.js](js/cache-store.js) | Gedeelde L1-geheugen- en L2-`localStorage`-cache met TTL, alias-support en `INFLIGHT`-deduplicatie |
| [js/m3-expressive.js](js/m3-expressive.js) | Thema-bewuste native WAAPI-animaties (tactiele schaal vs. M3 shape-morphing) |
| [js/wardrobe-engine.js](js/wardrobe-engine.js) | `WardrobeEngine`: neerslagclassificatie, kast-matching, thermolagen en dekkingsmatrix |
| [js/score-engine.js](js/score-engine.js) | `ScoreEngine`: checkpoint-, rit- en dagscore plus wegdekgrip |
| [js/weather-service.js](js/weather-service.js) | KNMI Harmonie-AROME 2 km via Open-Meteo, stadzoeker en GPS-locatie |
| [js/route-engine.js](js/route-engine.js) | OSRM-routering, 15-minuten checkpoints, zijwind, zonnestand en uitwijkvensters |
| [js/fuel-service.js](js/fuel-service.js) | CBS StatLine `80416NED`-koppeling en kostenvergelijker |
| [js/ui/core.js](js/ui/core.js) | Gedeelde UI-helpers, SVG-iconen, themabeheer, dynamisch tabblad en globale chrome |
| [js/ui/cockpit.js](js/ui/cockpit.js) | Rendering van Cockpit, ritkaarten, 27-uurs/7-daagse trend en Stuurmodus |
| [js/ui/route.js](js/ui/route.js) | Rendering van Route 15m, uitwijkvensters en kwartiercheckpoints |
| [js/ui/wardrobe.js](js/ui/wardrobe.js) | Rendering van de Kledingkast-matrix, dekkingsmatrix en kledingstuk-dialoog |
| [js/ui/garage.js](js/ui/garage.js) | Rendering van Garage, voertuigvergelijking en interactieve SVG-brandstofgrafiek |
| [js/ui/profiles-settings.js](js/ui/profiles-settings.js) | Rendering van Profielen, JSON-back-up en Instellingen |
| [js/ui/guide.js](js/ui/guide.js) | Rendering van Uitleg, score-opbouw, drempeltabellen, databronstatus en in-app changelog |
| [js/app.js](js/app.js) | Applicatiecontroller, event-afhandeling en synchronisatie |

---

## Externe databronnen

| Bron | Gebruik | Caching en fallback |
| :--- | :--- | :--- |
| **Open-Meteo (`knmi_seamless`)** | KNMI Harmonie-AROME 2 km-weerdata (kwartier, uur en 7 dagen) | `30 min` TTL (`Europe/Amsterdam` daggrens), hergebruik `full → slim`, fallback naar Open-Meteo Best Match |
| **Open-Meteo Geocoding** | Zoeken van Nederlandse plaatsen | `7 dagen` TTL + lokale fallback op 30 Nederlandse steden (`NL_CITIES`) |
| **OSRM** | Wegroute, afstand en rijtijd | `30 dagen` TTL (`5 min` bij fallback) + offline geschatte wegroute |
| **OpenStreetMap Nominatim** | Reverse geocoding bij GPS-gebruik | Fallback naar dichtstbijzijnde stad uit `NL_CITIES` |
| **CBS StatLine (`80416NED`)** | Gewogen gemiddelde Nederlandse pompprijzen (E10, E5, Diesel) | `12 uur` TTL (`5 min` bij fallback) + 90-dagen fallback-reeks |

---

## Versiebeheer (SemVer) en changelog

Vanaf **`0.1.0-beta`** gebruikt dit project [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH[-prerelease]`):
- **Alpha-testfase (`0.0.1-alpha` t/m `0.0.5-alpha`):** alle voorgaande testiteraties vóór de bètafase.
- **Bètafase (`0.1.0-beta` en verder):**
  - `PATCH` (`0.1.1-beta`): bugfixes en kleine tekstuele of visuele correcties.
  - `MINOR` (`0.2.0-beta`): nieuwe functionaliteiten of uitbreidingen zonder brekende wijzigingen.
  - `MAJOR` (`1.0.0`): eerste stabiele productierelease of brekende wijziging in opslag-/back-upstructuur.
- **Changelog bijhouden:** alle wijzigingen staan in [CHANGELOG.md](CHANGELOG.md) (onder `[Unreleased]` en per release) en gesynchroniseerd in [js/changelog-data.js](js/changelog-data.js), zodat ze zowel in de repository als direct in de app onder **Uitleg → Changelog en versies** als verticale tijdlijn leesbaar en filterbaar zijn (met gestandaardiseerde verkeerslichtlabels: groen voor *Toegevoegd*, oranje voor *Gewijzigd* / *Verouderd*, rood voor *Opgelost* / *Verwijderd* / *Beveiliging*).
