# Phase 2 starten – Claudia kombiniert

Phase 1 (Katalog) von Claudia ist fertig. Starte jetzt **Phase 2 (Claudia kombiniert)**.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, Gerätezugriff nur über `src/platform/`, neue externe Hosts nur mit CSP-Änderung.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
- Lies aktuelle Doku nach, statt zu raten.
- Die Nutzerin ist keine Technik-Nutzerin: klare deutsche Texte, Leer-Zustände mit nächster Aktion, nichts, was sie selbst einrichten muss.

Schwerpunkte dieser Phase:
- **Scoring-Modell:** Bevor du die Engine baust, fasse das Modell aus `SPEC.md` (Abschnitt 0 und 6.2) in 5–10 Zeilen zusammen und nenne die Startgewichte. Dann testgetrieben: erst Tests rot, dann Code.
- Sonderregeln, die Tests brauchen: Schuhe Pflicht, sobald welche im Katalog sind; Hoodie-Bonus bei Alltag/Gemütlich/Uni (wenn casual passt); schwächere Wiederholungsstrafe für Hoodies; Jacken nicht gescort, nur Hinweiskarte; höchstens ein auffälliges Muster; Vielfalt im Stapel.
- Engine bleibt rein (keine Imports aus React/Dexie, Zeit als Parameter).
- **Open-Meteo:** Lies die aktuelle Doku für Forecast- und Geocoding-API. Wetter 1 h cachen; ohne Netz den letzten Stand mit Zeitangabe zeigen.
- Swipe-Stapel und Karussells müssen sich flüssig anfühlen (60 fps auf dem Handy), mit klarer Rückmeldung bei rechts/links/hoch. Prüfe Gesten im Browser-Pane mit mobiler Ansicht.
- Ein Testlauf mit einem Beispielkatalog (Seed-Daten, nur in Dev) hilft, die Vorschläge zu beurteilen; zeig mir 5 Beispiel-Stapel für verschiedene Wetter/Anlässe mit Begründungstexten.

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy (Chrome), als Datei `docs/checkliste-phase-2.md` und im Chat.
2. Wie ich den Stand aufs Handy bekomme: per USB mit `adb reverse` (`npm run build && npm run preview`, dann am Handy `http://localhost:4173`) für Installation und Offline-Test, oder schnell im WLAN mit `npm run dev -- --host`.
3. Was offen geblieben ist oder bewusst verschoben wurde.
