# Changelog — Grip - Ride Or Die

Alle belangrijke wijzigingen in **Grip - Ride Or Die** worden in dit bestand bijgehouden in begrijpelijke taal voor eindgebruikers.

Vanaf **`0.1.0-beta`** volgt dit project [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH[-prerelease]`) en de structuur van [Keep a Changelog 1.1.0](https://keepachangelog.com/). Alle eerdere iteraties maakten deel uit van de **alpha-testfase** (`0.0.1-alpha` t/m `0.0.5-alpha`).

> [!NOTE]
> Dezelfde changelog is ook direct in de app te lezen en te filteren onder **Uitleg → Changelog en versies** (gesynchroniseerd met [js/changelog-data.js](js/changelog-data.js)).
>
> **Gestandaardiseerde labelkleuren (Keep a Changelog 1.1.0 × Grip verkeerslicht):**
> - **Groen:** `Toegevoegd` (`+`) — nieuwe functies en uitbreidingen.
> - **Oranje:** `Gewijzigd` (`~`) en `Verouderd` (`!`) — wijzigingen en uitfaseringen.
> - **Rood:** `Opgelost` (`✓`), `Verwijderd` (`−`) en `Beveiliging` (`⚑`) — bugfixes, verwijderingen en beveiligingsaanpassingen.

---

## [0.2.1-beta] — 2026-12-04

*Patchrelease in de bètafase.*

### Gewijzigd
- Alle changelog-versies herschreven naar heldere, compacte punten voor eindgebruikers.
- Vaste richtlijnen toegevoegd om toekomstige updates overzichtelijk en begrijpelijk te beschrijven.

---

## [0.2.0-beta] — 2026-12-04

*Minor release in de bètafase.*

### Toegevoegd
- Verticale tijdlijn op de changelog-pagina met datum, versie, statusbadge en compacte tellingen per release.
- Gestandaardiseerde groen-, oranje- en roodlabels voor nieuwe functies, wijzigingen en opgeloste problemen.
- Klikbare filterknoppen boven de tijdlijn om direct op type wijziging te filteren.

---

## [0.1.1-beta] — 2026-12-04

*Patchrelease in de bètafase.*

### Gewijzigd
- Algemene opschoning van verouderde tekst- en versieverwijzingen.
- Interne richtlijnen toegevoegd voor consistente versie- en updateverwerking.

### Opgelost
- Ongewenst horizontaal scrollen opgelost op mobiel en desktop.

---

## [0.1.0-beta] — 2026-12-04

*Eerste bètarelease onder SemVer 2.0.0.*

### Toegevoegd
- Keuze uit twee visuele stijlen onder *Instellingen*: **Standaard** (glas-effect) en **Material Design 3** (strak en contrastrijk), beide in Licht, Automatisch en Donker.
- Vernieuwde Cockpit met duidelijke kaarten voor de ochtend- en avondrit naast elkaar, inclusief temperatuur, regen, windstoten en klikbare vertrektips.
- Snelle wisselknop in de bovenbalk om vertrek en bestemming vanaf elk scherm om te draaien.
- Ingebouwde changelog onder *Uitleg* en een directe snelknop onder *Instellingen*.

### Gewijzigd
- Uitlegpagina volledig vernieuwd met actuele beschrijvingen van het puntensysteem, kledingadvies en databronnen.
- Snelheidsverbeteringen bij het opstarten en het ophalen van weer-, route- en brandstofgegevens.
- Vormgeving en contrast van beide thema’s verder verfijnd.

### Opgelost
- Randen van knoppenbalken worden op smallere schermen niet langer afgesneden.
- Verouderde verwijzingen opgeruimd.

### Verwijderd
- Overbodige thema’s, zware lettertypebundels en dubbele knoppen verwijderd voor een lichtere en rustigere app.

---

## [0.0.5-alpha] — 2026-12-01

*Alpha-testfase.*

### Toegevoegd
- Volledige Engelse vertaling naast Nederlands, direct te wisselen onder *Instellingen*.

### Gewijzigd
- Externe bibliotheken verwijderd en vervangen door lichtere, vloeiendere animaties.
- Algemene verbeteringen onder de motorkap voor snellere weergave, betere privacy en toetsenbordbediening.

### Opgelost
- Dubbele startanimaties bij het openen en wisselen van schermen opgelost.
- Kleine weergavefouten bij kaarten en uitlijning in de bovenbalk opgelost.

---

## [0.0.4-alpha] — 2026-11-19

*Alpha-testfase.*

### Toegevoegd
- Volwaardig tabblad *Uitleg* met zoekbalk, categoriefilters, actuele score-opbouw en status van databronnen.
- Nieuw Grip-logo en live weerstatus (temperatuur en advies) direct in het browsertabblad.

### Gewijzigd
- Weer-, route- en brandstofgegevens worden slimmer bewaard zodat de app sneller laadt.
- Aanpassingen aan kleding, voorkeuren of vertrektijden werken de ritscore nu direct bij zonder opnieuw te laden.
- Naamgeving overal gelijkgetrokken naar **Grip - Ride Or Die**.

---

## [0.0.3-alpha] — 2026-11-19

*Alpha-testfase.*

### Toegevoegd
- Tabblad *Kledingkast* om eigen motorjassen, broeken, handschoenen en laarzen (regulier of waterdicht) per seizoen bij te houden.
- Instelbare seizoensgrenzen, extra lagen, startpresets en een overzicht van je kledingdekking.
- Aparte regentolerantie voor de ochtend- en avondrit onder *Profielen*.

### Gewijzigd
- Interactieve brandstofgrafiek met betere leesbaarheid en duidelijke prijstrends.
- Overzichtelijkere kaarten op de Cockpit voor kledingadvies, actueel weer en brandstofprijs.

---

## [0.0.2-alpha] — 2026-11-18

*Alpha-testfase.*

### Toegevoegd
- Complete web-app die direct in de browser werkt zonder installatie of account.
- Routeanalyse per kwartier langs je woon-werktraject inclusief zijwind, laagstaande zon en uitwijktijden.
- Actueel weer, uurlijkse trend en 7-daagse vooruitblik op basis van KNMI-weerdata, inclusief stadzoeker en GPS.
- Brandstofvergelijker op basis van Nederlandse pompprijzen voor motor versus auto.
- Lokale profielen met back-upfunctie, licht/donker thema en schermvullende Stuurmodus.

---

## [0.0.1-alpha] — 2026-11-18

*Alpha-testfase.*

### Toegevoegd
- Eerste opzet van het motorweer-advies (*Ride On*, *Opletten*, *Die Hard Only*) en de bijbehorende rekenregels.
