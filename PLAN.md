# Claudia – Phasenplan

Jeder Schritt endet mit: lauffähiger Stand, `npm run check` + `npm run build` grün, Git-Commit. Häkchen setzen, wenn erledigt. Start-Prompts pro Phase: `prompts/`.

## Phase 0 – Grundgerüst

- [x] 0.1 Vite + React + TS (strict) + Tailwind v4 + oxlint + Vitest aufsetzen, `npm run check`, `.gitignore`, erster Smoke-Test
- [x] 0.1b CSP als Build-Meta-Tag aus `src/csp.ts` + Test; `src/platform/` mit Schnittstellen (Foto, Key-Speicher, persist) und PWA-Implementierung (SecretStore-Implementierung mit AES-GCM kommt in 1.7)
- [x] 0.2 App-Shell: Router, Bottom-Navigation (Heute · Schrank · Kombinieren · Claudia · Mehr), leere Seiten mit Leer-Zuständen, Hell/Dunkel-Theme, Claudia-Icon
- [x] 0.3 PWA: vite-plugin-pwa, Manifest, Icons, Offline-App-Shell; Test per `adb reverse` installierbar
- [x] 0.4 Dexie-Schema v1 (items, images, outfits, wearLogs, feedback, jobs, settings, chat) + Repositories + Tests mit fake-indexeddb
- [x] 0.5 `navigator.storage.persist()` beim Start, Status in Einstellungen
- [x] → Handy-Checkliste Phase 0 (`docs/checkliste-phase-0.md`)

## Phase 1 – Katalog

- [x] 1.1 Domänentypen, Enums, deutsche Labels
- [x] 1.2 Fotos aufnehmen/auswählen (Kamera + Galerie-Mehrfachauswahl), Bild laden, EXIF-Rotation, Resize auf 1600 px → WebP (Worker)
- [x] 1.3 Persistente Job-Queue mit Status, Concurrency-Limits (Freistellen 1, API 3), Fortsetzen nach Neustart/online; Fortschrittsanzeige (Tests für Queue-Logik)
- [x] 1.4 Freistell-Interface + erste Implementierung (Platzhalter: „kein Freistellen“, damit die Pipeline durchläuft)
- [x] 1.5 Zuschnitt auf Alpha-Bounding-Box + Rand, Thumbnail 400 px (Tests für Bounding-Box)
- [x] 1.6 **Freistell-Vergleich** an Fotos aus `testdata/` (imgly vs. transformers.js/BiRefNet, RMBG als Referenz) → Entscheidung in SPEC, Implementierung im Worker, WebGPU mit WASM-Fallback, Modell-Runtime-Cache
- [x] 1.7 Onboarding + Einstellungen: API-Key-Eingabe, Verschlüsselung (AES-GCM, nicht exportierbarer Key), Hinweis Ausgabenlimit, Modell-Felder mit Modellliste von OpenRouter
- [x] 1.8 Klassifizierung: OpenRouter-Doku prüfen, JSON-Schema aus den Enums, Vision-Call mit Freisteller auf Weiß (768 px), Validierung, Kostenerfassung
- [x] 1.9 Prüf-Screen: großer Freisteller, Tag-Chips, „Passt“, Weiter durch alle Fotos
- [x] 1.10 Katalog-Raster + Filter (Slot/Kategorie, Farbe, Anlass, Saison, Stil, Favoriten, lange nicht getragen)
- [x] 1.11 Item-Detail: bearbeiten, Trage-Statistik, „heute getragen“, archivieren, löschen
- [x] 1.12 Backup: ZIP-Export/-Import (JSON + Bilder, ohne API-Key), Tests für Round-Trip
- [x] 1.13 (1b) Radierer-Pinsel: im Prüf-Screen **und** im Teil-Detail („Bügel oder Hintergrund wegwischen“), zwei Pinselbreiten, drei Schritte zurück, danach wird neu zugeschnitten
- [ ] → Handy-Checkliste Phase 1

## Phase 2 – Claudia kombiniert

- [x] 2.1 Wetter: Open-Meteo-Doku prüfen, Forecast + Geocoding, Geolocation mit Stadtsuche-Fallback, 1-h-Cache
- [x] 2.2 Engine: harte Filter (Status, Anlass, Temperatur/Saison, Regen + weatherSensitive) – testgetrieben
- [x] 2.3 Engine: Farbharmonie (Neutrale, HSL-Abstand, Muster-Regel) – testgetrieben
- [x] 2.4 Engine: Formalität, Schuhe, Wetter-Wärme, Stil-Kohärenz – testgetrieben
- [x] 2.5 Engine: Trage-Historie (lange nicht getragen / kürzlich getragen, Hoodie-Sonderregeln) + Hoodie-Bonus – testgetrieben
- [x] 2.6 Engine: gelernte Vorlieben (Item- und Paar-Gewichte) + Vielfalt im Stapel + Begründungstext – testgetrieben
- [x] 2.7 Outfit-Karte (Oberteil/Hose/Schuhe bzw. Kleid/Schuhe aus Freistellern)
- [x] 2.8 „Heute“: Wetterkarte, Anlass-Chips, Swipe-Stapel (rechts/links/hoch), Feedback + WearLog, Speichern, Jacken-Hinweiskarte
- [x] 2.9 Selbst kombinieren: drei Karussells, Kleid-Modus, Schlösser, score-basiertes Mischen, Speichern/Getragen
- [x] 2.10 Lookbook mit Anlass-Filter
- [x] → Handy-Checkliste Phase 2 (`docs/checkliste-phase-2.md`)

## Phase 3 – Claudia fragen + Shop-Check

