# Grip - Ride Or Die

**Grip** (`v2.3.0`) is een serverloze Material Design 3 webapplicatie voor Nederlandse motorrijders. De app combineert woon-werk routeanalyse met 15-minuten KNMI-weerdata, een persoonlijke kledingkast en een brandstofkostenvergelijker. Je opent de app rechtstreeks vanaf schijf (`file://`) of via GitHub Pages, zonder build-stap of backend. Standaard opent Grip in het Nederlands; via de topbalk of Instellingen schakel je direct om naar Engels.

---

## Functies per scherm

### Cockpit
- **Dagverdict met score-ring:** toont de dagscore (`0–100`) en het advies `RIDE ON!` (`80–100`), `OPLETTEN` (`50–79` of nat wegdek) of `DIE HARD ONLY · KOEKBLIK DAG` (`< 50` of Instant No-Go).
- **Vier live veiligheidsmeters:** toont zijwind en windstoten (inclusief Beaufort), wegdekgrip in procenten, neerslag en corridorscenario, plus temperatuur, gevoelstemperatuur en laagstaande zon.
- **Persoonlijk uitrustingsadvies:** opent met een weer-eis banner en toont per onderdeel welk kledingstuk uit jouw kast het best past, eventueel aangevuld met een waarschuwing voor verschil tussen heen- en terugrit.
- **Actueel weer en pompkoers:** geeft het huidige weer op je vertrekpunt weer naast de actuele rit- en tankkosten van jouw motor en referentie-auto.
- **Uurlijkse trend en 7-daagse vooruitblik:** toont 27 uurslots (waaronder twee uur terugkijken) met markering voor *NU*, *HEEN* en *TERUG*, gevolgd door een weekoverzicht.
- **Vandaag of Volgende werkdag:** schakelt direct tussen de ritten van vandaag en de eerstvolgende ingestelde werkdag.

### Route 15m
- **Echte wegroute:** berekent via OSRM het werkelijke traject tussen thuis en werk, met een automatische schatting als offline fallback.
- **Checkpoints per kwartier:** splitst de rit op in blokken van 15 minuten en haalt lokaal KNMI Harmonie-AROME 2 km-verwachtingen op.
- **Zijwind en laagstaande zon:** berekent per checkpoint de exacte zijwindhoek en controleert of laagstaande zon in je rijrichting schijnt.
- **Klikbare uitwijkvensters:** test alternatieve vertrektijden van `-30` tot `+90` minuten zonder extra API-aanvragen en past met één klik je vertrektijd aan.
- **Locatiekiezer en corridors:** ondersteunt zoeken in 30 Nederlandse steden, Open-Meteo Geocoding, huidige GPS-locatie (Nominatim), zes vaste woon-werkcorridors en route omdraaien.

### Kledingkast (Regulier vs. Gore-Tex)
- **Eigen hoofdtabblad:** beheer per profiel jouw volledige inventaris voor *Motorjassen*, *Motorbroeken*, *Handschoenen* en *Laarzen & Schoenen*.
- **`3 × 2` matrix per zone:** leg voor *Zomer*, *Mid-season* en *Winter* afzonderlijk vast of je reguliere kleding, waterdichte (Gore-Tex) kleding of allebei hebt.
- **Standaard temperatuurgrenzen:** onder `9 °C` geldt winterkleding, van `9 t/m 18 °C` mid-season en boven `18 °C` zomerkleding. Beide grenzen zijn per profiel met sliders aanpasbaar.
- **Flexibel per kledingstuk:** schakel op reguliere kleding direct tussen *Alleen droog* en *Kort buitje oké (5–10m)*, activeer `+ Thermo` (verruimt één seizoen kouder) of `🔥 Verwarmd` en voeg meerdere items met een eigen naam en temperatuurbereik toe.
- **Startpresets en dekkingsmatrix:** laad één van vier startpresets (*Allround Forens*, *4-Seizoenen Gore-Tex*, *Zomer / Droogrijder*, *Lege kast*) en zie direct wat jouw kast aankan bij droog weer, een klein buitje en echte regen.
- **Losse regenlagen, warmtelagen en helm-extra's:** elf opties in drie groepen, waaronder losse regenjas/regenbroek, eendelig regenpak, regenoverschoenen, overhandschoenen, thermokleding, handvatverwarming, verwarmd vest, Pinlock, zonnevizier en windkol.

### Garage & Brandstofvergelijker
- **CBS StatLine pompprijzen (`80416NED`):** haalt officiële Nederlandse prijzen voor Euro 95 (E10), Super Plus 98 (E5) en Diesel op met 12-uurs cache en fallback-reeks.
- **Vier pompmodi:** kies tussen *Onbemand* (instelbare korting), *CBS Gemiddelde*, *Snelweg* en *Handmatig*.
- **Motor vs. Auto:** kies uit negen motorpresets en negen autopresets of vul zelf verbruik (`L/100km`), tankinhoud en brandstoftype in.
- **Kosten en prijstrend:** berekent ritkosten, volle tank, actieradius, maand- en jaarbesparing en tekent een SVG-trendgrafiek over 30 of 90 dagen.

