# Gemini / Agent-instructies — Grip - Ride Or Die

Volg onderstaande regels **verplicht** bij elke wijziging aan deze applicatie, tenzij de gebruiker expliciet anders vraagt.

## 1. Altijd Semantic Versioning (SemVer 2.0.0) toepassen

Elke wijziging aan de app krijgt een nieuw versienummer volgens [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH[-prerelease]`):

- **Bètafase (`releaseStage: 'beta'`):** behoud het `-beta`-suffix zolang de app in bèta is (ga pas naar `1.0.0` wanneer de gebruiker expliciet om de stabiele release vraagt).
  - **`PATCH`** (bijv. `0.1.0-beta` → `0.1.1-beta`): bugfixes, CSS-/layout-correcties, tekstuele aanpassingen, refactoring zonder nieuwe functionaliteit, en documentatie- of configuratie-updates.
  - **`MINOR`** (bijv. `0.1.1-beta` → `0.2.0-beta`): nieuwe functionaliteiten, nieuwe instellingen of UI-onderdelen zonder brekende wijzigingen.
  - **`MAJOR`** (bijv. `1.0.0`, daarna `2.0.0`): eerste stabiele productierelease of brekende wijzigingen (zoals opslag- of back-upwijzigingen zonder backwards compatibility).
- Werk het nieuwe versienummer altijd bij op alle plekken waar het centraal staat:
  1. `APP_META.version` (en zo nodig `releaseStage`) in `js/config.js`
  2. De statische startbadge `#guide-version-badge` in `index.html`
  3. De actuele versievermeldingen in `README.md` (intro en module-overzicht bij `js/config.js`)

## 2. Altijd de changelog bijwerken (dubbel synchroon)

Werk bij elke wijziging **beide** changelog-bestanden direct bij onder het nieuwe SemVer-versienummer en de datum van vandaag (`YYYY-MM-DD`):

1. **`CHANGELOG.md`** — volg [Keep a Changelog 1.1.0](https://keepachangelog.com/) met een eigen release-sectie `## [X.Y.Z-beta] — YYYY-MM-DD` en de relevante gestandaardiseerde subkoppen (`### Toegevoegd`, `### Gewijzigd`, `### Verouderd`, `### Opgelost`, `### Verwijderd`, `### Beveiliging`). Laat afgeronde wijzigingen niet ongereleased onder `[Unreleased]` achter.
2. **`js/changelog-data.js`** — voeg bovenaan `RELEASES` het bijbehorende release-object toe met `version`, `date`, `stage` en zowel Nederlandse (`nl`) als Engelse (`en`) vertalingen (`title`, `summary` en de relevante lijsten uit `CHANGE_TYPES`), zodat **Uitleg → Changelog en versies** in de app altijd synchroon en `file://`-compatibel blijft.
3. **Gestandaardiseerde labelkleuren (`CHANGE_TYPES` in `js/changelog-data.js`):** gebruik altijd deze vaste indeling op basis van Keep a Changelog 1.1.0 × het Grip-verkeerslichtpalet:
   - **Groen (`green`):** `added` (`+` · *Toegevoegd* / *Added*) — nieuwe functies en uitbreidingen.
   - **Oranje (`orange`):** `changed` (`~` · *Gewijzigd* / *Changed*) en `deprecated` (`!` · *Verouderd* / *Deprecated*) — aanpassingen of uitfaseringen van bestaande functionaliteit.
   - **Rood (`red`):** `fixed` (`✓` · *Opgelost* / *Fixed*), `removed` (`−` · *Verwijderd* / *Removed*) en `security` (`⚑` · *Beveiliging* / *Security*) — bugfixes, verwijderingen en beveiligingsaanpassingen.
4. **Schrijfstijl voor eindgebruikers (verplicht):**
   - Schrijf elk changelog-punt vanuit het perspectief van de eindgebruiker (motorrijder), niet vanuit de ontwikkelaar.
   - **Geen technisch jargon:** vermeld geen bestandsnamen (`css/styles.css`, `js/...`), functienamen, CSS-eigenschappen (`overflow-x`, `minmax`), interne variabelen, schema-versies of API-parameters.
   - **Compact en scanbaar:** houd ieder punt bij voorkeur op één korte, concrete zin.
   - **Groepeer technische wijzigingen:** vat refactoring, caching, CSS-fixes of achter-de-schermen-werk samen in heldere taal, bijvoorbeeld:
     - *Wel:* `"Horizontaal verspringen van de pagina opgelost op mobiel en desktop."`
     - *Niet:* `"overflow-x: clip en minmax(0, 1fr) toegevoegd in css/styles.css."`
     - *Wel:* `"Snelheidsverbeteringen bij het ophalen van weer-, route- en brandstofgegevens."`
     - *Niet:* `"Uniforme CacheStore met Float64Array epoch-timestamps en niet-blokkerende CBS-fetch."`
     - *Wel:* `"Algemene verbeteringen onder de motorkap voor betrouwbaarheid en onderhoud."`

## 3. Altijd iedere change committen in Git

- **Commit altijd iedere afgeronde wijziging in Git** voordat je de taak afrondt. Laat geen ongecommitte wijzigingen achter in de working tree.
- Neem de SemVer-versie-update, `CHANGELOG.md` en `js/changelog-data.js` altijd mee in de commit (of een direct aansluitende release-commit binnen dezelfde taak).
- Gebruik heldere [Conventional Commits](https://www.conventionalcommits.org/)-berichten (bijv. `feat(ui): ...`, `fix(css): ...`, `docs(release): ...`, `chore(...): ...`) en vermeld het nieuwe SemVer-versienummer.
- Controleer na het committen met `git status` dat de working tree schoon is.
- Voer alleen `git push` uit als de gebruiker daar expliciet om vraagt.

## Projectconventies

- **Serverloos & `file://`-safe:** geen build-stap, bundlers of ES-module imports die falen op `file://`; gebruik classic scripts en IIFE-modules op `window.GRIP`.
- **Tweetalig (NL / EN):** houd zichtbare UI-teksten en changelog-entries gesynchroniseerd voor zowel Nederlands (`nl`) als Engels (`en`) via `js/i18n.js` en `js/changelog-data.js`.
