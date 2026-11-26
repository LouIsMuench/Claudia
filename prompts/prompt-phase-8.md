# Phase 8 starten – Figur & Stil, Inspos, Trends

Starte jetzt **Phase 8** von Claudia. Lies zuerst `CLAUDE.md`, `SPEC.md` (Abschnitt 0, vor allem „Phase 6“ und „Phase 8 – Planung“, sowie Abschnitt 4 und 7) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise:
- Schritte einzeln abarbeiten, in der Reihenfolge von `PLAN.md`. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md`, Git-Commit mit klarer englischer Message.
- `src/engine/` bleibt in dieser Phase **unverändert**. Muss sie doch angepasst werden, dann nur testgetrieben und mit Begründung in SPEC 0.
- Keine neue Dexie-Version, solange kein neues Feld indiziert ist. Neue Einstellungen gehen ins Backup (Round-Trip-Test) und werden beim Lesen geprüft, denn Speicher und Backup gelten als nicht vertrauenswürdig.
- Modell-IDs nie hart codieren. **Vor 8.7 und 8.8 die aktuelle OpenRouter-Doku lesen** (Bild-Input, Websuche, Preis, Quellen, Zusammenspiel mit Structured Outputs), nicht aus dem Gedächtnis. Antworten als `unknown` validieren.
- Externe Aufrufe nur an OpenRouter. Die Websuche läuft über OpenRouter, die CSP bleibt gleich. Quellen-Links öffnen extern wie die `suchen`-Knöpfe.
- Den Systemprompt (`features/chat/systemPrompt.md`) gezielt erweitern und die bestehenden Regeln nicht umformulieren. Die Regel zu Körper und Aussehen wird nur so präzisiert, wie SPEC 0 Phase 8 es sagt.
- Texte in klarem, freundlichem Deutsch (Du-Form). Figur-Labels neutral, nie wertend. Touch-Ziele ≥ 44 px.
- Kosten: „Schnitte nachtragen“ und Trends nur nach Kostenanzeige und Tipp. Echte API-Aufrufe in Tests (8.9) nur nach meiner Freigabe.

Schwerpunkte:
- **Kamera (8.1):** erst nachstellen, dann die Ursache an der gemeinsamen Stelle beheben. Lässt es sich nicht nachstellen, mich mit den drei Fragen aus dem Plan fragen, statt zu raten.
- **Wetter (8.2):** eine Regel im Systemprompt, sonst nichts.
- **Figur & Stil (8.3–8.6):** zuerst die Schnitt-Beschreibung pro Teil (Erkennung + Nachtragen), dann die Profile „Figur & Maße“ und „Mein Stil“ als Einstellungen mit eigenen Seiten unter Mehr. Stil kommt als überspringbare Onboarding-Station dazu. Beides geht als Block in den Chat-Kontext; Figur nur mit Schalter. Ohne Profil verhält sich alles exakt wie vorher (Test).
- **Inspo (8.7):** im vorhandenen Foto-Menü des Chats, ein Aufruf mit Bild ans Chat-Modell. Die Antwort nutzt die vorhandenen Karten und Such-Knöpfe. Ohne Bild-fähiges Chat-Modell kommt ein klarer Hinweis.
- **Trends (8.8):** Knopf mit Kostenhinweis, Websuche über OpenRouter, Trends bezogen auf ihren Schrank und Stil, Quellen als Links.
- Am Ende: Handy-Checkliste `docs/checkliste-phase-8.md` (Kamera in APK und PWA, Onboarding-Station, Figur-Seite, Inspo, Trends, Kosten im Monatszähler).