- [x] 3.1 Chat-Kontext-Builder (Katalog-JSON, Wetter, Anlass, 14 Tage Historie, Vorlieben) – getestet
- [x] 3.2 Chat-Call mit Structured Output (Text + Outfit-IDs), ID-Validierung, Persona-Prompt
- [x] 3.3 Chat-UI mit Outfit-Karten und Aktionen, Verlauf speichern/löschen
- [x] 3.2b **Live-Test nachholen:** Beispielfragen mit echtem Key laufen lassen und Antworten prüfen (`$env:OPENROUTER_API_KEY = '…'; npx vitest run tests/claudia-live.test.ts --reporter=verbose`), Systemprompt ggf. nachschärfen
- [x] 3.4 Shop-Check: Pipeline ohne Speichern, neue Outfits zählen + Top 3–5, ähnliche Teile, Fazit, „Gekauft → übernehmen“
- [x] → Handy-Checkliste Phase 3 (`docs/checkliste-phase-3.md`)

## Phase 4 – Anprobe

- [x] 4.1 Avatar: eigenes Foto (mit Tipps) oder Platzhalter-Figur
- [x] 4.2 OpenRouter-Image-Doku prüfen, Request mit Avatar + Freistellern, Prompt, Timeout/Fehler, Ergebnis als Blob
- [x] 4.3 Kostenschätzung + Bestätigung, Kostenzähler, Cache (Outfit + Avatar), „neu generieren“
- [x] 4.4 Anprobe-Einstiege aus Heute, Kombinieren, Chat, Lookbook
- [x] → Handy-Checkliste Phase 4 (`docs/checkliste-phase-4.md`)
- [x] 4.2b **Echte Anprobe nachholen** (nach Freigabe, kostet Geld): `$env:OPENROUTER_API_KEY = '…'; npx vitest run tests/tryon-live.test.ts --reporter=verbose`, Kostenschätzung gegen `usage.cost` abgleichen, Prompt ggf. nachschärfen

## Phase 5 – Android-App (APK)

Ziel: installierbare, signierte APK mit Capacitor 8; Daten im App-Speicher (Chrome-Daten löschen betrifft sie nicht mehr), API-Key im Android-Keystore. Gebaut wird in Docker, der PC braucht nur Docker Desktop (und adb fürs USB-Installieren, schon vorhanden). Die Web-Version bleibt lauffähig; Geräte-Unterschiede nur in `src/platform/`.

- [x] 5.1 Doku lesen (Capacitor 8, Android-Build, jedes Plugin, Image `ghcr.io/cirruslabs/android-sdk` passend zu Capacitors compileSdk); Entscheidungen in SPEC 0: Capacitor statt TWA, Docker-Build, appId `app.claudia` (steht fest, nie ändern), Plugin-Liste mit Begründung, Zeile „Kein APK-Build jetzt“ ersetzen. Prüfen: läuft Docker?
- [x] 5.2 Build-Modus `build:native` (Env-Variable): `base: './'`, kein Service Worker, eigene CSP für das WebView (Test in `src/csp.ts`); Capacitor einrichten (`android/`, appId, Name „Claudia“, Icons/Splash aus dem Logo); Manifest nur mit nötigen Berechtigungen (Plugin-Extras per `tools:node="remove"` raus)
- [x] 5.3 Docker-Build: `scripts/build-apk.mjs` (Node, nicht Bash – läuft unter Windows ohne Pfad-Umbiegen) führt `build:native` + `cap sync android` aus und Gradle im Container (Gradle-Cache als Volume); versionCode = Anzahl Git-Commits, versionName aus `package.json`. Keystore + `signing.properties` außerhalb des Repos, read-only gemountet → signierte Release-APK; ohne Keystore Debug-APK mit Warnung im Dateinamen (nur für Louis, nie an die Nutzerin). `npm run apk` als Wrapper
- [x] 5.4 Release-Keystore anlegen (außerhalb des Repos, `.gitignore` absichern, Passwörter nicht im Code), Sicherungsanleitung für Louis; ab hier wird auch zum Testen nur signiert gebaut
- [ ] 5.5 *(Code fertig, Gerätetest laut Checkliste offen)* WebView-Grundlagen: CORS von OpenRouter und Open-Meteo mit Origin `https://localhost` testen (nur falls einer blockt: `CapacitorHttp` für genau diesen Aufruf, Begründung in SPEC 0); Hardware-Zurück (`@capacitor/app`: Sheet/Dialog schließen → Router zurück → erst auf der Startseite App verlassen); Edge-to-Edge mit `env(safe-area-inset-*)` (Status- und Navigationsleiste überdecken nichts); Tastatur (`@capacitor/keyboard`, `resize: 'body'`)
- [ ] 5.6 *(Code fertig, Gerätetest laut Checkliste offen)* Plattform-Schicht nativ: erst testen, ob `<input type=file>` mit `multiple`/`capture` im WebView reicht (nur sonst `@capacitor/camera`); Key-Speicher über `@aparajita/capacitor-secure-storage` (Android-Keystore); Standort `@capacitor/geolocation`; `persist()` gibt nativ „dauerhaft“ zurück; Weiche nativ/web an einer Stelle
- [ ] 5.7 *(Code fertig, Gerätetest laut Checkliste offen)* Backup im WebView: Export über `@capacitor/filesystem` + `@capacitor/share`, Import über normale Dateiauswahl; Round-Trip am Gerät
- [ ] 5.8 Update-Test mit zwei signierten Builds (versionCode N, Commit dazwischen, N+1 über die alte installieren → Daten bleiben); Umzug PWA → APK per ZIP-Backup, Anleitung `docs/umzug-pwa-apk.md`
- [ ] 5.9 Freistellen (ormbg, 1.6) im WebView prüfen: WebGPU verfügbar? sonst WASM; Modelldateien werden beim ersten Mal geladen und von transformers.js gecacht (ORT-WASM 27 MB liegt in der APK)
- [x] → Handy-Checkliste Phase 5 (`docs/checkliste-phase-5.md`; Installation aus Datei, Update über alte Version, Zurück-Taste, nichts unter Status-/Navigationsleiste, Tastatur verdeckt keine Felder, „Chrome-Daten löschen“ ändert nichts, Deinstallation löscht Daten → vorher sichern)

