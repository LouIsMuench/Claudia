# Claudia – Projektkonventionen

Kleiderschrank- und Outfit-PWA, local-first. Vollständige Spezifikation: `SPEC.md`. Phasenplan: `PLAN.md`.

## Stack

Vite · React 19 · TypeScript 7 (strict) · oxlint · Tailwind CSS v4 · react-router · vite-plugin-pwa (Workbox) · Dexie 4 + dexie-react-hooks · motion (Drag-Gesten) · JSZip · Vitest (+ fake-indexeddb)

## Befehle

```
npm run dev          # Dev-Server (localhost:5173)
npm run dev -- --host  # im WLAN (ohne Service Worker, siehe SPEC 0)
npm run build        # Typecheck + Produktions-Build
npm run preview      # Build lokal ausliefern (mit Service Worker)
npm run check        # Gate vor jedem Commit: Typecheck + Lint + Vitest
npm test             # Vitest einmalig
npm run test:watch   # Vitest im Watch-Modus
npm run lint         # oxlint
```

Handy per USB: `adb reverse tcp:5173 tcp:5173` (bzw. `4173` für preview), dann am Handy `http://localhost:5173`.

## Ordnerstruktur

```
src/
  app/          # App-Shell, Router, Bottom-Navigation, Layout
  features/     # ein Ordner pro Feature: today/, wardrobe/, combine/, chat/, lookbook/, shopcheck/, tryon/, settings/, backup/, onboarding/
  engine/       # Kombinier-Logik: reine TS-Funktionen, keine React-/DB-Imports
  db/           # Dexie-Schema, Repositories, Migrationen
  pipeline/     # Foto-Pipeline: Resize, Freistellen (Worker), Zuschnitt, Job-Queue
  platform/     # Gerätezugriff hinter Schnittstellen: Foto aufnehmen, Key-Speicher, persist(); heute nur PWA-Implementierung
  services/     # externe APIs: openrouter/, weather/; crypto/ für den API-Key
  ui/           # wiederverwendbare Komponenten (Chip, Sheet, OutfitCard, ClaudiaAvatar …)
  lib/          # kleine Helfer (Farben, Datum, Labels)
  types/        # gemeinsame Domänentypen
tests/          # nur übergreifende Tests; Unit-Tests liegen neben dem Code als *.test.ts
testdata/       # Testfotos (nicht ins Backup, nicht in den Build)
```

## Regeln

- **Modell-IDs nie hart codieren.** Sie kommen aus den Einstellungen; Defaults stehen an genau einer Stelle (`src/services/openrouter/defaults.ts`).
- **Kombinier-Logik (`src/engine/`) nur mit Tests ändern.** Jede Verhaltensänderung bekommt einen Test, der vorher rot und danach grün ist. Default-Gewichte, Grenzen und Paletten nur in `src/engine/weights.ts`; welche Regler die Nutzerin verstellen darf, nur in `src/engine/tuning.ts` (`KNOBS`). Ihre Anpassungen liegen als Multiplikatoren in der Einstellung `tuning` und kommen als Parameter in die Engine.
- `src/engine/` bleibt rein: keine Imports aus React, Dexie, `fetch` oder `Date.now()` – Zeit und Daten werden als Parameter übergeben.
- **API-Key nie loggen, nie im Klartext speichern, nie exportieren.**
- Externe Aufrufe nur an OpenRouter, Open-Meteo und den Host der Segmentierungsmodelle. Neue Hosts nur zusammen mit der CSP (`src/csp.ts`) und deren Test ändern.
- Features greifen auf Kamera, Key-Speicher und `navigator.storage` nur über `src/platform/` zu.
- Die Nutzerin ist keine Technik-Nutzerin: nichts, was sie selbst installieren oder konfigurieren muss (außer API-Key im Onboarding). Fehlermeldungen in klarem Deutsch mit nächster Aktion.
- Vor API-Integrationen die aktuelle Doku lesen (OpenRouter, Open-Meteo, Freistell-Bibliothek, vite-plugin-pwa), nicht aus dem Gedächtnis.
- UI-Texte Deutsch (Du-Form), Code, Bezeichner und Commit-Messages Englisch.
- Enum-Werte ASCII (`gebluemt`, `fruehling`); Anzeige-Labels mit Umlauten in `src/lib/labels.ts`.
- Datenlayer-Änderungen am Dexie-Schema immer als neue Schema-Version mit Upgrade-Funktion, nie bestehende Versionen ändern.
- Teure Aktionen (Bildgenerierung) nur nach Kostenanzeige und Bestätigung.

## Code-Stil

- Funktionskomponenten + Hooks, keine Klassen. Benannte Exporte.
- Keine `any`; unbekannte API-Antworten als `unknown` annehmen und validieren.
- Kleine Dateien, ein Feature pro Ordner. Kein globaler State-Manager: persistente Daten über `useLiveQuery`, flüchtiger UI-State in React.
- Tailwind-Klassen direkt im JSX; Design-Tokens (Farben, Radien, Schatten) als CSS-Variablen im Theme, hell und dunkel.
- Touch-Ziele mindestens 44 × 44 px.

## Arbeitsweise

- Kleine Schritte laut `PLAN.md`. Nach jedem Schritt: `npm run check` und `npm run build` grün, dann Git-Commit mit klarer Message.
- Nach jeder Phase: Test-Checkliste fürs Android-Handy.
- Architekturentscheidungen mit Tragweite: Optionen nennen, dann entscheiden oder fragen; Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
