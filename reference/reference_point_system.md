# Puntensysteem Specificatie — Ride Or Die (Blauwdruk)

> **Doel**: Volledige, zelfstandige specificatie van het weerscore- en adviessysteem (0–100 punten), gebaseerd op `Ride Or Die` (`Config`, `CommuteEngine`, `RouteEngine`, `UIRenderer`). Geschikt als directe basis voor een nieuwe applicatie.

---

## 1. Architectuur & Kernprincipes

1. **Startscore**: Elke rit of tijdslot start met **`100` punten**.
2. **Aftreksysteem**: Risicofactoren trekken punten af (`deductions`). Elke aftrekpost registreert minimaal:
   - `category` (`rain` | `wind` | `temp` | `cold_wet` | `storm` | `season`)
   - `points` (negatief getal)
   - `isInstantNoGo` (boolean)
   - `title` & `desc` (uitleg voor de UI-breakdown)
3. **Zwakste Schakel-principe**: Bij meerdere ritten op één dag (bijv. ochtend heen + avond terug) bepaalt de **laagste** score het dagadvies:
   ```text
   minScore = min(morningScore, eveningScore)
   ```
4. **Evaluatie-scope**:
   - **Routecorridor (voorkeur)**: Evalueert 3 punten (Start, Midden, Bestemming) plus tussenliggende 15-minutenstappen (`minutely_15`).
   - **Enkele locatie (fallback)**: Evalueert een 3-uurs tijdvenster (`targetHour ± 1 uur`) rond vertrektijd op uurdata (`hourly`).

---

## 2. Invoerparameters & Drempelwaarden

### 2.1 Gebruikersvoorkeuren (Defaults)
| Parameter | Type | Standaardwaarde | Opties / Bereik |
| :--- | :--- | :--- | :--- |
| `rainTolerance` | enum | `'flexible'` | `'avoid'` (Droogrijder) \| `'flexible'` (Flexibel) \| `'all_weather'` (Doorrijder) |
| `minTemp` | number (°C) | `8` | `0 – 18 °C` |
| `maxGusts` | number (km/u) | `55` | `35 – 80 km/u` |
| `heatedGloves` | boolean | `false` | `true` \| `false` |
| `morningTime` | string (`HH:mm`) | `'08:00'` | *(README vermeldde 07:00, code gebruikt 08:00)* |
| `eveningTime` | string (`HH:mm`) | `'17:00'` | *(README vermeldde 16:30, code gebruikt 17:00)* |

### 2.2 Centrale Weerdrempels (`THRESHOLDS`)
| Categorie | Sleutel | Waarde | Betekenis |
| :--- | :--- | :--- | :--- |
| **Neerslag** | `TRACE_MM` | `0.05 mm` | Spatje neerslag / nat wegdek grens |
| | `LIGHT_MM` | `0.15 mm` | Lichte bui / motregen |
| | `MODERATE_MM` | `0.8 mm` | Matige bui |
| | `HEAVY_MM` | `1.5 mm` | Stevige bui (i.c.m. `> 75%` kans in `CommuteEngine`) |
| | `SEVERE_MM` | `2.0 mm` | Zware regenbui |
| | *(hardcoded)* | `3.5 mm` | Wolkbreuk / Instant No-Go |
| | `HIGH_PROB_PERCENT` | `60 %` | Hoge regenkans |
| **Wind** | `DEFAULT_MAX_GUSTS` | `55 km/u` | Standaard gebruikerslimiet |
| | `STRONG_GUSTS` | `50 km/u` | Felle zijwind |
| | `DANGEROUS_GUSTS` | `75 km/u` | Gevaarlijke stormstoten (Instant No-Go) |
| | `STORM_GUSTS` | `90 km/u` | Zware storm (referentiewaarde) |
| **Temperatuur** | `FREEZING` | `1.5 °C` | Vorst / ijzel (Instant No-Go) |
| | `ICE_RISK` | `2 °C` | Referentiewaarde vorstrisico |
| | `HEATED_GLOVES_FLOOR` | `3 °C` | Ondergrens waarbij verwarmde handschoenen compenseren |
| | `COLD_RISK` | `4 °C` | Koudewaarschuwing |
| | `COMPOUND_COLD_WET` | `7 °C` | Grens voor koud & nat asfalt |
| | `DEFAULT_MIN` | `8 °C` | Standaard persoonlijke minimumtemperatuur |
| | `WARM_WARNING` | `25 °C` | Warmtewaarschuwing |
| | `EXTREME_HEAT` | `31 °C` | Extreme hitte in motorpak |