## Phase 6 – Gürtel, Farbtyp, Claudia anpassen

Entschieden mit Louis (2026-11-26): Gürtel legt Claudia automatisch passend dazu. Aus dem Foto wird der **Farbtyp** gelesen (keine Figur). Er wirkt im Chat und in der Engine, beides einzeln in den Einstellungen abschaltbar. Per Chat darf Claudia einen **Merkzettel** führen und **wenige Regler** verstellen, immer erst nach Bestätigung und jederzeit zurücksetzbar. Die festen Prompts bleiben unverändert.

Annahmen (beim jeweiligen Schritt prüfen, Ergebnis in SPEC 0):
- „Mit Gürtel tragbar“ gibt es nur bei Unterteilen. Ein Taillengürtel am Kleid kommt später.
- Gürtel sind normale Katalogteile (Kategorie `guertel`, Slot `accessory`). Ohne Gürtel im Schrank ändert sich nichts.
- Die Farbpalette pro Farbtyp ist eine lokale Tabelle in `weights.ts`. Das Modell liefert nur die Merkmale (Unterton, Kontrast, Haar, Augen, Farbtyp).
- Der Farbtyp zählt nur bei Teilen nahe am Gesicht (Oberteil, Kleid, Layer), nicht bei Hose und Schuhen.

### Gürtel

- [x] 6.1 Datenmodell: `Item.beltLoops?: boolean` (in `ItemTags`), Schalter „Mit Gürtel tragbar“ im Tag-Editor nur bei Unterteilen. Die Klassifizierung schlägt es vor (Pflicht-Boolean im Schema, bei anderen Slots ignoriert). Klären, ob eine neue Dexie-Version nötig ist (Feld nicht indiziert → eher nein; sonst neue Version mit Upgrade). Test: Backup-Round-Trip behält das Feld. Dev-Seed um Gürtel und Hosen mit Schlaufen ergänzen
- [x] 6.2 Engine, testgetrieben: Gürtel wie der Layer als Zusatz pro Outfit (`Pieces.belt?`), kein neuer Score-Faktor. Reine Funktion wählt den besten Gürtel: nur wenn das Unterteil `beltLoops` hat; Farbe passt zu den Schuhen oder ist neutral, Formalität höchstens 1 Stufe daneben, gelernte Vorlieben als Tie-Break. Zahlen als `BELT` in `weights.ts`. Tests: ohne Gürtel oder ohne Schlaufen sind Scores und Stapel unverändert; gesperrter Gürtel bleibt; Shop-Check für einen neuen Gürtel zählt Outfits mit Schlaufen-Hosen
- [x] 6.3 Gürtel in der Oberfläche: Outfit-Karte (schmal zwischen Oberteil und Hose), Kombinieren mit Reihe „Gürtel“ inkl. „ohne“ und Schloss (nur bei Hose mit Schlaufen), Heute/Lookbook/WearLog tragen ihn mit. Chat: Kontext-Schlüssel `g` (mit Gürtel tragbar) im Systemprompt erklären, `toOutfit` verwirft einen Gürtel ohne passende Hose. Anprobe: Gürtel als Referenz und im Prompt („durch die Gürtelschlaufen“); bei mehr als `MAX_GARMENTS` fällt zuerst der Gürtel, dann der Layer weg, mit Hinweis. Cache-Key enthält ihn schon (`outfitKey`). SPEC 4/6.2/9 nachziehen
- [ ] 6.4 *(kostet Geld, nur nach Freigabe)* Eine echte Anprobe mit Gürtel über `tests/tryon-live.test.ts`; Prompt ggf. nachschärfen

### Farbtyp

- [x] 6.5 Profil als Einstellung `profile` = `{ undertone: warm|kuehl|neutral, skin: hell|mittel|dunkel, contrast: niedrig|mittel|hoch, hair, eyes, colorType: fruehling|sommer|herbst|winter, source: photo|manual, updatedAt }` plus Schalter `profileInChat` und `profileInEngine` (beide an). Seite „Mein Farbtyp“ unter Mehr: anzeigen, von Hand ändern, löschen. Enums ASCII, Labels in `labels.ts`. Geht ins Backup (Round-Trip-Test)
- [x] 6.6 *(Code fertig, live ungetestet → 6.6b)* Analyse vom Avatar-Foto: OpenRouter-Doku prüfen; Vision-Call nur auf ausdrücklichen Tipp, vorher Hinweis „Dein Foto geht dafür einmal an OpenRouter“ und Foto-Tipp (Tageslicht, kein Filter). Modell aus den Einstellungen (eigene Aufgabe „Farbanalyse“, starkes Bildmodell; dazu ausführliche Analyse als Text für Claudia), JSON-Schema aus den Enums, Antwort als `unknown` validieren, Kosten erfassen. Ergebnis ist ein Vorschlag mit „Passt“/„Ändern“. Eigenes Nahfoto direkt aufnehmen/hochladen (nicht gespeichert) oder das Avatar-Foto
- [ ] 6.6b **Live-Analyse nachholen** (kostet ~3–4 Cent, braucht ihr Foto und Key): in der App „Farbtyp erkennen“ einmal laufen lassen; prüfen, ob das Standardmodell das Schema annimmt, den Farbtyp plausibel nennt und nichts über ihr Aussehen sagt; Kosten gegen die Schätzung abgleichen
- [x] 6.7 Engine, testgetrieben: Faktor „steht dir“ (Hauptfarbe von Oberteil/Kleid/Layer gegen die Palette des Farbtyps; Tabelle in `weights.ts`) mit eigenem Gewicht. Ohne Profil oder bei `profileInEngine` aus ist sein Gewicht 0 und die übrigen bleiben exakt wie heute (Test: identische Scores). Begründung „steht deinem Farbtyp“. Startgewicht in SPEC 0 eintragen; `tests/sample-stacks.test.ts` prüfen
- [x] 6.8 Chat: Block `profil` im Kontext (nur bei `profileInChat`), im Systemprompt erklärt: Farbberatung darauf stützen, aber nie über ihr Aussehen urteilen

