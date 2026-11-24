# Handy-Checkliste Phase 4 – Anprobe

> **Stand 2026-11-24:** Am PC lief die Anprobe nur mit einem Test-Bild statt echter Generierung (kein Geld ausgegeben). Die erste echte Anprobe am Handy ist also der erste echte Test. Eine Anprobe kostet mit dem Standardmodell ca. 3–5 Cent. Freistellen (1.6) fehlt noch: Die Teile gehen mit Hintergrund ans Modell, das kann das Ergebnis verschlechtern.

**Installation und Offline-Test:** `npm run build && npm run preview`, Handy per USB, `adb reverse tcp:4173 tcp:4173`, am Handy in Chrome `http://localhost:4173`.
**Schnell im WLAN:** `npm run dev -- --host`, am Handy `http://<PC-IP>:5173` (ohne Installation/Offline; „Foto aufnehmen“ klappt trotzdem).

## Avatar (Mehr → Anprobe-Avatar)
- [ ] Ohne Avatar: graue Figur, Text „Für die Anprobe brauche ich ein Ganzkörperfoto …“, Tipps sichtbar, Hinweis, dass das Foto nur bei einer Anprobe an OpenRouter geht.
- [ ] „Foto aufnehmen“ öffnet die Kamera, „Aus Galerie“ die Galerie; danach steht dein Foto groß da (aufrecht, nicht gedreht).
- [ ] „Neues Foto“ ersetzt das alte.
- [ ] „Foto löschen, neutrale Figur nehmen“ → Figur, Text „Ich nutze gerade eine neutrale Figur …“.

## Anprobe starten
- [ ] Heute: 👗 neben ☆ öffnet die Anprobe der obersten Karte.
- [ ] Kombinieren: 👗 neben ☆ öffnet die Anprobe der gewählten Kombination.
- [ ] Claudia (Chat): 👗 unter einer Outfit-Karte öffnet die Anprobe.
- [ ] Lookbook: 👗 unter einem Outfit öffnet die Anprobe.
- [ ] Ohne Avatar: „Erst brauche ich deinen Avatar“ mit Knopf „Avatar anlegen“; nach dem Anlegen mit ← zurück zur Anprobe.
- [ ] Ohne API-Key: Hinweis mit Link zu den Einstellungen, kein Anprobier-Knopf.
- [ ] Jacken-Chips („Ohne Jacke“ + deine Jacken/Mäntel) erscheinen nur, wenn du Jacken hast; standardmäßig ist „Ohne Jacke“ gewählt.
- [ ] Vor dem Start: „Ein Bild kostet ca. … Cent“ und der Knopf „Anprobieren (ca. … Cent)“ – erst der Tipp startet.

## Während und nach der Generierung
- [ ] Nach dem Tipp: „Ich ziehe dir das Outfit an … X s“ zählt hoch, Knopf „Abbrechen“.
- [ ] Während es läuft, in einen anderen Tab wechseln (z. B. Schrank) und stöbern → nach ~1 Minute zurück zur Anprobe: Das Bild ist da.
- [ ] Das Bild zeigt dich (bzw. die Figur) von Kopf bis Fuß in genau diesen Teilen: Farben, Muster, Logos stimmen; Gesicht und Figur sind deine.
- [ ] Unter dem Bild: „Dieses Bild hat … Cent gekostet.“ – Mehr → Einstellungen: Kostenzähler ist um diesen Betrag gestiegen.
- [ ] Dieselbe Anprobe noch einmal öffnen → das Bild kommt sofort, ohne neue Kosten.
- [ ] „Neu generieren“ → Kosten werden wieder angezeigt, „Zurück“ zeigt das alte Bild, „Anprobieren“ erzeugt ein neues.
- [ ] Während es läuft „Abbrechen“ → kein Fehler, altes Bild bzw. Outfit-Karte wieder da. Auf openrouter.ai → Activity schauen, ob der Abbruch trotzdem berechnet wurde.
- [ ] Mit Jacke anprobieren → eigenes Bild; „Ohne Jacke“ zeigt wieder das Bild ohne Jacke.
- [ ] Neues Avatar-Foto aufnehmen → dieselbe Anprobe ist nicht mehr fertig, sondern bietet den Start mit Kosten an.
- [ ] Lookbook: Ein gespeichertes Outfit, das du anprobiert hast, zeigt das Anprobe-Bild; Antippen öffnet die Anprobe.
- [ ] Flugmodus an, Anprobe öffnen → „Den Preis … kann ich gerade nicht abrufen“, Knopf ausgegraut.
- [ ] Mehr → Sichern: Backup erstellen und wieder einspielen → Avatar-Foto und Anprobe-Bilder sind noch da.