### Profielen & Back-up
- **Meerdere lokale profielen:** bewaar tot 25 profielen voor bijvoorbeeld woon-werk, weekend of winter, elk met eigen route, garage, kledingkast en limieten (`minTemp`, `maxGusts`).
- **Aparte regentolerantie per rit:** stel voor heen- en terugrit onafhankelijk in wat je accepteert: *Alleen droog rijden*, *Klein buitje oké (5–10 min)*, *Echte regen oké met Gore-Tex / regenpak* of *Doorrijder (nat is prima)*.
- **JSON-back-up:** exporteer en importeer alle profielen en instellingen als `.json`-bestand. Profielen uit schema v2 migreren automatisch naar `schemaVersion: 3`.

### Instellingen, Stuurmodus, Uitleg en talen
- **Nederlands en Engels (`nl` standaard / `en`):** wissel direct via de taalknop in de topbalk (`NL` / `EN`) of onder *Instellingen*. Taalwissels vertalen interface, scores, kledingadvies, getalnotatie (`nl-NL` of `en-GB`) en browsertabblad direct in het geheugen zonder extra API-calls. De keuze blijft bewaard in `localStorage` en JSON-back-ups.
- **Uitleg en documentatie:** volwaardige, doorzoekbare documentatiepagina als hoofdtabblad met categoriefilters (*Huidige score-opbouw*, *Hoe Grip werkt*, *Puntensysteem en drempels*, *Kledingkast en regenlogica*, *Databronnen en cachestatus*). Alle drempels in de UI komen rechtstreeks uit [js/config.js](js/config.js).
- **Dynamisch browsertabblad en vectorlogo:** het tabblad toont de actuele weer-emoji, korte naam `Grip - Ride Or Die`, temperatuur en dagstatus met een live meebewegende vector-favicon.
- **Thema en interface:** kies uit *Licht*, *Automatisch* (op basis van dag/nacht) of *Donker* en verberg naar wens tussenscores zodat alleen het eindverdict zichtbaar blijft.
- **Stuur- en kioskmodus:** compact schermvullend overzicht voor op het stuur of een tweede scherm via de knop in de balk of via URL-hash `#simple`, `#widget` of `#fullscreen`.

---

## Slimme Caching & Prestaties

Grip beperkt netwerkverzoeken zodat een paginarefresh direct laadt en wijzigingen in de interface geen onnodige API-calls veroorzaken:
- **KNMI-weerdata (30 min TTL):** L1-geheugencache plus L2 `localStorage` met behoud van originele vervaltijd. De volledige vertrekpunt-aanvraag wordt gedeeld met nabijgelegen route-checkpoints (`full → slim`) en gelijktijdige aanvragen worden via `INFLIGHT`-deduplicatie samengevoegd.
- **OSRM-weggeometrie (30 dagen TTL):** succesvolle wegroutes en routeafstanden blijven persistent bewaard in `localStorage`.
- **CBS StatLine brandstofprijzen (12 uur TTL) & Stadzoeker (7 dagen TTL):** geheugen- en browsercache inclusief korte fallback-cooldown (5 min) bij tijdelijke netwerkstoringen.
- **Directe herberekening zonder refetch (`rescoreCommuteTrip`):** aanpassingen aan je kledingkast, seizoensgrenzen, regentolerantie of vertrektijden berekenen alle checkpoints en uitwijkvensters direct in het geheugen opnieuw zonder netwerkverkeer.

---

## Puntensysteem & Kledingadvies in het kort

Elke rit start op `100` punten per 15-minuten checkpoint. Grip past het zwakste-schakelprincipe toe: het slechtste checkpoint bepaalt de ritscore en de laagste rit van heen en terug bepaalt de dagscore.

### Instant No-Go triggers (altijd rood, plafond `30` punten)
| Factor | Voorwaarde | Strafpunten |
| :--- | :--- | :---: |
| **Vorst, ijzel of sneeuw** | Temperatuur `≤ 1,5 °C` of wintercode (incl. WMO `48`) | `-65 pt` |
| **Onweer of hagel** | WMO-code `95–99` | `-60 pt` |
| **Stormstoten** | Windstoten `> 75 km/u` | `-55 pt` |
| **Wolkbreuk / stortregen** | Neerslag `> 3,5 mm` per kwartier | `-50` tot `-60 pt` |

### Vier regenniveaus en kledingkast-koppeling
De `WardrobeEngine` normaliseert kwartier- en uurdata naar een 15-minuten equivalent en deelt de rit in vier neerslagniveaus in:
- **`DRY` (`< 0,05 mm`):** droog weer waarin reguliere kleding volstaat.
- **`LIGHT_RAIN` (`≤ 1` nat kwartier, `< 0,45 mm/15m` en `< 0,6 mm` totaal):** spatje of kort buitje (5–15 min). Waterafstotende kleding (`Kort buitje oké`) volstaat en Gore-Tex is niet nodig.
- **`REAL_RAIN` (`< 1,5 mm/15m`, `≤ 3` natte kwartieren en `< 3,0 mm` totaal):** echte regen waarbij waterdichte Gore-Tex kleding of een losse regenlaag vereist is.
- **`HEAVY_RAIN`:** zware of langdurige regen waarbij volledig waterdichte uitrusting vereist is.

