# Phase 1 starten – Katalog

Phase 0 von Claudia ist fertig. Starte jetzt **Phase 1 (Katalog)**.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, Gerätezugriff nur über `src/platform/`, neue externe Hosts nur mit CSP-Änderung.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
- Lies aktuelle Doku nach, statt zu raten.
- Die Nutzerin ist keine Technik-Nutzerin: klare deutsche Texte, Leer-Zustände mit nächster Aktion, nichts, was sie selbst einrichten muss.

Schwerpunkte dieser Phase:
- **Freistell-Vergleich (Schritt 1.6):** In `testdata/` liegen echte Fotos (flach auf Parkett, am Bügel vor weißer Wand). Vergleiche `@imgly/background-removal` und transformers.js mit BiRefNet (bzw. BiRefNet_lite), RMBG nur als Referenz. Kriterien: Kantenqualität, Muster/Logos unverfälscht, Bügel mit freigestellt ja/nein, Ladezeit, Modellgröße, Lizenz (verifizieren!). Lege die Ergebnisbilder nebeneinander in `docs/freistellen-vergleich/` ab, zeig sie mir und entscheide dann. Wenn `testdata/` leer ist, frag mich, bevor du ohne Fotos entscheidest.
- WebGPU bevorzugen, WASM-Fallback. Modelldateien per Runtime-Cache, damit das Freistellen danach offline läuft. Fortschritt beim ersten Modell-Download sichtbar machen.
- **OpenRouter (Schritt 1.7/1.8):** Lies vorher https://openrouter.ai/docs zu Structured Outputs (`response_format` mit `json_schema`), Bild-Inputs, Modellliste und Kostenangabe in der Antwort. Erzeuge das JSON-Schema aus denselben Enums, die auch die App nutzt. Wähle Default-Modelle aus der aktuellen Modellliste und schlag sie mir mit Preis pro Klassifizierung vor.
- Job-Queue muss App-Schließen und Offline überstehen; teste das ausdrücklich.
- Prüf-Screen und Katalog sind die Screens, die die Nutzerin am häufigsten sieht: schnell, ruhig, Freisteller auf leicht getöntem Grund mit weichem Schatten.
- Backup-Round-Trip (Export → Import → gleiche Daten) als Test.

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy (Chrome), als Datei `docs/checkliste-phase-1.md` und im Chat.
2. Wie ich den Stand aufs Handy bekomme: per USB mit `adb reverse` (`npm run build && npm run preview`, dann am Handy `http://localhost:4173`) für Installation und Offline-Test, oder schnell im WLAN mit `npm run dev -- --host`.
3. Was offen geblieben ist oder bewusst verschoben wurde.