### Claudia per Chat anpassen

- [x] 6.9 Engine-Vorbereitung ohne Verhaltensänderung: Gewichte als Parameter (`EngineContext.tuning?`). Reine Funktion `resolveWeights(defaults, overrides)`: nur freigegebene Regler (Faktorgewichte inkl. „steht dir“, Hoodie-Bonus, Vielfalt), Grenzen je Regler (z. B. 0,25×–3× des Defaults) in `weights.ts`, Faktorgewichte auf Summe 1 normiert. Tests: ohne Overrides alles identisch; unbekannte Regler und Ausreißer werden verworfen bzw. begrenzt. `SHOPCHECK.minScore` und „Mischen“ hängen an den Gewichten → Test, dass der Shop-Check plausibel bleibt. CLAUDE.md präzisieren: Defaults und Grenzen nur in `weights.ts`, Anpassungen der Nutzerin in `settings`
- [x] 6.10 Merkzettel: Einstellung `claudiaNotes` (höchstens ~10 Notizen à 200 Zeichen, Ziel `chat` oder `anprobe`). Chat-Notizen kommen als abgegrenzter Block hinter den festen Systemprompt, Anprobe-Notizen hinter die Regeln von `tryOnPrompt.md`; beide Blöcke sagen ausdrücklich, dass die Regeln Vorrang haben. Seite „Was Claudia sich merkt“: Notizen und aktuelle Regler in klarem Deutsch, bearbeiten, löschen, „Alles zurücksetzen“. Geht ins Backup
- [x] 6.11 Chat-Antwort um Pflichtfeld `changes` erweitern (leer, wenn nichts; nur Pflichtfelder, z. B. `{ kind: note|weight, text, target, knob, direction: mehr|weniger|standard }`). Validierung gegen die Whitelist; die App zeigt eine Bestätigungskarte („Claudia möchte sich merken: …“ / „Farben werden wichtiger“) mit „Übernehmen“/„Lieber nicht“, nie automatisch. Kontext enthält Merkzettel und aktuelle Regler. Systemprompt: Änderungen nur vorschlagen, wenn sie sagt, wie Claudia anders vorschlagen soll
- [ ] 6.12 *(live gelaufen am 2026-12-24, alle Tests grün; am 2026-12-25 vier Antworten gelesen (Uni, Date, Stoffhose, Hochzeit: in Ordnung), dann war das Key-Limit erreicht; offen: Bordeaux, Lederjacke und die fünf „Claudia anpassen“-Fragen, mit `--reporter=verbose`, ca. 20 Cent)* *(braucht Key: `$env:OPENROUTER_API_KEY = '…'; npx vitest run tests/claudia-live.test.ts`)* **Live-Test** wie 3.2b mit echtem Key: „Schlag mir öfter Hoodies vor“, „Farben sind mir nicht so wichtig“, „Merk dir: ich mag es lieber schlicht, ohne große Muster“, „Mach alles wieder normal“; Antworten und vorgeschlagene Änderungen prüfen, Systemprompt ggf. nachschärfen
- [x] → Handy-Checkliste Phase 6 (`docs/checkliste-phase-6.md`)

## Phase 7 – Kalender, Reisen, Erinnerungen

Entschieden mit Louis (2026-11-26, nach dem Feature-Vergleich in `reports/Feature Ideen aus Outfit Apps.md`):
- Ein **Kalender** zeigt die Vergangenheit (was sie getragen hat, mit Fotos und Notizen als Erinnerung) und die Zukunft (geplante Outfits).
- Für eine **Reise** gibt sie Ziel, Zeitraum und Outfits pro Tag an. Claudia schlägt die Outfits vor, trägt sie in den Kalender ein und schreibt eine Packliste.
- Eine Woche vorher kommt eine **Wasch-Erinnerung**. Das ist in der APK eine Android-Benachrichtigung, zusätzlich gibt es immer eine Karte auf „Heute“.
- **Ab 3 Tage vor Abreise** schlägt Claudia die Reiseteile im Alltag nicht mehr vor.
- Die **Packliste** enthält die Kleidung aus den Plänen plus eigene Punkte, die sie sich für die nächste Reise merken kann.
- Als schneller Gewinn vorab: ein **Duplikat-Hinweis** im Shop-Check.

Annahmen (beim jeweiligen Schritt prüfen, Ergebnis in SPEC 0):
- Neue Tabellen brauchen eine neue Dexie-Version (2) mit Upgrade. Felder, die nicht indiziert sind, brauchen keine.
- Fotos und Notizen hängen am Tragen-Eintrag (`WearLog`), nicht am Outfit. Ein Outfit kann öfter getragen werden, jeder Tag hat seine eigene Erinnerung.
- Open-Meteo sagt höchstens 16 Tage voraus. Für Reisen, die weiter weg liegen, braucht es eine Annahme oder einen weiteren Open-Meteo-Host (nur zusammen mit CSP und Test).

