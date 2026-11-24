# Phase 3 starten – Claudia fragen + Shop-Check

Phase 2 von Claudia ist fertig. Starte jetzt **Phase 3 (Claudia fragen + Shop-Check)**.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, Gerätezugriff nur über `src/platform/`, neue externe Hosts nur mit CSP-Änderung.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen.
- Lies aktuelle Doku nach, statt zu raten.
- Die Nutzerin ist keine Technik-Nutzerin: klare deutsche Texte, Leer-Zustände mit nächster Aktion, nichts, was sie selbst einrichten muss.

Schwerpunkte dieser Phase:
- Lies die aktuelle OpenRouter-Doku zu Structured Outputs bzw. Tool-Calls für Chat-Antworten mit Text + Outfit-IDs.
- Kontext-Builder als reine, getestete Funktion. Der Katalog hat unter 100 Teile, also immer komplett, aber kompakt (kurze Schlüssel, keine Bilder).
- Item-IDs aus der Antwort gegen den Katalog prüfen; unbekannte verwerfen. Claudia erfindet keine Teile und sagt, wenn etwas fehlt.
- Persona: freundlich, locker, 2–4 Sätze, Deutsch, ehrlich. Schreib den Systemprompt als eigene Datei und zeig ihn mir, bevor du die UI baust.
- Teste mit den Beispielfragen aus `SPEC.md` 7.1 und zeig mir die Antworten.
- Shop-Check nutzt dieselbe Pipeline und dieselbe Engine; nichts landet im Katalog, bis "Gekauft" gedrückt wird.
- Fehlerfälle: kein Netz, kein Key, Limit erreicht – jeweils mit verständlicher Meldung.

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy (Chrome), als Datei `docs/checkliste-phase-3.md` und im Chat.
2. Wie ich den Stand aufs Handy bekomme: per USB mit `adb reverse` (`npm run build && npm run preview`, dann am Handy `http://localhost:4173`) für Installation und Offline-Test, oder schnell im WLAN mit `npm run dev -- --host`.
3. Was offen geblieben ist oder bewusst verschoben wurde.