### 2.3 WMO Gevaar- & Wintercodes
- **Wintercodes** (`isWinterCode`): `[48, 56, 57, 66, 67, 71, 73, 75, 77, 85, 86]` *(let op: `48` aanvriezende mist staat in `CommuteEngine`, niet in `RouteEngine`)*
- **Onweers-/hagelcodes** (`hasThunderstorm`): `[95, 96, 97, 99]`

---

## 3. Puntenaftrek per Categorie

### 3.1 Instant No-Go's (Altijd 🔴 Rood)
Zodra minimaal één regel hieronder triggert wordt `hasInstantNoGo = true` gezet.

| Factor | Conditie | Aftrek (`RouteEngine`) | Aftrek (`CommuteEngine`) |
| :--- | :--- | :---: | :---: |
| **❄️ IJzel / Vorst / Sneeuw** | `temp <= 1.5°C` OF `isWinterCode` | **-65 pt** | **-65 pt** |
| **⚡ Onweer of hagel** | WMO-code in `[95, 96, 97, 99]` | **-60 pt** | **-60 pt** |
| **🌪️ Stormstoten** | `maxGusts > 75 km/u` | **-55 pt** | **-55 pt** |
| **🌧️ Wolkbreuk / Stortregen** | Neerslag `> 3.5 mm` | `-45` / `-55` / `-60 pt` | `-50` / `-55` / `-60 pt` |

---

### 3.2 Neerslag per Profiel (mutueel exclusief: hoogste trap geldt)

#### Variant A — `RouteEngine` (Corridor, op basis van `maxRainOverall` in mm)
| Neerslag | Doorrijder (`all_weather`) | Flexibel (`flexible`) | Droogrijder (`avoid`) |
| :--- | :---: | :---: | :---: |
| `> 3.5 mm` *(Instant No-Go)* | **-45 pt** | **-55 pt** | **-60 pt** |
| `> 2.0` t/m `3.5 mm` | **-25 pt** | **-35 pt** | **-50 pt** |
| `> 0.8` t/m `2.0 mm` | **-15 pt** | **-24 pt** | **-38 pt** |
| `> 0.15` t/m `0.8 mm` | **-8 pt** | **-18 pt** | **-28 pt** |
| `> 0.05` t/m `0.15 mm` | **-3 pt** | **-6 pt** | **-10 pt** |

#### Variant B — `CommuteEngine` (3-uurs venster, incl. regenkans `maxPrecipProb`)
| Neerslag / Kans | Doorrijder (`all_weather`) | Flexibel (`flexible`) | Droogrijder (`avoid`) |
| :--- | :---: | :---: | :---: |
| `> 3.5 mm` *(Instant No-Go)* | **-50 pt** | **-55 pt** | **-60 pt** |
| `> 2.0 mm` OF (`> 1.5 mm` & `prob > 75%`) | **-30 pt** | **-40 pt** | **-50 pt** |
| `> 0.8 mm` OF (`> 0.3 mm` & `prob > 60%`) | **-18 pt** | **-28 pt** | **-38 pt** |
| `> 0.15 mm` | **-10 pt** | **-18 pt** | **-28 pt** |
| `> 0.05 mm` | **-4 pt** | **-8 pt** | **-10 pt** |
| `<= 0.05 mm` & `prob > 65%` | `0 pt` | `0 pt` | **-10 pt** |

---

