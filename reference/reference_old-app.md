## 1. Woon-werk motoradvies & score-algoritme

De kern van de app berekent voor jouw woon-werktraject of het veilig en comfortabel is om te rijden (`js/commute-engine.js`, `js/route-engine.js`):

- **Zwakste-schakelprincipe (heen & terug):** Analyseert zowel de ochtend- als avondrit en baseert het dagverdict op de laagste score: `RIDE ON!` (80–100), `OPLETTEN` (50–79) of `DIE HARD ONLY / Koekblik Dag` (< 50).
- **100-punts aftreksysteem:** Start op 100 punten en trekt strafpunten af voor neerslag, windstoten, kou, hitte en wegdekrisico's.
- **Instant No-Go's:** IJzel, vorst of sneeuw (≤ 1,5 °C of wintercodes), stormstoten (> 75 km/u), onweer/hagel (WMO 95–99) en wolkbreuken (> 3,5 mm) geven direct rood advies.
- **Compound- & seizoensrisico's:** Extra strafpunten voor koud én nat asfalt (< 7 °C met neerslag) en voor natte herfstbladeren (september t/m december).
- **Drie rijdersprofielen:** Kies tussen *Droogrijder* (`avoid`), *Flexibel* (`flexible`) of *Doorrijder* (`all_weather`).
- **Verwarmde handschoenen / handvatverwarming:** Vermindert de koude-aftrek zolang het ≥ 3 °C is en past het uitrustingsadvies aan.
- **Uitwijkvensters (alternatieve vertrektijden):** Berekent in `RouteEngine.computeDepartureAlternatives` betere vertrektijden rond je geplande tijdstip.
- **Vandaag vs. Volgende werkdag:** Wissel direct tussen het weer van vandaag en de eerstvolgende werkdag (houdt rekening met weekenden).
- **Score Breakdown & Kennisbank:** Een modal (`#score-breakdown-modal` in `index.html`) legt de exacte score-opbouw, drempelwaarden en veelgestelde vragen uit.

## 2. A-naar-B routecorridor & locaties

In plaats van één punt meet de app het weer over het hele traject (`route-engine.js`):

- **3-punts corridoranalyse:** Berekent automatisch een tussenstop tussen vertrek (A) en bestemming (B), inclusief geschatte wegafstand (`calculateDistanceKm`) en reistijd.
- **15-minuten tijdvensters:** Gebruikt kwartierdata (`minutely_15`) rond het exacte aankomst- en vertrekmoment per routepunt.
- **Locatiekiezer & GPS:** Zoek steden via Open-Meteo Geocoding (`searchCities`), gebruik je huidige GPS-locatie (met reverse geocoding) of kies uit 29 voorgedefinieerde Nederlandse steden en 6 woon-werkcorridors in `config.js`.
- **Route omdraaien:** Wissel vertrek en bestemming met één klik om (`swapRoute`).

## 3. Weerdata & cockpit-tegels

De weerdienst (`weather-service.js`) haalt data op bij het KNMI Harmonie-AROME 2km-weermodel via Open-Meteo (`knmi_seamless`):

- **Veiligheidsmatrix (4 live meters):** Zijwind & stoten (inclusief Beaufort), wegdek & grip, regenrisico & volume en thermisch comfort.
- **Dynamisch kledingadvies:** Adviseert motorjas, handschoenen, thermovoering, regenpak en Pinlock-vizier op basis van de extremen tijdens je ritten.
- **Slimme uurlijkse trend:** Toont de afgelopen 2 uur als context en de komende 24 uur vooruit, met markering van het huidige uur en je rittijden.
- **Live weer & 6 specs:** Actuele temperatuur, gevoelstemperatuur, min/max, wind, stoten, neerslag, UV-index, luchtdruk en zicht (`index.html`).
- **7-daagse verwachting:** Weekoverzicht per dag voor de gekozen basislocatie.
- **Slimme caching & deduplicatie:** L1-geheugencache + L2 `localStorage`-cache (10 minuten TTL met daggrens-controle), slanke payloads voor tussenstops en hergebruik van lopende netwerkverzoeken.

## 4. Brandstofprijzen & ritkostencalculator

De brandstofmodule (`fuel-service.js`) koppelt actuele Nederlandse pompprijzen aan je woon-werkafstand:

- **CBS StatLine Open Data (80416NED):** Haalt officiële gewogen pompprijzen op voor Euro 95 (E10), Super Plus 98 en Diesel (met 12-uurs cache en fallback-waarden).
- **Interactieve trendgrafiek:** Toont de prijsontwikkeling over 30 dagen of 90 dagen in een SVG-grafiek.
- **Drie prijsmodi & pomp-offsets:** Kies tussen Dagkoers, CBS-weekprijs of Handmatige prijs, plus snelle offsets voor onbemande pompen (-9 ct) of snelweg (+15 ct).
- **Voertuigpresets & verbruik:** Kies uit 7 motorpresets (zoals Honda Hornet, KTM Duke, BMW GS) en 8 autopresets (zoals Suzuki Swift Sport, Renault Clio RS, VW Golf) of stel je eigen verbruik (L/100km) en tankinhoud in.
- **Kostencalculatie & besparing:** Berekent kosten voor enkele rit, dagretour, volle tankbeurt, actieradius en de besparing per dag, maand en jaar ten opzichte van de auto.

## 5. Schermmodi, thema's & personalisatie

De interface (`ui-renderer.js`, `app.js`, `state.js`) past zich aan het apparaat en gebruik aan:

- **Cockpit View vs. Simple Mode (`#simple` / `#widget`):** Schakel met één klik tussen het volledige dashboard en één schermvullend widget voor op het stuur of dashboard.
- **Fullscreen kiosk-modus (`#fullscreen`):** Randloze weergave met automatische schaling tot 145% op grote monitoren en vergrendeling op 100% op compacte schermen (7–8 inch). Beide modi zijn te combineren via `#fullscreen&simple`.
- **Thema's:** Kies tussen Licht (standaard), Automatisch (volgt dag/nacht via `is_day`) en Donker.
- **Nederlandse lokalisatie:** Alle getallen, valuta, datums, tijden en weercodes worden via `Intl.NumberFormat` en `Intl.DateTimeFormat` volgens Nederlandse notatie geformatteerd (`i18n.js`).
- **Serverloos & persistent:** Draait zonder build-stap of backend direct vanuit `index.html` en bewaart alle voorkeuren in `localStorage`.