### Duplikat-Hinweis

- [x] 7.1 Engine, testgetrieben: reine Funktion `nearDuplicates(newPiece, items)`. Sie greift bei gleicher Kategorie, Hauptfarbe im Lab-Abstand unter einer Grenze und gleichem Muster. Grenzen als `DUPLICATE` in `weights.ts`. Shop-Check-Seite und Chat zeigen dann zuerst den Hinweis „Du hast schon fast das Gleiche“ mit Vorschaubild, das Fazit wird vorsichtiger. Chat-Kontext `neuesTeil` bekommt `fastGleich`. Tests: ein anderer Ton derselben Farbe gilt nicht als Duplikat, eine andere Kategorie ebenso wenig.

### Datenmodell und Erinnerungen an getragene Tage

- [x] 7.2 Dexie Version 2 mit den Tabellen `trips` (`id, start, end`: Name, Ort `{ name, lat, lon }`, Outfits pro Tag, Anlässe, eigene Packpunkte `{ text, done }[]`, abgehakte Teile, „gewaschen“-Häkchen, erledigte Erinnerungen) und `plans` (`id, date, tripId`: Outfit-Teile wie `OutfitItems`, Anlass, Quelle). `WearLog` bekommt `note?` und `photoIds?` (nicht indiziert). Dazu die Einstellung `packTemplate` (gemerkte eigene Packpunkte). Alles geht ins Backup (Round-Trip-Test, auch der Upgrade-Test von v1 auf v2).
- [x] 7.3 Erinnerung an einen getragenen Tag: Am Tragen-Eintrag kann sie Fotos (Kamera oder Galerie, verkleinert wie Teile-Fotos, Tabelle `images`) und eine freie Notiz anhängen, etwa wo und mit wem. Einstieg über den Kalender und direkt nach „Heute anziehen“ („Foto oder Notiz dazu?“, überspringbar). Löschen mit zweitem Tipp.

### Kalender

- [x] 7.4 Seite „Kalender“ (unter Mehr, dazu ein Einstieg von Heute): Monatsansicht mit Markierungen. Ein vergangener Tag zeigt die getragenen Outfits mit Fotos und Notiz, ein künftiger die geplanten. Einen einzelnen Tag planen geht aus dem Lookbook, aus „Kombinieren“ oder aus einem Vorschlag. Geplantes verschieben und löschen.
- [x] 7.5 „Heute“: Gibt es für heute ein geplantes Outfit, steht es vor dem Stapel („Geplant für heute“) mit „Anziehen“ und „Doch was anderes“.

### Reisen

- [x] 7.6 Engine, testgetrieben: Reise-Planer `planTrip(items, days, ctx)`. Pro Tag gibt es die gewünschte Zahl Outfits für die Anlässe, jeweils mit dem Wetter des Tages. Ein neuer Faktor „Koffer“ belohnt Teile, die schon im Koffer sind, damit wenige Teile viele Outfits ergeben. Über die Reise hinweg wird kein Outfit doppelt vergeben, und ein Teil darf höchstens N-mal vorkommen. Zahlen als `TRIP` in `weights.ts`. Tests: Bei mehr Tagen wächst die Teilezahl langsamer als die Outfitzahl, an Regentagen gibt es keine regenempfindlichen Schuhe, und ohne Reise bleiben die Alltagsstapel identisch.
- [x] 7.7 Wetter am Zielort: zuerst die Open-Meteo-Doku lesen. Liegt die Reise höchstens 16 Tage voraus, nimmt Claudia die Tagesvorhersage (Ort per Geocoding, das es schon gibt). Liegt sie weiter weg, wählt sie zwischen zwei Wegen: einer Annahme aus Jahreszeit und „eher warm/mild/kalt“ oder dem Vorjahreswetter über die Archiv-API, die einen neuen Host braucht und dann mit CSP und Test kommt. Die Entscheidung kommt in SPEC 0. Ist die echte Vorhersage später da und weicht sie deutlich ab, zeigt der Kalender den Hinweis „Wetter für deine Reise ist jetzt bekannt – Outfits prüfen“.
- [x] 7.8 Reise anlegen: Ziel, Zeitraum, Outfits pro Tag und Anlässe (pro Tag änderbar). Claudia schlägt vor, sie tauscht einzelne Outfits oder Teile (Schloss wie beim Kombinieren) und übernimmt. Danach stehen die Outfits als `plans` im Kalender. Eine Reise lässt sich bearbeiten und löschen, mit zweitem Tipp.
- [x] 7.9 Packliste je Reise: alle Teile aus den Plänen, gruppiert nach Art, dazu die passende Jacke fürs kälteste und nasseste Wetter (Hinweis-Logik wie heute). Dazu kommen eigene Punkte (Ladekabel, Kulturbeutel …). „Für nächste Reisen merken“ legt sie in `packTemplate`, eine neue Reise startet mit dieser Vorlage. Alles lässt sich abhaken, der Fortschritt steht oben.
- [x] 7.10 Engine, testgetrieben: Reiseteile sperren. Die reine Funktion `reservedItemIds(trips, plans, today)` liefert die Teile einer Reise von `TRIP.reserveDaysBefore` = 3 Tagen vor Abreise bis zum Reiseende. Heute, „Mischen“ und der Shop-Check lassen sie im Alltag weg. Auf der Reise selbst gelten die Pläne. Gesperrte Teile sehen „Kombinieren“ und der Katalog mit einem Hinweis, im Chat-Kontext sind sie markiert. Tests: Ohne Reise ist alles identisch, und am Tag vor der Sperre ist noch nichts gesperrt.

### Erinnerungen