### 3.3 Windstoten (mutueel exclusief: hoogste trap geldt)
| Conditie | Aftrek (`RouteEngine`) | Aftrek (`CommuteEngine`) |
| :--- | :---: | :---: |
| `maxGusts > 75 km/u` *(Instant No-Go)* | **-55 pt** | **-55 pt** |
| `maxGusts > userMaxGusts` *(overschrijding > 10 km/u)* | **-30 pt** | **-30 pt** |
| `maxGusts > userMaxGusts` *(overschrijding ≤ 10 km/u)* | **-20 pt** | **-20 pt** |
| `maxGusts > 50 km/u` | **-12 pt** | **-15 pt** |
| `maxGusts > 40 km/u` | **-5 pt** | **-5 pt** |

---

### 3.4 Temperatuur, Compound Risico's & Seizoen
*(Niet van toepassing op kou/compound/herfst indien `isFreezing === true`, om dubbele straf met `-65 pt` te beperken.)*

| Factor | Conditie | Aftrek | Opmerkingen |
| :--- | :--- | :---: | :--- |
| **❄️💧 Koud & nat wegdek** | `!isFreezing` & `temp <= 7.0°C` & nat (`>= 0.05` in Route / `>= 0.15` in Commute) | **-22 pt** | Zet `verdict` minimaal op `'yellow'` |
| **🍂 Herfstbladerdek** | Maand sep–dec (`8..11`) & `!isFreezing` & (`neerslag >= 0.05` OF `stoten >= 40`) | **-8 pt** | Cumulatief |
| **🧤 Kou + verwarmde handschoenen** | `!isFreezing` & `temp < minTemp` & `heatedGloves` & `temp >= 3.0°C` | **-5 pt** | Vervangt de -20 pt kou-aftrek |
| **🧣 Kou zonder verwarmde handschoenen** | `!isFreezing` & `temp < minTemp` (of `< 3.0°C`) | **-20 pt** | |
| **🧣 Fris weer** | `!isFreezing` & `temp >= minTemp` & `temp < 8°C` & `!isColdWet` | **-10 pt** | Alleen in `RouteEngine` |
| **☀️ Extreme hitte** | `!isFreezing` & `temp > 31°C` | **-20 pt** | Alleen in `CommuteEngine` |

---

## 4. Caps, Clamping & Verdict-regels

### 4.1 Veiligheidsplafonds (Caps) & Clamping per rit
Na alle aftrekkingen worden plafonds en grenzen toegepast zodat een gevaarlijke rit nooit groen kan blijven:

| Engine | `hasInstantNoGo` Cap | `verdict === 'red'` Cap | `verdict === 'yellow' \|\| isColdWet` Cap | Score Clamp |
| :--- | :---: | :---: | :---: | :---: |
| **`RouteEngine`** | `min(score, 35)` | `min(score, 45)` | `min(score, 78)` | `10 – 100` |
| **`CommuteEngine`** | `min(score, 30)` | *(via `score < 50` / `avoid`)* | *(via `score < 80` / `isColdWet`)* | `0 – 100` |

### 4.2 Verdict-bepaling (Dag- & Ritniveau)
1. **🔴 `red` (NO-GO / Binnenblijven)**:
   - `hasInstantNoGo === true`
   - OF `minScore < 50`
   - OF één van de ritten heeft `verdict === 'red'`
   - OF (`rainTolerance === 'avoid'` én een rit is nat: `verdict !== 'green'` of `neerslag >= 0.15 mm`)
2. **🟡 `yellow` (Opletten / Regenpak mee)**:
   - Niet `red`, maar: `minScore < 80`
   - OF één van de ritten heeft `verdict === 'yellow'`
   - OF één van de ritten heeft neerslag `>= 0.15 mm`
   - OF `isColdWet === true`
3. **🟢 `green` (Groen Licht / Ride On)**:
   - Alle overige gevallen (`score 80 – 100`, droog en binnen limieten).

---

## 5. Routecorridor & Afgeleide Berekeningen

