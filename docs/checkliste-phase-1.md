# Handy-Checkliste Phase 1 – Katalog (vorläufig)

> **Stand 2026-11-26:** Freistellen (1.6, Modell ormbg) ist drin. Der Radierer (1.13) fehlt noch; der Bügelhaken bleibt vorerst im Freisteller.

Vorbereitung am PC: `npm run build && npm run preview`, Handy per USB, `adb reverse tcp:4173 tcp:4173`, am Handy in Chrome `http://localhost:4173`.

## Erster Start
- [ ] Begrüßung „Hallo, ich bin Claudia!“ erscheint.
- [ ] Falschen Key eingeben → verständliche Meldung, nichts gespeichert.
- [ ] Echten OpenRouter-Key eingeben → „Gespeichert“ mit Hinweis zum Ausgabenlimit bzw. Restbetrag.
- [ ] (Alternativ) „Später einrichten“ → App öffnet sich normal.

## Fotos hinzufügen
- [ ] Schrank → „Foto aufnehmen“ öffnet die Kamera; Foto wird übernommen, Karte „1 Foto in Arbeit“ erscheint.
- [ ] „Aus Galerie“ → mehrere Fotos auf einmal wählen; alle erscheinen in der Fortschrittsanzeige.
- [ ] Hochkant-Foto ist im Prüf-Screen richtig herum.
- [ ] Ohne Key: Hinweis „Zum Erkennen brauche ich deinen API-Key …“; nach Eingabe des Keys geht es von selbst weiter.

## Warteschlange übersteht Schließen und Offline
- [ ] 3–4 Fotos hinzufügen, App sofort komplett schließen (aus „Zuletzt verwendet“ wischen), wieder öffnen → Fotos laufen weiter, keins fehlt.
- [ ] Flugmodus an, Fotos hinzufügen → sie warten mit Hinweis „Keine Internetverbindung …“. Flugmodus aus → sie werden ohne Zutun analysiert.
- [ ] Flugmodus **während** der Analyse einschalten → kein Absturz, Hinweis erscheint; nach dem Ausschalten geht es weiter (ggf. App kurz in den Hintergrund und zurück).

## Prüf-Screen
- [ ] „Jetzt prüfen“ → großes Bild auf getöntem Grund, darunter alle Tags als Chips.
- [ ] Kategorie über „Ändern …“ wechseln, Farbe entfernen/hinzufügen, Anlässe an/aus.
- [ ] „Passt – weiter“ springt zum nächsten Foto, ohne zurück in den Schrank.
- [ ] „Verwerfen“ entfernt das Foto.
- [ ] Erkennung plausibel? (Kategorie, Hauptfarbe, Anlässe, Wärme/Schick) – Auffälligkeiten notieren.
- [ ] Freisteller sauber: Kanten (Strick, Fleece), Muster/Logos; Wand, Regal, Wäscheständer weg. Bügelhaken bleibt (notieren, ob er stört).
- [ ] Dunkles Teil an weißer Wand und helles Teil auf Parkett: Teil vollständig, kein Hintergrund-Rest.

## Freistellen (1.6)
- [ ] Allererstes Foto im WLAN: Im Job-Status erscheint „Beim ersten Mal lade ich die Freistell-Hilfe herunter … %“, zählt bis 100 und verschwindet. Dauer notieren.
- [ ] Zweites Foto: kein Download-Hinweis mehr, Freistellen dauert nur wenige Sekunden. Dauer notieren.
- [ ] Am PC in `chrome://inspect` → Konsole des Handys: Steht dort „WebGPU failed, falling back to WASM“? (Dann läuft es auf WASM – Dauer pro Foto notieren.)
- [ ] App schließen, Flugmodus, neues Foto → wird trotzdem freigestellt (Analyse wartet dann aufs Netz).
- [ ] Allererstes Foto im Flugmodus (frische Installation) → verständlicher Hinweis mit „Erneut versuchen“, nach Flugmodus aus klappt es.
- [ ] Shop-Check beim allerersten Mal zeigt ebenfalls den Download-Fortschritt.

## Katalog
- [ ] Raster ruhig und schnell, auch beim Scrollen.
- [ ] Slot-Chips (Oberteil, Unterteil, …) und Kategorie-Chips filtern.
- [ ] „Filter“: Anlass, Farbe, Jahreszeit, Stil, Lieblingsteile, „Lange nicht getragen“, Archiv.
- [ ] Teil öffnen und mit ← zurück → Filter ist noch gesetzt.

## Item-Detail
- [ ] Herz markiert Lieblingsteil (auch im Raster sichtbar).
- [ ] „Heute getragen“ → „1× getragen, zuletzt am …“, Button zeigt ✓.
- [ ] Tags ändern bleibt nach Neustart erhalten; Material/Marke tippen.
- [ ] Archivieren → verschwindet aus dem Schrank, im Filter „Archiv“ sichtbar, „Zurück in den Schrank“ geht.
- [ ] Löschen fragt nach und entfernt das Teil.

## Einstellungen & Kosten
- [ ] Mehr → Einstellungen: Key-Status, drei Modell-Felder mit Vorschlagsliste, „≈ … Cent pro Teil“.
- [ ] Nach ein paar Fotos: „Kosten diesen Monat“ steigt (Vergleich mit openrouter.ai → Activity).

## Sichern
- [ ] Mehr → Sichern → „Sicherung speichern“ → ZIP liegt in Downloads.
- [ ] Ein Teil löschen, dann „Sicherung auswählen“ → Nachfrage → „Ersetzen“ → Teil ist wieder da, mit Fotos.
- [ ] API-Key ist nach dem Wiederherstellen noch gespeichert (wird nicht mitgesichert, aber auch nicht gelöscht).

## Installation & Offline
- [ ] Installierte App öffnen im Flugmodus → Schrank, Filter und Details funktionieren.