- [x] 7.11 Karten auf „Heute“: `TRIP.washReminderDaysBefore` = 7 Tage vorher steht „In einer Woche geht's nach X – diese Teile noch waschen“ mit Häkchen „ist sauber“ je Teil. Einen Tag vorher steht „Morgen geht's los – Packliste“. Ist eine Karte erledigt oder weggewischt, bleibt sie weg (gespeichert an der Reise).
- [x] 7.12 Android-Benachrichtigungen: zuerst die Doku zu `@capacitor/local-notifications` lesen (Capacitor 8, Android 13+ `POST_NOTIFICATIONS`, ungenaue Planung ohne die Erlaubnis für exakte Alarme). Dazu eine Schnittstelle `platform/notifications.ts`, die im Web nichts tut. Bei jeder Änderung einer Reise und beim App-Start werden die Termine neu geplant. Nach der Erlaubnis fragt die App erst beim ersten Speichern einer Reise, mit einer Erklärung vorher. Lehnt sie ab, bleibt es bei den Karten. Tippt sie auf die Benachrichtigung, öffnet sich die Reise. Die Plugin-Liste und die Berechtigungen kommen in SPEC 0.
- [x] 7.13 Chat: Der Kontext bekommt die nächste Reise (Ziel, Zeitraum, geplante Outfits) und die geplanten Tage der kommenden 14 Tage. Der Systemprompt erklärt, dass Claudia gesperrte Teile nicht für den Alltag vorschlägt.
- [x] → Handy-Checkliste Phase 7 (`docs/checkliste-phase-7.md`)

## Phase 8 – Figur & Stil, Inspos, Trends

Ideen von Louis (2026-11-26), offene Fragen von Claude nach Sinn entschieden (Begründungen in SPEC 0, „Phase 8 – Planung“):
- **Figur & Maße** (Größe, Alter, Figurtyp, Beinlänge, Oberweite) als freiwilliges Profil. Es wirkt **nur im Chat**, nicht in der Engine, und ist einzeln abschaltbar.
- **Schnitt-Beschreibung pro Teil** (ein kurzer Satz zu Schnitt, Länge und Passform). Ohne sie kann Claudia keine Figurberatung geben, weil sie im Chat keine Fotos sieht.
- **Stilprofil** (mag ich / trag ich nicht / ein Satz in eigenen Worten) per Auswahl-Chips, als überspringbare Station im Onboarding und unter Mehr. Es wirkt **nur im Chat**: Die Engine lernt den Geschmack schon über die Wisch-Gesten.
- **Wetter im Chat** bleibt im Kontext (kostet fast nichts). Claudia erwähnt es aber nur, wenn es für die Frage zählt.
- **Kamera im Chat** reparieren.
- **Outfit-Inspo:** Foto hochladen. Claudia sagt, was davon zu ihr passt und was nicht, stylt den Look mit ihrem Schrank nach und nennt, was fehlt.
- **Trends:** Knopf „Was ist gerade angesagt?“ im Chat, mit Websuche über OpenRouter und Kostenhinweis. Freie Trend-Fragen beantwortet Claudia aus ihrem Wissen und verweist auf den Knopf.

Annahmen (beim jeweiligen Schritt prüfen, Ergebnis in SPEC 0):
- Alle neuen Felder sind nicht indiziert → **keine neue Dexie-Version**. Profile sind normale Einstellungen und gehen ins Backup.
- Die Engine bleibt unverändert. Kein neuer Score-Faktor, `tests/sample-stacks.test.ts` läuft ohne Änderung.
- Die Websuche läuft über OpenRouter (kein neuer Host, CSP unverändert). Die genaue Schnittstelle und den Preis zeigt erst die Doku.
- Das Inspo-Foto braucht ein Chat-Modell mit Bild-Input. Das Standardmodell kann das; bei einem anderen Modell gibt es einen klaren Hinweis.

### Reparatur und schnelle Gewinne

- [x] 8.1 *(ohne Gerät nicht nachstellbar: Code von Chat und Schrank ist gleich; abgesichert, am Handy prüfen)* Kamera im Chat: Zuerst nachstellen, auf dem Handy in der APK und in der PWA, und mit „Aufnehmen“ im Schrank vergleichen (`AddPhotos`, gleiches `photoSource.pick`). Lässt es sich ohne Gerät nicht nachstellen, Louis fragen: APK oder PWA? Geht es im Schrank? Was passiert genau (nichts, Galerie, Foto kommt nicht an)? Die Ursache einmal an der gemeinsamen Stelle beheben (`platform/photos.ts` bzw. Chat-Menü) und alle sechs Aufrufer (Schrank, Chat, Shop-Check, Avatar, Farbtyp, Erinnerung) mitprüfen. Wenn möglich ein Test; sonst ein Punkt auf der Handy-Checkliste
- [x] 8.2 Wetter im Chat: Der Kontext bleibt gleich. Eine Regel im Systemprompt: Wetter nur erwähnen, wenn die Frage um heute bzw. ums Anziehen geht oder sie danach fragt, nicht bei Shop-Check, Inspo, Trends oder Reise (dort gilt das Reisewetter). Chat-Test, dass `wetter` weiter im Kontext steht

### Figur & Stil