### 5.1 Corridor-scenario's (`RouteEngine`)
Op basis van neerslag `>= 0.15 mm` op **Start**, **Midden** (incl. etappe 1) en **Bestemming** (incl. etappe 2):
- `FULLY_DRY`: nergens neerslag `>= 0.15 mm` → `green`
- `RIDING_INTO_RAIN`: start droog, onderweg/bestemming nat → `red` bij `avoid` (of bij `flexible >= 2.5 mm`, `all_weather >= 3.5 mm`), anders `yellow`
- `CLEARING_UP`: start nat, midden & bestemming droog → `red` bij `avoid`, anders `yellow`
- `RAIN_THROUGHOUT`: start én onderweg/bestemming nat → `red` bij `avoid` of `maxRain > 3.5 mm`, anders `yellow`

### 5.2 Alternatieve Vertrektijden (`computeDepartureAlternatives`)
- Test offsets: `[-30, -15, 0, +15, +30, +45, +60, +90]` minuten rond vertrektijd.
- Eerste optie met `maxRain < 0.1 mm` én `score >= 80` wordt gemarkeerd als **`bestAlternative`**.

### 5.3 Wegdekgrip (`gripPercent`)
| Conditie (hoogste prioriteit eerst) | Grip % | Status |
| :--- | :---: | :--- |
| `minDayTemp <= 1.5°C` | **25%** | Glad en nat / Vorst |
| `minDayTemp <= 7°C` & `maxRouteRain >= 0.05 mm` | **50%** | Koud & spekglad (< 7°C) |
| `maxRouteRain > 2.0 mm` | **55%** | Glad en nat |
| Herfst (sep–dec) & (`maxRouteRain >= 0.05` of `maxGusts >= 40`) & `maxRouteRain > 0` | **65%** | Nat bladerdek (Herfst) |
| `maxRouteRain > 0.3 mm` | **75%** | Vochtig asfalt |
| Overig | **100%** | Optimaal droog |

### 5.4 Kledingadvies (`computeGearAdvice`)
- **Met `heatedGloves && minTemp < 12°C`**: Verwarmde handschoenen + (indien `< 8°C` thermovoering) + (`< 15°C` textieljas, anders allround).
- **Zonder verwarmde handschoenen**:
  - `minTemp < 7°C`: Winterhandschoenen + thermovoering/kol
  - `minTemp < 15°C`: Textieljas met tussenlaag + halfseizoen-handschoenen
  - `maxTemp > 24°C`: Doorwaaijas/leer + zomerhandschoenen + zonnevizier
  - Overig: Allround motorpak + vierseizoenen-handschoenen
- **Neerslag**: `maxRain > 0.15 mm` → Regenpak en pinlock-vizier; anders → Droog vizier.

---

## 6. Aanbevolen Opschoning voor een Nieuwe App (Single Source of Truth)

Als je dit systeem opnieuw opzet, los dan direct deze 5 kleine inconsistenties uit de huidige codebase op:

1. **Één gedeelde `scoreSlot()` functie**: Verwijder het verschil tussen `RouteEngine` en `CommuteEngine` (kies één vaste neerslagtabel, één windtabel (`-12` of `-15`), één clamp (`0–100`) en één No-Go cap (`30` of `35`)).
2. **Neem `maxPrecipProb` + `EXTREME_HEAT (> 31°C)` + code `48` (aanvriezende mist)** ook mee in de hoofdfunctie zodat puntlocatie en routecorridor identiek scoren.
3. **Gelijktrekken van drempel `isColdWet`**: Gebruik overal `Config.THRESHOLDS.RAIN.TRACE_MM` (`0.05 mm`) of overal `LIGHT_MM` (`0.15 mm`).
4. **Config-gedreven aftrekregels**: Zet alle aftrekpunten (`-65`, `-60`, `-22`, `-8`, profieltabellen) in één JSON/config-object i.p.v. hardcoded in `if/else`-blokken, zodat tunen of hergebruik voor een ander domein (fiets, EV, hardlopen, auto, etc.) triviale configuratie wordt.
5. **Naamgeving ontkoppelen**: Maak categorieën domein-agnostisch (`surface_hazard`, `precipitation`, `wind`, `temperature`, `seasonal`) zodat dezelfde engine herbruikbaar is.
