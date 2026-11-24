# Handy-Checkliste Phase 2 – Claudia kombiniert

> **Stand 2026-11-24:** Freistellen (1.6) fehlt noch. Echte Fotos erscheinen deshalb noch mit Hintergrund auf den Outfit-Karten. Zum Beurteilen der Vorschläge ist am Dev-Server ein **Beispielschrank** ladbar (siehe unten).

**Installation und Offline-Test:** `npm run build && npm run preview`, Handy per USB, `adb reverse tcp:4173 tcp:4173`, am Handy in Chrome `http://localhost:4173`.
**Beispielschrank:** `npm run dev`, `adb reverse tcp:5173 tcp:5173`, am Handy `http://localhost:5173` → Mehr → Einstellungen → „Beispielschrank laden“ (nur im Dev-Server sichtbar).

## Wetter
- [ ] Heute → „Wo bist du heute?“ → „Meinen Standort verwenden“ → Chrome fragt nach dem Standort; nach „Zulassen“ erscheint das Wetter von „Mein Standort“.
- [ ] Standort ablehnen → verständlicher Hinweis, die Stadtsuche funktioniert trotzdem.
- [ ] „ändern“ → Stadt eintippen (z. B. „Leip“) → Vorschläge mit Bundesland → antippen → Wetter dieser Stadt.
- [ ] Wetterkarte zeigt Temperatur, „gefühlt“, Min/Max, Regenwahrscheinlichkeit, Wind und vier Uhrzeiten.
- [ ] Flugmodus an, App neu öffnen → letztes Wetter bleibt mit „Stand: … Uhr – Kein Internet …“ sichtbar; Vorschläge gibt es trotzdem.
- [ ] Flugmodus aus, App kurz in den Hintergrund und zurück → Wetter lädt neu, der Hinweis verschwindet.

## Vorschläge („Heute“)
- [ ] Ohne Teile im Schrank: freundlicher Hinweis mit „Zum Schrank“.
- [ ] Mit Teilen: Outfit-Karte (Oberteil, Unterteil, Schuhe bzw. Kleid, Schuhe) mit Claudias Begründung unten.
- [ ] **Wischen rechts** → Stempel „Gefällt mir“ beim Ziehen, Karte fliegt raus, Hinweis „Gemerkt“.
- [ ] **Wischen links** → Stempel „Nein“.
- [ ] **Wischen hoch** → Stempel „Ziehe ich an“; danach im Schrank bei diesen Teilen „1× getragen, zuletzt am …“.
- [ ] Zu kurz gezogen → Karte federt zurück.
- [ ] Schneller kurzer Wisch (Flick) zählt auch.
- [ ] Die Buttons ✕ / ↑ / ♥ machen dasselbe wie die Gesten.
- [ ] **Flüssig?** Ziehen und Rausfliegen ohne Ruckeln (60 fps konnte am PC nicht geprüft werden, bitte genau hinschauen).
- [ ] Anlass-Chips wechseln die Vorschläge (z. B. „Festlich“ vs. „Gemütlich/Zuhause“).
- [ ] Anlass, für den nichts passt → Erklärung, *was* fehlt (z. B. „Keine Unterteile für „Sport““).
- [ ] Hoodies tauchen bei „Alltag“ und „Gemütlich/Zuhause“ regelmäßig auf.
- [ ] Unter 16 °C oder bei Regen: Hinweiskarte „Heute … – nimm deinen Mantel/deine Jacke mit“ mit Bild.
- [ ] Alle Karten durch → „Neue Vorschläge“ bringt einen neuen Stapel.
- [ ] Drei Karten wischen, zum Schrank wechseln, zurück zu Heute → die gewischten Outfits kommen heute nicht wieder.
- [ ] Der Stapel samt Knöpfen passt ohne Scrollen auf den Bildschirm; Antippen der Temperatur klappt den Tagesverlauf auf.
- [ ] Nach ein paar Likes für ähnliche Outfits: Diese tauchen später weiter oben auf („nach deinem Geschmack“).
- [ ] „☆ Im Lookbook speichern“ → Hinweis, Outfit steht im Lookbook.

## Selbst kombinieren
- [ ] Drei Reihen (Oberteil, Unterteil, Schuhe) lassen sich flüssig seitlich wischen und rasten mittig ein.
- [ ] Mit Kleidern im Schrank: Umschalter „Ober- & Unterteil / Kleid“.
- [ ] 🔒 hält eine Reihe fest (Rahmen um das Teil, Reihe lässt sich nicht mehr wischen).
- [ ] „🎲 Mischen“ wechselt nur die offenen Reihen, die Reihen scrollen sichtbar zum neuen Teil.
- [ ] ☆ speichert ins Lookbook, „Heute getragen“ trägt die Teile ein. Zweimal tippen zählt trotzdem nur einmal.

## Lookbook
- [ ] Mehr → Lookbook zeigt gespeicherte Outfits (zwei Spalten).
- [ ] Anlass-Chips filtern (nur Anlässe, für die etwas gespeichert ist).
- [ ] Dasselbe Outfit zweimal speichern → nur ein Eintrag.
- [ ] „Heute an“ trägt ein; ✕ entfernt das Outfit aus dem Lookbook.
- [ ] Teil im Schrank löschen → Lookbook-Karte zeigt „Ein Teil nicht mehr im Schrank“, kein Absturz.

## Allgemein
- [ ] Hell- und Dunkelmodus (Handy-Einstellung) sehen beide stimmig aus.
- [ ] Alle Knöpfe gut mit dem Daumen treffbar.
- [ ] Backup exportieren und wieder importieren → gespeicherte Outfits und Swipe-Lernstand sind wieder da, Ort ebenso; das Wetter lädt neu.