- [x] 8.3 Schnitt-Beschreibung: `Item.cut?: string` (≤ 80 Zeichen, Deutsch, z. B. „tailliert, hüftlang, Puffärmel“; nicht indiziert). Die Klassifizierung liefert es als Pflicht-String (Strict-Schema), `validateDraft` kürzt und prüft. Im Tag-Editor als Textfeld, im Chat-Kontext als `sn`, im Systemprompt erklärt. Für alte Teile gibt es unter Einstellungen bzw. Schrank den Knopf „Schnitte nachtragen (ca. X Cent)“: Kosten aus der Preisliste, nur nach Tipp. Er schickt die freigestellten Bilder einzeln durch die Warteschlange, mit Fortschritt, abbrechbar, und überschreibt nur leere Felder. Tests: Validierung, Backup-Round-Trip, Kontextgröße (+≈ 0,5 Cent pro Frage bei 100 Teilen in SPEC 0 notieren)
- [x] 8.4 Profil „Figur & Maße“: Einstellung `body` = `{ heightCm?, birthYear?, shape?, legs?, bust?, updatedAt }`, alles optional. `shape` ist ein Enum mit neutralen Labels: `sanduhr` („Schultern und Hüfte gleich, schmale Taille“), `birne` („Hüfte breiter als Schultern“), `apfel` („Mitte betont“), `rechteck` („gerade Linie“), `dreieck-umgekehrt` („Schultern breiter als Hüfte“). Dazu `legs`: `kurz|mittel|lang` (im Verhältnis zum Oberkörper, schätzen statt messen) und `bust`: `klein|mittel|gross` (bewusst statt Körbchengröße: reicht für die Beratung und ist weniger privat). Größe 120–220 cm und Geburtsjahr (Alter berechnet, altert mit) werden geprüft. Schalter `bodyInChat` (fehlt = an). Seite „Figur & Maße“ (`/mehr/figur`): Chips und zwei Zahlfelder, jedes Feld einzeln löschbar, „Alles löschen“ mit zweitem Tipp. Hinweis: „Geht nur mit deinen Fragen an Claudia (OpenRouter), bleibt sonst auf dem Handy.“ Enums ASCII, Labels in `labels.ts`. Backup-Round-Trip und ein ungültiger Wert aus dem Backup wird verworfen (Test)
- [x] 8.5 Stilprofil: Einstellung `style` = `{ likes: Style[] (vorhandene STYLES), avoid: Avoid[], words?: string (≤ 200 Zeichen), updatedAt }`. `Avoid` ist eine feste Liste: bauchfrei, kurze Röcke, tiefe Ausschnitte, enge Schnitte, Oversize, große Muster, knallige Farben, Rollkragen, hohe Absätze, Kleider/Röcke. Seite „Mein Stil“ (`/mehr/stil`) mit Chips und Textfeld. Onboarding: nach dem API-Key eine überspringbare Station „Was ziehst du gern an?“ mit denselben Chips (eine gemeinsame Komponente). Figur bleibt aus dem Onboarding raus, damit es freundlich bleibt; der Hinweis steht auf „Mein Stil“. Backup-Round-Trip
- [x] 8.6 Chat: Die Blöcke `figur` (nur bei `bodyInChat`; Alter statt Geburtsjahr, aus `now` berechnet) und `stil` kommen in den Kontext (Tests für Größe und Abwesenheit). Neue Regeln im Systemprompt ersetzen „nie über Körper urteilen“:
  - Schnitt-Tipps nur positiv formulieren („streckt“, „betont die Taille“), nie „kaschieren“, „vorteilhaft“ oder Bewertungen.
  - Figur nur ins Spiel bringen, wenn es um Schnitte geht oder sie fragt.
  - Alter ist Kontext, nie eine Regel („zu alt für“ gibt es nicht).
  - Was sie nicht trägt (`avoid`), nie vorschlagen; Inspo und Trends dürfen es erwähnen, mit Hinweis.

  Sichtbarer Schalter „Figur im Chat verwenden“ auf der Seite

### Inspo und Trends

- [x] 8.7 *(live ungetestet → 8.9)* Outfit-Inspo im Chat: Nach dem Foto fragt das Foto-Menü „Was ist das?“ mit zwei Antworten: „Teil zum Kaufen“ (wie bisher, Shop-Check) und „Outfit-Inspo“. Die Inspo geht als Bild (≤ 1600 px) direkt an das **Chat-Modell**, zusammen mit dem normalen Kontext, ein einziger Aufruf ohne Klassifizierung. Das Antwortschema bleibt, mit dem Systemprompt-Modus „Inspo“:
  - der Text sagt, was zu Farbtyp, Stil und Figur passt und was nicht;
  - `outfits` stylt den Look mit ihren Teilen nach (die Karten gibt es schon);
  - `suchen` nennt, was fehlt (die Knöpfe gibt es schon).

  Ein Vorschaubild hängt an der Nachricht (`images`, geht mit „Verlauf löschen“ weg), dazu der Hinweis „Inspo – nicht in deinem Schrank“. Kein Kontext-Block über mehrere Nachrichten: Rückfragen sehen das Bild nicht, der Systemprompt sagt das. Kann das Chat-Modell keine Bilder (`vision` aus der Modellliste), kommt ein klarer Hinweis mit Link zu den Einstellungen. Doku-Stand Bild-Input aus 6.6 nutzen. Kosten ≈ eine Chat-Frage plus ein Bild (≈ 2 Cent) in SPEC 0
