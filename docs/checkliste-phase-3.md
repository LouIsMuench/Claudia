# Handy-Checkliste Phase 3 – Claudia fragen + Shop-Check

> **Stand 2026-11-24:** Freistellen (1.6) fehlt noch, Fotos erscheinen mit Hintergrund. Echte Antworten von Claudia wurden am PC noch nicht getestet (kein Key, siehe PLAN 3.2b) – die ersten Fragen am Handy sind also der erste echte Test. Jede Frage kostet grob 0,5–2 Cent, ein Shop-Check ≈ 0,04 Cent.

**Installation und Offline-Test:** `npm run build && npm run preview`, Handy per USB, `adb reverse tcp:4173 tcp:4173`, am Handy in Chrome `http://localhost:4173`.
**Schnell im WLAN:** `npm run dev -- --host`, am Handy `http://<PC-IP>:5173` (ohne Installation/Offline). **Beispielschrank:** nur im Dev-Server unter Mehr → Einstellungen.

## Claudia fragen
- [ ] Ohne Teile im Schrank: Hinweis mit „Zum Schrank“.
- [ ] Leerer Chat: Begrüßung mit drei Beispielfragen; Antippen schickt die Frage ab.
- [ ] Ohne API-Key: Meldung „brauche deinen API-Key“ mit Link zu den Einstellungen, die Frage steht wieder im Eingabefeld.
- [ ] Mit Key: „Claudia überlegt …“, dann eine kurze Antwort (2–4 Sätze, Deutsch, locker) und 1–3 Outfit-Karten.
- [ ] Die Karten zeigen nur Teile aus deinem Schrank; der Text nennt Teile beim Namen, nie mit Code/ID.
- [ ] Frage nach etwas, das es nicht gibt (z. B. „Soll ich meine rote Lederjacke anziehen?“) → Claudia sagt ehrlich, dass sie die nicht kennt.
- [ ] Anlass-Chip wählen (z. B. „Date“) und „Was ziehe ich an?“ → Vorschlag passt zum Anlass; bei Regen/Kälte passt er zum Wetter.
- [ ] Nachfrage („Und etwas Lockereres?“) → Claudia versteht den Bezug zur vorigen Antwort.
- [ ] „Heute an“ unter einer Karte → Hinweis; im Schrank zählt das Teil als getragen.
- [ ] ☆ → „Im Lookbook gespeichert“, das Outfit steht im Lookbook.
- [ ] App schließen und neu öffnen → Verlauf ist noch da.
- [ ] „Verlauf löschen“ → Rückfrage → „Löschen“ → leerer Chat mit Begrüßung.
- [ ] Ein Teil aus einer Antwort im Schrank löschen → die alte Karte zeigt „Ein Teil nicht mehr im Schrank“, nichts stürzt ab.
- [ ] Flugmodus an, Frage senden → „Du bist gerade offline …“, Frage bleibt im Eingabefeld.
- [ ] Eingabefeld bleibt über der Navigation sichtbar, auch wenn die Tastatur offen ist.
- [ ] Mehr → Einstellungen: Kostenzähler ist nach ein paar Fragen gestiegen.

## Shop-Check (Mehr → Shop-Check)
- [ ] Startseite erklärt kurz, was passiert; „Foto aufnehmen“ öffnet die Kamera, „Aus Galerie“ die Galerie.
- [ ] Ohne Key: Meldung mit Link zu den Einstellungen.
- [ ] Mit Key: Zwischenschritte („Foto wird vorbereitet …“, „Ich schaue mir das Teil an …“), dann das Ergebnis.
- [ ] Ergebnis: Bild, erkannte Art und Farbe, Claudias Fazit mit Anzahl guter Outfits, die besten bis zu 5 Outfits als Karten (das neue Teil ist drin).
- [ ] Ein Teil, das es ähnlich schon gibt (gleiche Art/Farbe) → „Ähnliches im Schrank“ mit Bildern, Antippen öffnet das Teil.
- [ ] Ein schrilles Teil, das zu nichts passt → ehrliches Fazit („kaum ein stimmiges Outfit“).
- [ ] Jacke oder Tasche → Hinweis, dass Claudia die noch nicht in Outfits durchrechnet.
- [ ] **Nichts gespeichert:** Nach dem Check zurück in den Schrank → das Teil ist **nicht** da.
- [ ] „Gekauft – in den Schrank übernehmen“ → Detailseite des neuen Teils, Tags lassen sich korrigieren; im Schrank ist es jetzt da.
- [ ] „Nächstes Teil“ startet direkt das nächste Foto.
- [ ] Flugmodus an → „Du bist gerade offline …“.
