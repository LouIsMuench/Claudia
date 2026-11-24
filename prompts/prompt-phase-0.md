# Phase 0 starten – Grundgerüst

Wir bauen Claudia, die Kleiderschrank-PWA aus `SPEC.md`. Starte jetzt **Phase 0 (Grundgerüst)**.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, Gerätezugriff nur über `src/platform/`, neue externe Hosts nur mit CSP-Änderung.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
- Lies aktuelle Doku nach, statt zu raten.
- Die Nutzerin ist keine Technik-Nutzerin: klare deutsche Texte, Leer-Zustände mit nächster Aktion, nichts, was sie selbst einrichten muss.

Schwerpunkte dieser Phase:
- Schlage vor dem Setup kurz die konkreten Paketversionen vor (aktuelle stabile Versionen von Vite, React, Tailwind v4, vite-plugin-pwa, Dexie) und prüfe die Doku von vite-plugin-pwa und Tailwind v4 für das aktuelle Setup.
- Die App-Shell soll sich schon wie eine App anfühlen: Bottom-Navigation mit 5 Tabs, große Touch-Flächen, hell/dunkel nach Systemeinstellung, Claudia-Icon/-Avatar als kleines wiedererkennbares Element.
- Dexie-Schema v1 enthält schon alle Tabellen aus dem Datenmodell, mit Repository-Tests über fake-indexeddb.
- Prüfe am Ende, dass der Produktions-Build offline lädt und installierbar ist (Lighthouse oder DevTools).

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy (Chrome), als Datei `docs/checkliste-phase-0.md` und im Chat.
2. Wie ich den Stand aufs Handy bekomme: per USB mit `adb reverse` (`npm run build && npm run preview`, dann am Handy `http://localhost:4173`) für Installation und Offline-Test, oder schnell im WLAN mit `npm run dev -- --host`.
3. Was offen geblieben ist oder bewusst verschoben wurde.
