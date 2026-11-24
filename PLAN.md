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
- [ ] 1.6 **Freistell-Vergleich** an Fotos aus `testdata/` (imgly vs. transformers.js/BiRefNet, RMBG als Referenz) → Entscheidung in SPEC, Implementierung im Worker, WebGPU mit WASM-Fallback, Modell-Runtime-Cache
- [x] 1.7 Onboarding + Einstellungen: API-Key-Eingabe, Verschlüsselung (AES-GCM, nicht exportierbarer Key), Hinweis Ausgabenlimit, Modell-Felder mit Modellliste von OpenRouter
- [x] 1.8 Klassifizierung: OpenRouter-Doku prüfen, JSON-Schema aus den Enums, Vision-Call mit Freisteller auf Weiß (768 px), Validierung, Kostenerfassung
- [x] 1.9 Prüf-Screen: großer Freisteller, Tag-Chips, „Passt“, Weiter durch alle Fotos
- [x] 1.10 Katalog-Raster + Filter (Slot/Kategorie, Farbe, Anlass, Saison, Stil, Favoriten, lange nicht getragen)
- [x] 1.11 Item-Detail: bearbeiten, Trage-Statistik, „heute getragen“, archivieren, löschen
- [x] 1.12 Backup: ZIP-Export/-Import (JSON + Bilder, ohne API-Key), Tests für Round-Trip
- [ ] 1.13 (1b) Radierer-Pinsel im Prüf-Screen, falls Bügel mit freigestellt werden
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

Ziel: installierbare APK mit Capacitor, Daten im App-Speicher (Chrome-Daten löschen betrifft sie nicht mehr), API-Key im Android-Keystore. Die Web-Version bleibt lauffähig; Geräte-Unterschiede nur in `src/platform/`.

- [ ] 5.1 Doku lesen (Capacitor aktuell, Android-Voraussetzungen, Plugins), Entscheidung + Versionen in SPEC 0; PC-Voraussetzungen prüfen (JDK, Android SDK/Studio) und fehlende Schritte für Louis auflisten
- [ ] 5.2 Capacitor einrichten (`android/`, App-ID, Name „Claudia“, Icons/Splash aus dem vorhandenen Logo), Build-Skripte `npm run apk:debug` / `apk:release`; Service Worker im nativen Build aus; CSP für den WebView-Origin prüfen und testen
- [ ] 5.3 Plattform-Implementierungen native: Foto (Kamera + Galerie-Mehrfachauswahl), Key-Speicher (Android-Keystore), Standort, `persist()` entfällt; Laufzeit-Weiche native/web an einer Stelle
- [ ] 5.4 Backup im WebView: ZIP-Export über Speichern/Teilen-Dialog, Import über Dateiauswahl; Round-Trip am Gerät
- [ ] 5.5 Release-Signierung: Keystore anlegen (außerhalb des Repos, nie committen), Sicherungshinweis; versionCode/versionName aus `package.json`; Update-Test (neue APK über alte installieren → Daten bleiben)
- [ ] 5.6 Umzug PWA → APK: Backup aus der PWA in der APK einspielen; Anleitung in `docs/`
- [ ] 5.7 Freistellen (1.6) im WebView prüfen: WebGPU verfügbar? sonst WASM; Modelldateien gebündelt oder Runtime-Cache
- [ ] → Handy-Checkliste Phase 5 (Installation, Update, Daten bleiben nach „Chrome-Daten löschen“, Deinstallation löscht Daten → vorher sichern)