Ontbreekt waterdichte kleding bij echte regen of past een kledingstuk niet bij de rittemperatuur, dan trekt de `ScoreEngine` per zone punten af en markeert dit op de Cockpit. De volledige specificatie staat in [reference/reference_point_system.md](reference/reference_point_system.md).

---

## Snel starten

1. **Direct vanaf schijf (`file://`):**
   Open [index.html](index.html) rechtstreeks in een moderne browser. Alle scripts draaien als IIFE's op `window.GRIP` zonder ES modules, waardoor er geen CORS-fouten ontstaan.
2. **Via een lokale webserver (aanbevolen voor PWA-manifest en GPS):**
   ```powershell
   npx serve .
   ```
   Open daarna `http://localhost:3000` in je browser.
3. **Snelle weergavemodi via URL-hash:**
   - `index.html#simple` of `index.html#widget` opent direct in Stuurmodus.
   - `index.html#fullscreen&simple` combineert fullscreen met de Stuurmodus.

---

## Projectstructuur

| Bestand | Rol |
| :--- | :--- |
| [index.html](index.html) | Hoofdpagina, navigatie (6 tabs incl. Instellingen/Uitleg) en Stuurmodus |
| [assets/grip-logo.svg](assets/grip-logo.svg) | App-logo in vectorvorm (motorfiets en zon) |
| [manifest.json](manifest.json) | PWA-manifest voor installatie als web-app |
| [CHANGELOG.md](CHANGELOG.md) | Chronologisch overzicht van versies en wijzigingen |
| [css/m3-tokens.css](css/m3-tokens.css) | Material Design 3 kleurtokens voor licht, donker en verdictbanners |
| [css/styles.css](css/styles.css) | Component-, matrix-, grafiek- en responsive stijlen |
| [js/config.js](js/config.js) | Centrale configuratie, drempelwaarden, voertuig- en kledingpresets |
| [js/i18n.js](js/i18n.js) | Tweetalige woordenboekmodule (`nl` standaard / `en`), datum-, getal- en valutaopmaak |
| [js/state.js](js/state.js) | `StateStore` voor `localStorage`, validatie, JSON-back-up en v2→v3-migratie |
| [js/wardrobe-engine.js](js/wardrobe-engine.js) | `WardrobeEngine`: neerslagclassificatie, kast-matching en dekkingsmatrix |
| [js/score-engine.js](js/score-engine.js) | `ScoreEngine`: checkpoint-, rit- en dagscore plus wegdekgrip |
| [js/weather-service.js](js/weather-service.js) | KNMI Harmonie-AROME 2 km via Open-Meteo, caching en stadzoeker |
| [js/route-engine.js](js/route-engine.js) | OSRM-routering, 15-minuten checkpoints, zijwind, zonnestand en uitwijk |
| [js/fuel-service.js](js/fuel-service.js) | CBS StatLine `80416NED`-koppeling en ritten-kostencalculator |
| [js/ui-renderer.js](js/ui-renderer.js) | Rendering van alle schermen, SVG-grafieken en het info-menu |
| [js/app.js](js/app.js) | Applicatiecontroller, event-afhandeling en synchronisatie |
| [reference/reference_point_system.md](reference/reference_point_system.md) | Technische specificatie van het puntensysteem en Kledingkast 3.0 |
| [reference/reference_old-app.md](reference/reference_old-app.md) | Overzicht van de oorspronkelijke v1-functionaliteit |

---

## Externe databronnen & privacy

| Bron | Gebruik | Caching & fallback |
| :--- | :--- | :--- |
| **Open-Meteo (`knmi_seamless`)** | KNMI Harmonie-AROME 2 km-weerdata (kwartier, uur en 7 dagen) en stadzoeker | L1 geheugencache + L2 `localStorage` (30 min TTL weer / 7d stadzoeker), hergebruik van oorspronkelijke vertrekaanvraag |
| **OSRM** | Wegroute, afstand en rijtijd tussen vertrek en bestemming | L1 geheugen- + L2 `localStorage`-cache (30 dagen TTL) + offline hemelsbrede schatting |
| **OpenStreetMap Nominatim** | Reverse geocoding bij gebruik van GPS-locatie | Fallback naar dichtstbijzijnde stad uit `NL_CITIES` |
| **CBS StatLine (`80416NED`)** | Gewogen gemiddelde Nederlandse pompprijzen (E10, E5, Diesel) | L1 geheugen- + L2 `localStorage`-cache (12 uur TTL) + realistische 90-dagen fallback |

- **Anonieme start:** het standaardprofiel start op *Utrecht → Amersfoort* met anonieme standaardwaarden.
- **100% lokaal:** profielen, voertuigen, kledingkast en back-ups blijven uitsluitend in jouw eigen browser (`localStorage`). Er is geen server, account of tracking.
- **Invoerbeveiliging:** alle zelf ingevoerde teksten en labels worden XSS-gefilterd en gevalideerd op grenswaarden.
