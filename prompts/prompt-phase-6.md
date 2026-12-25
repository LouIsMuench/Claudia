# Phase 6 starten – Gürtel, Farbtyp, Claudia anpassen

Starte jetzt **Phase 6** von Claudia. Lies zuerst `CLAUDE.md`, `SPEC.md` (Abschnitt 0, 4, 6.2, 7.1, 8) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise:
- Schritte einzeln abarbeiten. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md`, Git-Commit mit klarer englischer Message.
- `src/engine/` nur testgetrieben ändern (Test erst rot, dann grün). Zahlen nur in `src/engine/weights.ts`. Die Engine bleibt rein: Profil, Regler und Zeit kommen als Parameter.
- Modell-IDs nie hart codieren. OpenRouter-Doku lesen, bevor du den Vision-Call (6.6) oder das Antwortschema (6.11) änderst.
- Die Annahmen oben in Phase 6 prüfen; Abweichungen und Entscheidungen in SPEC 0 eintragen.
- Kosten: Die Farbtyp-Analyse schickt das Avatar-Foto an OpenRouter, also nur auf ausdrücklichen Tipp und mit Hinweis. Echte Anproben (6.4) nur nach meiner Freigabe.

Schwerpunkte:
- **Gürtel (6.1–6.4):** Am Unterteil „Mit Gürtel tragbar“. Die Engine legt wie beim Layer den passendsten Gürtel dazu (Farbe zu den Schuhen oder neutral, Formalität), ohne neuen Score-Faktor. Bestehende Scores dürfen sich ohne Gürtel nicht ändern. Durchziehen wie beim Layer (Commits `fadafc0`, `40656e0`, `fad3db9` als Vorlage): Outfit-Karte, Kombinieren, Heute, Lookbook, Chat, Anprobe.
- **Farbtyp (6.5–6.8):** Merkmale aus dem Avatar-Foto als Vorschlag, den die Nutzerin bestätigt oder ändert. Die Palette pro Farbtyp ist lokal. Wirkung im Chat und in der Engine, beides einzeln abschaltbar; abgeschaltet verhält sich alles exakt wie vorher.
- **Claudia anpassen (6.9–6.12):** Die festen Prompts bleiben unverändert. Claudia schlägt Merkzettel-Notizen und Regler-Änderungen vor; die Nutzerin bestätigt jede einzeln. Regler nur aus einer Whitelist, begrenzt und normiert. Alles ist sichtbar, löschbar und zurücksetzbar. Texte in klarem Deutsch, keine Zahlen.