- [x] 8.8 *(live ungetestet → 8.9)* Trends: **zuerst die OpenRouter-Doku zur Websuche lesen** (Plugin `web` bzw. `:online` bzw. Server-Tool, Preis pro Suche, Quellen-Annotationen, Verträglichkeit mit Structured Outputs). Chip „Was ist gerade angesagt?“ über dem Eingabefeld, mit Kostenschätzung auf dem Tipp („ca. X Cent“, der Tipp ist die Bestätigung wie bei der Anprobe). Die Anfrage läuft mit aktivierter Websuche, höchstens 3–5 Ergebnisse, Fokus Damenmode, aktuelle Saison, Deutschland/Europa. Claudia bezieht die Trends auf ihren Schrank, Stil und Farbtyp: Was kann sie schon tragen (Outfits), was fehlt (`suchen`)? Was sie nicht trägt, nennt sie nur kurz. Die Quellen stehen als Links unter der Antwort (externer Browser wie bei `suchen`, kein `fetch`, CSP unverändert). Freie Trend-Fragen ohne Knopf beantwortet sie aus ihrem Wissen, mit dem Satz „Für das Allerneueste tipp auf ‚Was ist gerade angesagt?‘“ (Systemprompt). Die echten Kosten laufen in den Monatszähler. Passt die Websuche nicht zu Structured Outputs: Optionen nennen, entscheiden, in SPEC 0
- [x] 8.9 *(live gelaufen am 2026-12-24: Websuche über `/chat/completions` funktioniert, Kosten in `usage.cost`, 5 Quellen; Schnitt-Tipp und Inspo in Ordnung; Kostenschätzungen korrigiert)* *(Test: `$env:OPENROUTER_API_KEY = '…'; npx vitest run tests/claudia-live.test.ts`)* Live-Test mit echtem Key, erweitert in `tests/claudia-live.test.ts`:
  - Schnitt-Frage mit Figurprofil (Ton prüfen: positiv, keine Bewertung);
  - eine Inspo mit einem Testfoto aus `testdata/`;
  - einmal Trends;
  - einmal „Schnitte nachtragen“ für 3 Teile.

  Kosten gegen die Schätzungen abgleichen, den Systemprompt ggf. nachschärfen
- [x] → Handy-Checkliste Phase 8 (`docs/checkliste-phase-8.md`)

## Phase 9 – Review-Folgen und kleine Features

Aus dem Code-Review vom 2026-12-24 (Befunde und Ideen). Entscheidungen in SPEC 0, Phase 9.

- [x] 9.1 Backup-Import verwirft unbrauchbare Teile und repariert einen falschen Slot; die Seite nennt die Zahl. `useToast` ersetzt sechs Kopien derselben Toast-Logik (fünf ohne `clearTimeout`)
- [x] 9.2 `onCost` im OpenRouter-Client: ein bezahlter Aufruf zählt, sobald die Kosten da sind, nicht erst nach der Validierung. `parseCitations` überspringt eine URL ohne Host, statt zu werfen
- [x] 9.3 Maße in cm mit Messanleitung auf „Figur & Maße“; in den Anprobe-Prompt und den Chat-Kontext
- [x] 9.4 Preis- und Notizfeld im Tag-Editor
- [x] 9.5 Seite „Schrank in Zahlen“ unter Mehr
- [x] 9.6 Backup-Erinnerung auf „Heute“
- [x] 9.7 „Outfits mit diesem Teil“ im Item-Detail
- [ ] 9.8 *(kostet Geld, nur nach Freigabe)* Wirken die Maße in der Anprobe? Ein Lauf mit Platzhalter-Puppe (2026-12-24, 5 Cent) sah plausibel aus, belegt aber nichts: Es fehlt das Vergleichsbild ohne Maße. Vergleich am 2026-12-25 begonnen (Bild mit 180 cm/schmal liegt vor), das Gegenstück mit 155 cm/breit scheiterte am Key-Limit. Offen: dieses zweite Bild (ca. 5 Cent) und der Vergleich, danach am Gerät mit ihrem eigenen Avatarfoto (9.3 der Checkliste)
- [x] 9.13 Anprobe mit 5 Referenzbildern live geprüft (2026-12-24): echt 0,0551 $ gegen geschätzte 0,0480 $. Die Preisliste des Modells führt keinen Posten pro Referenzbild, die Schätzung ist also konstant; sie liegt jetzt bei 0,0600 $ und damit über dem teuersten gemessenen Lauf
- [x] 9.14 Fehler aus dem Rückblick (2026-12-25): Zuschnitt ignoriert blasse Hintergrundreste, der Radierer meldet Speicherfehler, kein Wischen während „Neu freistellen“
- [x] 9.15 Löcher im Freisteller (helle Flächen in Wandfarbe werden durchsichtig): Pinsel „Zurückholen“ neben „Wegwischen“, holt das Originalfoto an die Stelle zurück; der Knopf heißt jetzt „Bild ausbessern“
- [x] 9.9 Die vier offenen Review-Befunde: `wearOutfit` schreibt Trage-Log und Feedback zusammen (Chat und Lookbook schrieben gar keins) und meldet nur dann Erfolg, wenn wirklich etwas eingetragen wurde; `cachedModels` statt vier Abrufen der Modellliste pro Seitenaufruf; `notWornDays` kommt aus `engineSettings` und ist in den Einstellungen änderbar; das Objekt-URL des Chat-Fotos wird beim Verlassen freigegeben
- [x] 9.10 Ausmist-Modus `/mehr/ausmisten` (SPEC 9): lange nicht getragene Teile einzeln, mit „macht X gute Outfits möglich“; „Behalten“ hält 180 Tage, „Aussortieren“ setzt `sortOut`, die letzte Entscheidung lässt sich zurücknehmen. Der Schrank-Filter kennt jetzt „Aussortiert“
- [x] 9.11 Eine Chat-Runde mit Text von außen (Trends, Inspo-Foto) schlägt keine Änderungen an Notizen oder Reglern mehr vor
- [ ] 9.12 Abend-Erinnerung („Was hast du heute getragen?“): **braucht erst deine Entscheidung** – willst du abends überhaupt eine Benachrichtigung, und um welche Uhrzeit? Technisch kommt sie in dieselbe Liste wie die Reise-Erinnerungen (`tripNotifications`), lässt sich aber nur am Gerät testen
- [x] → Handy-Checkliste Phase 9 (`docs/checkliste-phase-9.md`)

