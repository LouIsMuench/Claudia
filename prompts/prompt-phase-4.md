# Phase 4 starten – Anprobe

Phase 3 von Claudia ist fertig. Starte jetzt **Phase 4 (Anprobe)**.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, Gerätezugriff nur über `src/platform/`, neue externe Hosts nur mit CSP-Änderung.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
- Lies aktuelle Doku nach, statt zu raten.
- Die Nutzerin ist keine Technik-Nutzerin: klare deutsche Texte, Leer-Zustände mit nächster Aktion, nichts, was sie selbst einrichten muss.

Schwerpunkte dieser Phase:
- Lies vorher die aktuelle OpenRouter-Doku zur Image API (`POST /api/v1/images` bzw. Bild-Output über Chat) und zu Bildmodellen (`output_modalities=image`). Schlag mir 2–3 geeignete Modelle mit Preis pro Bild vor, die mehrere Referenzbilder annehmen.
- Avatar-Aufnahme mit einfachen Tipps (Ganzkörper, neutrale Pose, gutes Licht); alternativ neutrale Platzhalter-Figur.
- Höchstens ~5 Bilder pro Anfrage, Jacken nur wenn ausdrücklich gewählt. Prompt laut `SPEC.md` 8, als eigene Datei.
- Kosten vorher anzeigen und bestätigen lassen; Kostenzähler aktualisieren. Cache nach Outfit + Avatar, "neu generieren" nur ausdrücklich.
- Timeout und Abbruch sauber behandeln (Generierung kann über eine Minute dauern); die App bleibt währenddessen bedienbar.
- Mach eine echte Test-Anprobe erst nach meiner Freigabe (kostet Geld).

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy (Chrome), als Datei `docs/checkliste-phase-4.md` und im Chat.
2. Wie ich den Stand aufs Handy bekomme: per USB mit `adb reverse` (`npm run build && npm run preview`, dann am Handy `http://localhost:4173`) für Installation und Offline-Test, oder schnell im WLAN mit `npm run dev -- --host`.
3. Was offen geblieben ist oder bewusst verschoben wurde.
