# Claudia – Spezifikation

Claudia ist eine persönliche Kleiderschrank- und Outfit-App als PWA für **eine Nutzerin** auf Android (Chrome, als App installiert). Claudia ist auch die Persönlichkeit der App: Sie macht Outfit-Vorschläge, und man kann ihr Fragen stellen.

> Abschnitt 0 enthält die getroffenen Entscheidungen und Rahmendaten. Die Abschnitte 1–10 sind die ursprüngliche Spezifikation, an einzelnen Stellen mit **[Entscheidung]** ergänzt.

---

## 0. Entscheidungen und Rahmendaten

### Rahmendaten (aus Rückfragen, 2026-11-24)

| Thema | Antwort | Folge |
|---|---|---|
| Hosting | Erstmal nur lokal | Kein Deploy-Setup jetzt. Statischer Build bleibt deploy-fähig (Cloudflare Pages o. Ä. später). |
| Testfotos | Kommen am 2026-11-25 nach `testdata/` | Freistell-Vergleich (Schritt 1.6) wartet darauf; Grundgerüst vorher. |
| Schrankgröße | Unter 100 Teile | Chat bekommt immer den kompletten Katalog als kompaktes JSON. Keine Virtualisierung im Raster nötig. |
| Handy | Aktuell (≤ 3 Jahre) | WebGPU bevorzugt, WASM als Fallback. Größeres/genaueres Segmentierungsmodell vertretbar. |

### Tech-Stack

Übernommen wie vorgeschlagen, mit aktuellen Versionen:

- **Vite + React 19 + TypeScript (strict)**, **Tailwind CSS v4** (`@tailwindcss/vite`)
- **react-router** (v8, Library-Modus) für die 5 Tabs + Unterseiten
- **vite-plugin-pwa** (Workbox, `generateSW`): App-Shell precachen; ML-Modelldateien nicht im Precache (zu groß, erst beim ersten Freistellen gebraucht); sie cached transformers.js selbst (siehe „Freistellen“).
- **Dexie 4** + `dexie-react-hooks` (`useLiveQuery`) als einziger State für persistente Daten. Kein Redux/Zustand; flüchtiger UI-State bleibt in React.
- **`motion`** (Nachfolgepaket von `framer-motion`, gleiche API). **[Entscheidung Phase 2]** Kein `@use-gesture/react`: Die Drag-Gesten von motion reichen für den Swipe-Stapel (`drag`, `onDragEnd` mit `offset`/`velocity`), die Karussells sind natives CSS-Scroll-Snap.
- **JSZip** für Backup
- **Vitest** (+ `fake-indexeddb` für Datenlayer-Tests)
- Bildverarbeitung: `createImageBitmap` (wendet EXIF-Orientierung an) + `OffscreenCanvas.convertToBlob({ type: 'image/webp' })`, in einem Web Worker.

**[Entscheidung 2026-11-24, Phase 0]** Versionen beim Setup: Vite 8.3, React 19.3, react-router 8.5 (v8 statt v7, Library-Modus, Import nur aus `react-router`), Tailwind 4.3, vite-plugin-pwa 2.0, Dexie 4.4, Vitest 5.1. **TypeScript 7** (nativer Compiler) und **oxlint statt ESLint**, wie im aktuellen offiziellen Vite-Template: typescript-eslint unterstützt TS 7 noch nicht (`<6.1`), oxlint bringt die React-Hooks-Regeln mit und ist deutlich schneller. `npm audit` meldet 4 moderate Funde in `workbox-build`/`minimatch` – nur Build-Zeit, nicht im ausgelieferten Code.

### Plattformweiche und Sicherheit

- **`src/platform/`**: Features rufen gerätenahe Funktionen nur über diese Schicht auf: Foto aufnehmen/auswählen, sicherer Speicher für den API-Key, dauerhafter Speicher (`persist()`). Es gibt zwei Implementierungen: PWA und APK (Capacitor, siehe „Android-App“ unten). Die Weiche steht an genau einer Stelle (`src/platform/index.ts`). **appId: `app.claudia` – nie ändern** (Updates, Daten und Berechtigungen hängen daran).
- **Content Security Policy** als Meta-Tag beim Build: `connect-src` nur `'self'`, `https://openrouter.ai`, `https://api.open-meteo.com`, `https://geocoding-api.open-meteo.com` sowie `https://huggingface.co` und `https://*.hf.co` für die Freistell-Modelldateien. Bilder als `blob:`/`data:`. Die Policy steht an einer Stelle und hat einen Test.
- **Prüf-Gate** `npm run check` = Typecheck + Lint + Vitest. Muss vor jedem Commit grün sein.

### Freistellen (Vergleich 2026-11-26, Schritt 1.6)

**[Entscheidung 2026-11-26] ormbg** (`onnx-community/ormbg-ONNX`, Apache-2.0, ISNet-Architektur) über transformers.js 4.3 im Worker `src/pipeline/segment/transformers.worker.ts`, hinter `Segmenter` (`src/pipeline/segment/transformers.ts`). Vergleich auf der Dev-Seite `/dev/freistellen` (nur `import.meta.env.DEV`, nicht im Build) an den 7 Fotos aus `testdata/`, PC mit Intel-iGPU, WebGPU:

| Kandidat | Lizenz | Download | Rechenzeit/Foto | Ergebnis |
|---|---|---|---|---|
| imgly (isnet_fp16) | AGPL-3.0 | 111 MB | ~1 s | gut, Wand-Reste neben der Fleece-Jacke |
| BiRefNet_lite 1024 px | MIT | 115 MB (fp16) | – | **scheitert:** WebGPU „17 Storage-Buffer pro Shader, Grenze 16“ (Grenze der GPU), WASM `bad_alloc` |
| BiRefNet_lite 512 px (Community-Export) | MIT | 98 MB | 2,4 s | gut |
| **ormbg** | Apache-2.0 | 88 MB (fp16), 44 MB (q8, WASM) | 0,7 s WebGPU, ~6 s WASM (1 Thread) | gut, schnell, klein; q8 auf WASM optisch gleich |
| RMBG-1.4 | nicht-kommerziell | 88 MB | 0,7 s | gut, nur Referenz |

- **Backend:** WebGPU (fp16, wenn die GPU `shader-f16` kann, sonst fp32) mit einem Probelauf direkt nach dem Laden; scheitert das, läuft das Modell für den Rest der Sitzung auf WASM (q8) in einem **neuen** Worker – nach einem WebGPU-Fehler blieb ORT im alten Worker kaputt.
- **Download je Gerät:** WebGPU mit `shader-f16` 88 MB, WebGPU ohne fp16 176 MB (fp32), WASM 44 MB (q8); dazu einmalig ORT-WASM 27 MB. Scheitert WebGPU auf einem Gerät, lädt es beim ersten Mal beide Varianten, und der Probelauf wiederholt sich in jeder Sitzung (bewusst einfach; erst ändern, falls ein echtes Gerät betroffen ist).
- Der Fortschritt wird nur gemeldet, wenn die Modelldatei noch nicht in `transformers-cache` liegt (transformers.js meldet sonst auch Cache-Treffer als Download).
- **Bügel (offen):** Alle Modelle stellen den Bügelhaken mit frei, unter einem Regal auch Teile davon. Vorläufig bleibt er drin; ob der Radierer (1.13) nötig wird, entscheiden Fotos im festgelegten Aufbau (Bügel an weißer Wand).
- **Kein „Alle Teile neu freistellen“** (2026-11-26): Teile von vor 1.6 behalten ihr Originalfoto; wer will, legt sie neu an.
- **Caching [Abweichung]:** Kein Workbox-`CacheFirst` für die Modelldateien. transformers.js legt Modell und ORT-WASM selbst in Cache Storage (`transformers-cache`) ab; ein zweiter Cache würde ~115 MB doppelt speichern. Das funktioniert auch in der APK ohne Service Worker.
- **ORT-WASM** wird selbst ausgeliefert (`onnxruntime-web`, gepinnt auf die Version, die transformers.js erwartet; Test `ortVersion.test.ts`) statt vom Standard `cdn.jsdelivr.net`. Die Datei ist 27 MB (gzip 6,8 MB), liegt in `dist/assets`, nicht im Precache.
- **CSP:** `connect-src` + `https://huggingface.co` und `https://*.hf.co` (große Dateien werden auf ein regionales CDN wie `us.aws.cdn.hf.co` umgeleitet). Unter `npm run preview` mit CSP getestet: Download, Freistellen, kein Verstoß.
- **Erster Download:** Fortschritt in Prozent im Job-Status und im Shop-Check („Beim ersten Mal lade ich die Freistell-Hilfe herunter …“). Fehler → klarer Hinweis mit „Erneut versuchen“.
- RMBG bleibt nur als Vergleich auf der Dev-Seite. imgly wurde nach dem Vergleich wieder entfernt (braucht `onnxruntime-web` 1.21, die App nutzt 1.31).

### Speicherformat

- `photoOriginal`: WebP, lange Kante max. 1600 px, Qualität ~0,85
- `photoCutout`: **WebP mit Alpha** (deutlich kleiner als PNG, Chrome kann es nativ kodieren)
- `thumbnail`: WebP, 400×400, Freisteller zentriert auf transparentem Grund (Hintergrund kommt per CSS)
- Bilder liegen in einer eigenen Dexie-Tabelle `images` (`{ id, blob }`), Items referenzieren nur IDs. So bleiben Listenabfragen schnell, und Backup/Import kann Bilder getrennt behandeln.
- **[Entscheidung Phase 0]** Zeitpunkte (`createdAt`, `updatedAt`, `lastWornAt`) als Epoch-Millisekunden (JSON-sicher fürs Backup, einfach für die Engine), Kalendertage (`WearLog.date`) als lokales `YYYY-MM-DD`. IDs per `crypto.randomUUID()`. `Outfit.tryOnImage` wird zu `tryOnImageId` (Tabelle `images`). Einstellungen als Key-Value-Tabelle `settings`. Repositories bekommen die Zeit als Parameter (testbar). Typen: `src/types/domain.ts`, Schema: `src/db/db.ts`.

### Scoring-Modell

- Jeder Faktor liefert einen Wert in `[0, 1]`; der Gesamtscore ist eine gewichtete Summe. Gewichte liegen zentral in `src/engine/weights.ts`.
- Harte Filter laufen vorher und entfernen Kandidaten ganz.
- **Gelernte Vorlieben:** Pro Item und pro Item-Paar ein Gewicht `w ∈ [-1, 1]`, Start 0. Update nach Swipe: `w += η · (target − σ(w))` mit `target` = 1 (like), 0 (dislike), 1 mit höherem η (wearToday). Leicht nachvollziehbar, keine Matrix-Faktorisierung.
- **Vielfalt:** Greedy-Auswahl für den Stapel; jedes schon gewählte Item verringert den Score weiterer Outfits mit diesem Item (bei Hoodies schwächer).
- **Begründung:** Jeder Faktor kann ein kurzes Stichwort liefern; die besten 2–3 werden zum Begründungssatz zusammengesetzt.

### API-Key

- AES-GCM mit nicht exportierbarem `CryptoKey` in IndexedDB (wie spezifiziert). Hinweis im UI: Das schützt vor Klartext im Speicher und versehentlichem Export, nicht vor Code, der im selben Origin läuft.
- Der API-Key wird **nicht** ins Backup exportiert.

**[Entscheidung 2026-11-24, Phase 1]** Umsetzung: Secrets liegen in einer **eigenen** IndexedDB-Datenbank `claudia-secrets` (nicht in `settings`), damit Backup/Export sie technisch nicht erfassen kann. Zugriff nur über `platform/secretStore`. Der Key wird beim Speichern mit `GET /api/v1/key` geprüft. OpenRouter erlaubt Aufrufe direkt aus dem Browser (CORS am 2026-11-24 getestet, auch mit `Authorization`-Header).

### OpenRouter (Doku gelesen 2026-11-24)

- Klassifizierung über `POST /api/v1/chat/completions` mit `response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } }` und `provider: { require_parameters: true }`, damit nur Anbieter mit Structured Outputs angefragt werden. Bild als `image_url` mit `data:`-URL (WebP/JPEG/PNG erlaubt).
- `usage.cost` (USD) kommt standardmäßig in jeder Antwort mit (`usage: { include: true }` ist veraltet) und wird für den Kostenzähler genutzt.
- Fehler kommen als `{ error: { code, message, metadata? } }`, auch innerhalb einer 200-Antwort. Sie werden auf deutsche Meldungen abgebildet (401 Key, 402 Guthaben/Limit, 429, 5xx).
- Modellliste: `GET /api/v1/models?output_modalities=all` (ohne Key). Preise sind Strings in USD pro Token.
- **Default-Modelle – Vorschlag, wartet auf Bestätigung** (`src/services/openrouter/defaults.ts`, Preise Stand 2026-11-24; noch keine echte Klassifizierung gelaufen, der Preis pro Teil ist geschätzt mit ~1500 Eingabe- und ~400 Ausgabe-Tokens): Klassifizierung `anthropic/claude-haiku-5.5` (0,10 $/0,50 $ pro Mio. Tokens, ≈ 0,04 Cent pro Teil), Chat `anthropic/claude-sonnet-5.5` (2 $/10 $), Bild `google/gemini-nano-banana-2.1` (Phase 4: siehe Anprobe). Alternativen für die Klassifizierung: `openai/gpt-6-luna` (gleicher Preis), `google/gemini-3.5-flash-lite` (≈ 0,15 Cent).

### Warteschlange

- Dexie-Tabelle `jobs` mit Status pro Foto. Läuft, solange die App offen ist (keine Background-Sync-Garantien unter Android). Beim App-Start und beim `online`-Event wird fortgesetzt.
- Freistellen max. 1 gleichzeitig (WebGPU teilt sich die GPU, 2 bringen kaum etwas), API-Aufrufe max. 3 parallel.

### Lokale Entwicklung und Handy

- HTTPS bzw. ein *secure context* ist Pflicht für Service Worker, Installation und Kamera. Chrome registriert Service Worker **nicht** auf Seiten mit Zertifikatsfehler, ein selbstsigniertes Zertifikat reicht also nicht für den PWA-Test.
- **Weg 1 (empfohlen): USB + `adb reverse tcp:5173 tcp:5173`.** Am Handy `http://localhost:5173` öffnen. `localhost` gilt als secure context → Service Worker, Installation und Kamera funktionieren, und der Origin bleibt stabil (Daten bleiben erhalten).
- **Weg 2 (schnell im WLAN):** `npm run dev -- --host`, am Handy `http://<PC-IP>:5173`. Fotos aufnehmen klappt (File-Input braucht keinen Secure Context), aber ohne Service Worker/Installation. Kein selbstsigniertes Zertifikat: Es bringt für die PWA nichts und verwirrt nur mit Warnungen.
- **Kein Tailscale o. Ä.:** Die Nutzerin ist keine Technik-Nutzerin. Alles, was sie selbst einrichten müsste, fällt weg.
- **Wichtig:** IndexedDB-Daten gehören zum Origin. Für den Alltag der Nutzerin braucht es eine feste HTTPS-Adresse, die sie einfach antippt und installiert, also früher oder später statisches Hosting (z. B. Cloudflare Pages). Bis dahin ist der Stand ein Test-Stand; Daten werden beim Umzug per ZIP-Backup übertragen.

### Umsetzung Phase 1 – Abweichungen und Verschobenes (2026-11-24)

- **Freistell-Interface** gibt den Freisteller als Bild (RGBA-Blob, gleiche Größe wie das Foto) zurück statt einer `Mask`: `segment(photo, onProgress?): Promise<Blob>` in `src/pipeline/segment/types.ts`. Seit 1.6 steckt ormbg dahinter.
- **Jobs:** Status = nächster fälliger Schritt (`waiting → segmenting → classifying → review`, `failed`). Nach „Passt“ wird der Job gelöscht und das Item angelegt (kein Status „gespeichert“). Abgebrochene Schritte laufen nach Neustart einfach erneut. Netzfehler und fehlender API-Key pausieren die API-Schritte mit Hinweis am Job; weiter geht es bei `online`, beim Zurückholen der App in den Vordergrund, nach neuen Fotos oder nach Eingabe des Keys. Andere Fehler → `failed` mit „Erneut versuchen“.
- **Slot** wird nicht vom Modell erfragt, sondern aus der Kategorie abgeleitet (`CATEGORY_SLOT`), damit sich beides nie widerspricht.
- **Backup-Import ersetzt** den ganzen Schrank (nach Bestätigung). Geräte-Flags (`onboarded`, `apiKeySet`) und der API-Key bleiben unberührt. Exportiert werden nur Bilder, die von Items/Outfits referenziert werden.
- **Farbfilter** über Farbfamilien (Hex → Schwarz/Weiß/Grau/Beige/Braun/Rot/Rosa/Orange/Gelb/Grün/Blau/Lila, `src/lib/colors.ts`).
- **Verschoben:** Anlässe in den Einstellungen bearbeiten (Datenmodell und Defaults sind da, UI fehlt; die Schwelle „lange nicht getragen“ ist seit 9.9 änderbar, „Outfits mit diesem Teil“ seit 9.7 ein Knopf); verwaiste Bilder nach Abbruch mitten im Freistellen werden nicht aufgeräumt (Backups lassen sie weg); 429/5xx brauchen „Erneut versuchen“ von Hand.

### Wetter (Open-Meteo, Doku gelesen und Endpunkte getestet 2026-11-24)

- Forecast `https://api.open-meteo.com/v1/forecast` mit `current` (Temperatur, gefühlt, Niederschlag, `precipitation_probability` – funktioniert auch unter `current`, Wettercode, Wind in km/h), `hourly` (gefühlt, Regenwahrscheinlichkeit, Code), `daily` (Min/Max), `timezone=auto`, `forecast_days=2`, `timeformat=unixtime`. CORS `*`, Limit 600 Aufrufe/Minute (Header).
- Geocoding `https://geocoding-api.open-meteo.com/v1/search?name=…&language=de`; ohne Treffer fehlt `results` ganz, unter 2 Zeichen gibt es nie Treffer.
- **[Entscheidung Phase 2]** Engine-Eingabe ist `{ feelsLike, rain }`: Mittel der gefühlten Temperatur über die nächsten 12 Stunden; Regen, wenn in diesem Fenster eine Stunde ≥ 50 % hat, ein Regen-Code kommt oder es gerade regnet. Ohne Wetter (noch kein Ort, offline ohne Cache) laufen die Vorschläge ohne Temperatur-/Regenregeln.
- Ort in `settings.location` (`{ name, region, lat, lon }`, Gerätestandort auf 2 Nachkommastellen gerundet), Wetter-Cache in `settings.weather` (1 h, gerätebezogen, nicht im Backup). Schlägt das Neuladen fehl, bleibt der letzte Stand mit Uhrzeit sichtbar. Geolocation über `platform/location` (nur im secure context, also per `adb reverse`, nicht im WLAN über die IP); die Stadtsuche funktioniert immer.
- **[Entscheidung 2026-11-25] Tagesziel:** feste Orte `settings.location` (Zuhause) und `settings.uniPlace` (Uni), dazu `settings.dayTarget = { day, kind: 'uni' | 'temp', place? }`. Es gilt nur am Tag `day`; danach zählt wieder Zuhause, ein einmaliger Ort ist damit von selbst weg (gerätebezogen, nicht im Backup). Mit Ziel wird für beide Orte geladen; die Engine bekommt die **kältere** der beiden 12-h-Mitteltemperaturen und Regen, wenn er an einem der Orte droht. Keine Abfahrtszeiten (bewusst einfach). Der Cache `settings.weather` ist jetzt eine Liste (bis 4 Orte, je 1 h).
- **[Entscheidung 2026-11-25] Hinweise in der Wetterkarte:** Regen ab 30 % Stundenwahrscheinlichkeit (oder Regen-Code/es regnet gerade) mit erster Stunde und Höchstwert; UV-Hinweis, wenn der höchste stündliche `uv_index` im 12-h-Fenster gerundet über 3 liegt (`uv_index` am 2026-11-25 geprüft, einzelne `null` zählen als 0). Mit zwei Orten nennt der Hinweis den Ort.

### Layering (2026-11-26)

- **[Entscheidung]** Neue Kategorie `sweatjacke` (Slot `layer`). Die Engine kennt Rollen: ein Teil mit Slot `layer` kann Layer sein, die Sweatjacke zusätzlich Oberteil (`LAYER.alsoTop`). Keine neue Dexie-Version nötig (nur ein neuer Enum-Wert). Bereits erfasste Zip-Hoodies stehen als Hoodie/Sweatshirt im Schrank und müssen einmal von Hand auf „Sweatjacke“ umgestellt werden.
- **[Entscheidung]** Layer nur bei bekanntem Wetter unter `LAYER.belowTemp` (20 °C gefühlt) und nicht über Pullover/Hoodie/Sweatshirt/Sweatjacke – außer sie hält in „Kombinieren“ selbst einen fest. Oberkörper-Wärme = max(Oberteil, Layer) + 1 (höchstens 5); der Layer zählt bei Formalität, Farben, Mustern (höchstens ein lautes), Stil, Historie und Vorlieben mit.
- **[Entscheidung]** Pro Grund-Outfit (Oberteil/Unterteil/Kleid/Schuhe) bleibt nur die beste Variante (mit einem Layer oder ohne), damit der Stapel nicht dasselbe Outfit mit und ohne Strickjacke zeigt. `shuffle` filtert zuerst nach Schlössern, dann nach Varianten; `layer: null` hält „ohne“ fest.
- Oberfläche: Outfit-Karte zeigt den Layer neben Oberteil/Kleid; Kombinieren hat eine kompakte Reihe „Darüber“ (Ohne + Layer, mit Schloss). Lookbook, Chat-Karten, Heute (Feedback, Tragen, Speichern) tragen den Layer mit. Chat: eine Sweatjacke ohne Oberteil wird zum Oberteil.
- Anprobe: Layer geht mit; höchstens 4 Kleidungsstücke, bei Oberteil + Unterteil + Schuhe + Jacke fällt der Layer weg (die offene Jacke verdeckt ihn größtenteils), mit Hinweis auf der Seite.
- Shop-Check rechnet ohne Wetter, also ergeben Strickjacken/Blazer/Westen dort keine Outfits; eine Sweatjacke schon (als Oberteil).

### Umsetzung Phase 2 – Kombinier-Engine und Oberfläche (2026-11-24)

- **Engine** in `src/engine/` (rein, alle Zahlen in `weights.ts`): `filters.ts` (harte Filter, Kandidaten, Leer-Grund), `color.ts`, `factors.ts` (Formalität, Schuhe, Wärme, Stil), `history.ts` (Historie, Hoodie-Regeln; `isLongNotWorn` wird auch vom Katalogfilter genutzt), `preferences.ts`, `recommend.ts` (Score, Stapel, Mischen, Jacken-Hinweis).
- **Startgewichte:** Farbe 0,25 · Formalität 0,15 · Wetter-Wärme 0,15 · Vorlieben 0,15 · Schuhe 0,10 · Stil 0,10 · Historie 0,10; Hoodie-Bonus +0,08; Vielfalt −0,15 pro Wiederholung eines Teils (Hoodies −0,075); Lernrate 0,3 (Swipe) bzw. 0,6 („Ziehe ich an“).
- **[Entscheidung]** Harte Temperaturgrenze nur für Ausreißer: Wärme ≥ 3 Stufen neben dem Ideal (Ideal: ≥ 25 °C → 1, ≥ 18 → 2, ≥ 12 → 3, ≥ 5 → 4, darunter 5). **Oberteile** sind von der Kälte-Seite ausgenommen (ein T-Shirt unter dem Mantel ist okay); den Rest bewertet der Wärme-Faktor. Unterteile und Kleider mit Wärme ≤ 2 fallen unter 5 °C raus (Strumpfhosen kennt die App nicht).
- **[Entscheidung]** **Schuhe** werden wie alle Teile nach Anlass und Kälte gefiltert. Bliebe dadurch kein Paar übrig, gelten für Schuhe nur noch Hitze (Stiefel bei 30 °C), Saison (Sandalen im Frost) und Regen (`weatherSensitive`); den Rest bewertet der Schuh-Faktor. So leert ein fehlender Anlass-Tag oder ein Paar Sneaker im Winter nicht den ganzen Stapel, und trotzdem rutschen keine Pumps in „Zuhause“ (ohne Filter hatte die Vielfalts-Regel genau das bewirkt). Saison passt, wenn sie zur gefühlten Temperatur gehört; Teile ohne Saison oder ohne Anlass gehen immer durch.
- **[Entscheidung]** „Höchstens ein auffälliges Muster“ ist ein **harter** Outfit-Filter; `logo` zählt nicht als auffällig, Schuhe zählen nicht mit (sonst verschwinden Hoodie-mit-Logo-Outfits).
- **[Entscheidung]** Neutral: Schwarz, Weiß, Grau, Beige sowie Blau mit Helligkeit < 0,3 (Navy) oder Sättigung < 0,45 (Denim). Schuhfarbe läuft über die Farbharmonie, der Schuh-Faktor bewertet Formalität und Wärme.
- **[Entscheidung]** Hoodie-Regeln gelten für die Kategorie `hoodie` (`HOODIE_CATEGORIES`). Bonus bei Alltag, Zuhause und ohne Anlass; bei Uni/Arbeit nur mit casual Unterteil.
- **[Entscheidung]** Vorlieben werden nicht gespeichert, sondern bei jedem Stapel aus der `feedback`-Tabelle neu berechnet (Replay in Zeitreihenfolge) – kein Schema-Update nötig.
- **Begründung:** bis zu 3 Stichworte in fester Reihenfolge der Aussagekraft (Historie, Vorliebe, Hoodie, Farbe, Wetter, Stil, Anlass). Leerer Stapel → Grund (`{ slot, filter }`) mit deutschem Text und nächster Aktion.
- **Heute:** Stapel wird einmal pro Anlass/Wetter/„Neue Vorschläge“ berechnet und dann nur abgetragen (keine Live-Query, sonst mischt jeder Swipe neu). Outfits, die heute schon gewischt wurden, kommen nicht wieder (`ctx.seen`). Die Seite füllt genau den Bildschirm (kompakte Wetterzeile, Tagesverlauf zum Aufklappen), damit Hochwischen nie mit Seiten-Scrollen konkurriert. Rechts = like, links = dislike, hoch = „Ziehe ich an“ (Feedback + WearLog), dazu Buttons und „Im Lookbook speichern“. Jacken-Hinweis unter 16 °C oder bei Regen mit dem passendsten Mantel/der passendsten Jacke.
- **Kombinieren:** CSS-Scroll-Snap-Karussells, Kleid-Modus (nur wenn Kleider da sind), Schlösser, „Mischen“ = gewichteter Zufall unter den 8 besten passenden Outfits (lockert Anlass/Wetter, wenn die Schlösser sonst nichts übrig lassen).
- **Lookbook:** ein Eintrag pro Kombination und Anlass (`outfitsRepo.save`), gelöschte Teile werden als „nicht mehr im Schrank“ gezählt.
- **Tragen** zählt pro Teil höchstens einmal am Tag (`wearRepo.log`), egal ob über Heute, Kombinieren, Lookbook oder Item-Detail.
- **IDs** über `src/lib/id.ts`: `crypto.randomUUID` gibt es nur im secure context; im WLAN über `http://<PC-IP>` fällt es auf `getRandomValues` zurück, damit Speichern auch dort klappt.
- **Beispielschrank** (`src/dev/`, 29 Teile mit gezeichneten Umrissen) nur im Dev-Server unter Mehr → Einstellungen; per dynamischem Import, nicht im Build (geprüft). Beispiel-Stapel: `docs/beispiel-stapel.md`.

### Umsetzung Phase 3 – Claudia fragen (2026-11-24)

- **Doku (OpenRouter Structured Outputs + Fehler, gelesen 2026-11-24):** Format wie bei der Klassifizierung (`response_format.json_schema`, `strict`, `provider.require_parameters`). Die Doku nennt keine allgemeinen Grenzen des Strict-Modus (verweist auf die Anbieter), deshalb nutzt das Schema nur Pflichtfelder ohne `null`/optionale Felder. Das Default-Chat-Modell listet `structured_outputs` (geprüft über `/models`).
- **[Entscheidung]** Antwort-Schema `{ text, outfits: [{ ids: string[] }] }` statt fester Slot-Felder: Den Slot leitet die App aus dem Katalog ab, so braucht das Schema keine nullbaren Felder. Validierung (`features/chat/claudia.ts`): unbekannte oder nicht aktive IDs fallen weg, pro Slot gewinnt das erste Teil, Kleid schlägt Ober-/Unterteil, ein Outfit ohne (Oberteil + Unterteil) oder Kleid fällt ganz weg, höchstens 3 Outfits. Text ohne Outfit ist erlaubt.
- **[Entscheidung]** Kontext (`features/chat/context.ts`) als kompaktes JSON mit kurzen Schlüsseln (im Systemprompt erklärt) und echten Item-IDs (kein Umschlüsseln). Nur aktive Teile, Farben nur als Namen, Notiz der Nutzerin als `n`, „zuletzt getragen“ in Tagen, Historie 14 Tage, Vorlieben als Listen gemochter/abgelehnter Teile (Gewicht ≥ 0,3 bzw. ≤ −0,3, ohne Paare). Größe: 29 Beispielteile ≈ 6 300 Zeichen (≈ 2 000 Tokens); bei 100 Teilen mit UUIDs grob 8 000 Tokens ≈ 1,6 Cent pro Frage mit dem Default-Modell.
- Systemprompt als eigene Datei `src/features/chat/systemPrompt.md` (per `?raw` geladen). Die letzten 8 Nachrichten gehen als Gesprächsverlauf mit, der Kontext nur mit der neuen Frage.
- **Chat-UI:** Anlass-Chips wie auf „Heute“, Beispielfragen im Leer-Zustand, Eingabe fest über der Navigation. Die Frage wird sofort gespeichert; schlägt der Aufruf fehl, wird sie wieder entfernt und steht erneut im Eingabefeld, darunter die Meldung (kein Key → Link zu den Einstellungen; offline; Limit/Guthaben und Modellfehler über die bestehenden OpenRouter-Meldungen). Outfit-Karten mit „Heute an“ und „Im Lookbook speichern“ (Quelle `chat`); gelöschte Teile werden gezählt wie im Lookbook. „Verlauf löschen“ mit Zwei-Schritt-Bestätigung. Kosten laufen in den Monatszähler.
- **Live-Test (2026-11-24, Standardmodell, 6 Beispielfragen):** Antworten kurz, Deutsch, passend zu Anlass, Wetter und Historie („Hoodie und T-Shirt hattest du gestern an“, Wildleder bei Regen weggelassen); die rote Lederjacke, die es nicht gibt, benennt Claudia ehrlich. 1,2–2 Cent pro Frage. **Fehler gefunden:** Das Modell denkt vor der Antwort (~600 versteckte Tokens), bei `max_tokens: 800` brach die JSON-Antwort ab → Limit auf 2 500 (nur Obergrenze, kostet nicht mehr). Claudia schlägt Jacken/Mäntel mit vor; das ist im Chat gewollt. Der Anprobe-Button an den Chat-Karten kam mit Phase 4.
- Live-Test mit Beispielfragen: `tests/claudia-live.test.ts`, läuft nur mit `OPENROUTER_API_KEY` in der Umgebung (SPEC 7.1 nennt keine Beispielfragen; die sechs Fragen dort sind ein Vorschlag, eine fragt nach einem Teil, das es nicht gibt).

### Umsetzung Phase 3 – Shop-Check (2026-11-24)

- **Gleiche Pipeline:** `prepareCutout` (Freistellen + Zuschnitt) und `classifyCutout` (Vision-Call, Validierung, Kostenzähler) stecken in `pipeline/appQueue.ts` und werden von der Warteschlange und vom Shop-Check benutzt. Der Shop-Check hält Foto, Freisteller und Thumbnail nur im Speicher; erst „Gekauft“ schreibt Bilder und Item (eine Transaktion) und öffnet die Detailseite zum Korrigieren. Bis dahin zeigt die App das Thumbnail über eine Object-URL (`useImageUrl` nimmt `blob:`-URLs direkt).
- **Gleiche Engine:** `outfitsWith(items, kandidat, ctx)` in `engine/recommend.ts` = alle Outfits, die die harten Filter bestehen, das neue Teil enthalten und mindestens `SHOPCHECK.minScore` = **0,65** erreichen (≈ obere Hälfte im Beispielschrank, Median 0,64). Ohne Wetter und Anlass, damit das ganze Jahr zählt; ohne gelernte Vorlieben. Jacken, Lagen und Accessoires ergeben keine Outfits (wie SPEC 6.2) – das Fazit sagt das offen.
- **[Entscheidung]** **Fazit regelbasiert statt zweitem LLM-Aufruf** (`features/shopcheck/assess.ts`): kostet nichts, ist sofort da und ehrlich an die Zahlen gebunden. Stufen: 0 Outfits → „kaum stimmig“, 1–4 → „geht, aber wenige“, ≥ 5 → „passt richtig gut“; dazu Hinweis auf ähnliche Teile. Kann später durch eine Claudia-Antwort ersetzt werden, falls es zu hölzern klingt.
- **Ähnliche Teile:** aktiv, gleicher Slot, gleiche Farbfamilie der Hauptfarbe und dazu gleiche Kategorie oder gleiches Muster; gleiche Kategorie zuerst, höchstens 4.

### Umsetzung Phase 4 – Anprobe (2026-11-24)

- **Doku (OpenRouter Image API, gelesen 2026-11-24):** eigener Endpunkt `POST /api/v1/images` mit `model`, `prompt`, `n`, `aspect_ratio`, `response_format` und `input_references` (Liste von `{ type: 'image_url', image_url: { url } }`, data:-URLs erlaubt). Antwort `{ data: [{ b64_json | url, media_type }], usage: { cost } }`. Abgebrochene oder fehlgeschlagene Generierungen werden laut Doku nicht berechnet. Modelle: `GET /api/v1/images/models` (mit `supported_parameters.input_references.max`), Preise je Anbieter unter `GET /api/v1/images/models/{id}/endpoints` als Liste `{ billable, unit: image|megapixel|token, cost_usd, variant? }`. CORS für `/images` geprüft (Preflight `*`).
- **[Entscheidung]** Images-API statt Bild-Output über Chat Completions: ein Format für alle Bildmodelle, mehrere Referenzbilder offiziell, Preisliste maschinenlesbar. Immer `response_format: 'b64_json'` – eine zurückgegebene `url` läge auf einem Storage-Host außerhalb der CSP. Das Bild wird von Hand aus Base64 dekodiert (`fetch` auf `data:` wäre durch `connect-src` blockiert). Keine neuen Hosts, CSP unverändert.
- **Referenzen:** Avatar-Foto (falls vorhanden) + Freisteller von Oberteil/Unterteil bzw. Kleid, Schuhe und nur auf ausdrückliche Wahl eine Jacke – höchstens 5 Bilder. Alle als JPEG auf Weiß (der Prompt sagt, Boden/Bügel/Hintergrund zu ignorieren, solange 1.6 fehlt), lange Kante 1024 px (gleiche Worker-Funktion wie bei der Klassifizierung), weil jeder Anbieter JPEG nimmt. `aspect_ratio: '2:3'`, `n: 1`.
- **Prompt** als eigene Datei `src/features/tryon/tryOnPrompt.md` (Englisch, weil Bildmodelle damit verlässlicher sind), Inhalt wie SPEC 8. Die App setzt die Personen-Zeile und die nummerierte Liste der Referenzen ein.
- **[Entscheidung]** **Avatar** als Einstellung `avatar` = `{ kind: 'photo', imageId }` oder `{ kind: 'placeholder' }`. Das Foto wird wie Katalogfotos auf 1600 px verkleinert und liegt in `images`; es geht mit ins Backup. Die **Platzhalter-Figur** ist kein Bild, sondern eine Beschreibung im Prompt (neutrale, gesichtslose, hellgraue Schaufensterfigur); in der App steht dafür eine SVG-Silhouette. Spart ein Asset und einen Bildplatz; Nachteil: Die Figur sieht von Bild zu Bild etwas anders aus.
- **[Entscheidung]** **Cache** = gleiche Teile (`outfitKey`, Anlass egal, Jacke zählt mit) + gleiche Avatar-ID (Bild-ID des Fotos bzw. `placeholder`). Ein neues Avatar-Foto bekommt eine neue ID, alte Anproben gelten dann nicht mehr als Treffer. Das Bild hängt an einer vorhandenen Outfit-Zeile mit diesen Teilen (zuerst die mit Anprobe, dann irgendeine), sonst an einer neuen mit `saved: false` – so taucht sie nicht im Lookbook auf. „Neu generieren“ ersetzt das Bild an derselben Zeile und löscht das alte.
- **Kostenschätzung** aus der Preisliste: teuerster Anbieter (wir wählen den Anbieter nicht), Basispreis ohne Variante bzw. bei nur Varianten die kleinste Größe, Eingabebilder werden mitgezählt. Token-Preise brauchen eine Annahme: 1 600 Ausgabe-Tokens pro Bild (Google nennt 1 120 für 1K, OpenAI ~1 400–1 600 für ein Hochformat in mittlerer Qualität), 600 pro Eingabebild, 400 Text – im Code als `shortcut` markiert, nach den ersten echten Läufen mit `usage.cost` abgleichen. Die Schätzung steht auf dem Knopf („Anprobieren (ca. 4,50 Cent)“); der Tipp ist die Bestätigung. Ohne Preis (offline, Modell ohne Preisliste) startet keine Anprobe. Die echten Kosten laufen in den Monatszähler und stehen unter dem Bild.
- **Laufzeit:** Die Generierung läuft in einem Modul außerhalb der Seite (`features/tryon/runner.ts`), höchstens eine pro Outfit + Avatar. Die Nutzerin kann die Seite verlassen, das Ergebnis landet trotzdem in der DB. Timeout 3 Minuten, „Abbrechen“ bricht den Request ab (keine Fehlermeldung). **Ungeprüft:** Die Doku sagt nur, dass abgebrochene Generierungen nicht berechnet werden – ob ein Abbruch im Browser die Generierung beim Anbieter wirklich stoppt, ist offen; der Kostenzähler sieht nur fertige Bilder. Abbruch und Timeout werden nicht mehr als „offline“ gemeldet (`request()` reicht den Abbruchgrund durch). **Grenze:** Wird die App während der Generierung geschlossen, ist das Bild verloren.
- **Einstiege:** 👗 auf „Heute“ (oberste Karte), in „Kombinieren“, an Chat-Karten und im Lookbook. Alle führen auf `/anprobe?top=…&bottom=…&shoes=…&source=…`; die Jacke wählt sie dort per Chip. Das Lookbook zeigt das Anprobe-Bild statt der Freisteller-Karte, wenn eins an diesem Eintrag hängt.
- **Bildmodell – Vorschlag, wartet auf Bestätigung** (Preise 2026-11-24 aus `/images/models/…/endpoints`; alle nehmen mindestens 10 Referenzbilder):

  | Modell | Preis pro Anprobe (5 Bilder rein, 1 raus) | Einschätzung |
  |---|---|---|
  | `google/gemini-nano-banana-2.1` (Default) | ≈ 3,4–4,5 Cent (30 $/Mio. Bild-Tokens, ~1 120 Tokens bei 1K) | Günstig, gut im Bearbeiten mit Referenzen, bis 14 Bilder. |
  | `bytedance-seed/seedream-5-5` | 2 Cent + 0,8 Cent pro Eingabebild ≈ 5–6 Cent (exakter Stückpreis) | Starke Personen-/Produkttreue, bis 10 Bilder. |
  | `google/gemini-3-pro-image` | ≈ 13–14 Cent (120 $/Mio., ~1 120 Tokens) | Beste Detailtreue bei Logos/Text, deutlich teurer. |

  **Erste echte Anprobe (2026-11-24, Freigabe der Nutzerin):** Standardmodell, Platzhalter-Figur + rotes Shirt (1 Referenz): 16 s, JPEG (273 KB), **4,68 Cent** laut `usage.cost`. Schätzung damals 4,50 Cent → Annahme auf 1 600 Tokens angehoben. Ergebnis gut: Shirt in Farbe und Schnitt getroffen, Schaufensterfigur wie beschrieben; Hose und Schuhe hat das Modell ergänzt (neutral grau), weil keine angegeben waren. Mit Avatar-Foto und 5 Referenzen noch nicht getestet. Live-Test: `tests/tryon-live.test.ts` (Platzhalter-Figur + rotes Shirt, Ergebnis als Datei, `IMAGE_MODEL` überschreibt das Modell).
- **Verschoben:** Preis pro Bild im Modellfeld der Einstellungen (steht nur auf der Anprobe-Seite); Anprobe-Bild teilen/speichern in die Galerie; Jacke auch auf der Outfit-Karte zeigen.

### Modellverwaltung (2026-11-24, Wunsch des Nutzers)

- Statt drei Freitextfeldern: **„Meine Modelle“** (Einstellung `myModels`, Liste von IDs) plus Zuordnung pro Aufgabe (`models`, wie bisher). Suche über die OpenRouter-Modellliste (alle Wörter müssen in Name oder ID vorkommen, nur Modelle, die mindestens eine Aufgabe können, höchstens 20 Treffer), „Hinzufügen“ legt das Modell in die Liste, Chips „Erkennen / Chat / Anprobe“ ordnen zu. Jede Aufgabe hat genau ein Modell; ein ersetztes Modell bleibt in der Liste. Entfernen geht nur bei Modellen ohne Aufgabe. „Alle Aufgaben auf Standard zurücksetzen“ leert `models`.
- **[Entscheidung]** Bildmodelle werden nur für die Anprobe angeboten, auch wenn sie laut Liste Structured Outputs können (langsam und teuer für Text). Erkennen braucht Bild-Input + Structured Outputs, Chat Structured Outputs.
- Preis-Hinweise: Erkennen ≈ 1 500/400 Tokens, Chat ≈ 5 000/1 000 Tokens (live gemessen ~5 200 Eingabe inkl. Kontext, bis ~800 Ausgabe inkl. Denken); Bildpreise stehen vor jeder Anprobe.

### Android-App (Phase 5, Doku gelesen 2026-11-24)

- **[Entscheidung]** **Capacitor 8 statt TWA/Bubblewrap.** Eine TWA ist nur ein Chrome-Tab im App-Gewand: Die Daten lägen weiter im Chrome-Profil („Chrome-Daten löschen“ wäre wieder alles weg), und sie braucht eine gehostete HTTPS-Adresse mit Digital Asset Links. Capacitor packt die bestehende Vite-App ins System-WebView; IndexedDB liegt im privaten App-Speicher und verschwindet nur beim Deinstallieren. Kein Play Store, die APK wird direkt installiert. Die Web-/PWA-Version bleibt unverändert lauffähig.
- **appId `app.claudia`**, Name „Claudia“. Versionen: Capacitor 8.6, minSdk 24, compileSdk/targetSdk 36, AGP 8.13, Gradle 8.14.3, JDK 21.
- **[Entscheidung]** **Build in Docker** (`npm run apk` → `scripts/build-apk.mjs`): `build:native`, `cap sync android`, dann Gradle im Image `ghcr.io/cirruslabs/android-sdk:36` (passt zu compileSdk 36, bringt JDK 21 mit; Gradle-Cache im Docker-Volume `claudia-gradle`). Der PC braucht nur Docker Desktop, kein JDK und kein Android Studio. Alternative ohne Docker: `android/` in Android Studio (Otter 2025.2.1 oder neuer) öffnen und dort bauen. `android/` liegt im Repo (so empfiehlt es Capacitor; eigene Änderungen an Manifest, Gradle, Icons).
- **Signieren von Anfang an:** Release-Keystore (PKCS12, RSA 4096, 100 Jahre) und `signing.properties` liegen außerhalb des Repos in `~/.claudia-signing` (`CLAUDIA_SIGNING_DIR` überschreibt), angelegt per `npm run apk:keystore` mit Zufallspasswort, read-only in den Container gemountet. `.gitignore` schließt `*.jks`, `*.keystore`, `signing.properties` und `apk/` aus. Ohne Keystore baut das Skript eine Debug-APK mit `DEBUG-NICHT-AN-DIE-NUTZERIN` im Dateinamen (anderer Schlüssel → Wechsel nur über Deinstallieren = Daten weg). Anleitung und Sicherung: `docs/apk-bauen.md`.
- **Versionen:** versionCode = Anzahl Git-Commits (steigt mit jedem Commit, sonst lehnt Android das Update ab), versionName aus `package.json` (jetzt 1.0.0). Übergabe als Gradle-Properties, nicht als Datei.
- **Build-Modus `build:native`** = `vite build --mode native`: ohne vite-plugin-pwa (kein Service Worker, kein Manifest), eigene CSP `NATIVE_CSP_DIRECTIVES` (gleiche Hosts, `manifest-src 'none'`, getestet). Capacitors Bridge-Skript kommt per `addDocumentStartJavaScript`, nicht inline, und Plugin-Aufrufe laufen nicht über `fetch` → keine Lockerung nötig. **Abweichung vom Plan:** `base` bleibt `'/'` statt `'./'`: Das WebView liefert die App unter `https://localhost/` aus, absolute Pfade funktionieren; mit `'./'` würde ein Neuladen auf einer Unterseite (`/schrank/…`) die Skripte unter `/schrank/assets/` suchen.
- **CORS** mit Origin `https://localhost` am 2026-11-24 geprüft: OpenRouter (`/chat/completions`, `/images`, `/key`, `/models`) und Open-Meteo (Forecast, Geocoding) antworten mit `Access-Control-Allow-Origin: *` → kein `CapacitorHttp`.
- **[Entscheidung]** **Plugins (alle MIT):** `@capacitor/app` (Zurück-Taste), `@capacitor/filesystem` + `@capacitor/share` (Backup-Export), `@aparajita/capacitor-secure-storage` (API-Key). Community-Plugin, weil Capacitor kein offizielles Secure-Storage hat (das von Ionic ist kostenpflichtig/Enterprise): gepflegt (v8.0.1 für Capacitor 8, Sept. 2026), MIT, verschlüsselt mit einem Schlüssel im Android-Keystore. **Bewusst weggelassen:**
  - `@capacitor/camera`: Capacitors WebView öffnet für `<input type=file capture>` die Kamera-App (ohne CAMERA-Berechtigung, nur `<queries>` für `IMAGE_CAPTURE` im Manifest) und für `multiple` die Galerie. Am Gerät bestätigen (Checkliste).
  - `@capacitor/geolocation`: Capacitor beantwortet die `navigator.geolocation`-Anfrage des WebViews selbst mit der Android-Berechtigung (ab Android 12 reicht „ungefähr“). `platform/location.ts` bleibt gleich.
  - `@capacitor/keyboard`: `resize: 'body'` gibt es laut Doku nur unter iOS. Unter Android übernimmt das eingebaute SystemBars-Plugin von Capacitor 8 die Tastatur: Es setzt bei offener Tastatur das Padding des WebViews auf die Tastaturhöhe.
- **Berechtigungen:** nur `INTERNET` und `ACCESS_COARSE_LOCATION` (Wetter braucht nur 2 Nachkommastellen). Die Plugins bringen keine eigenen mit (Manifeste geprüft; in der fertigen APK per `aapt2 dump badging` bestätigt). Dazu kommt nur `app.claudia.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` von AndroidX Core – eine app-interne Signatur-Berechtigung, die die Nutzerin nie sieht; bleibt drin. **[2026-11-30]** Dazu `VIBRATE` (normale Berechtigung, keine Abfrage) für den kurzen Haptik-Tick beim Swipen (`platform/haptics.ts`, `navigator.vibrate`).
- **Erster Build (2026-11-24):** `claudia-1.0.0-58.apk`, **3,4 MB**, signiert (`CN=Claudia`, SHA-256 `55a58c8b…31b2c4`). Erster Lauf ~7 min Gradle (Abhängigkeiten), danach schneller. **Fund:** `services.gradle.org` lädt aus Docker Desktop nur mit 60–150 KB/s (Host: 3 MB/s, `dl.google.com` im Container 12 MB/s) → das Skript lädt die Gradle-Distribution (`-bin` statt `-all`) einmal auf dem Host nach `~/.claudia-gradle-dist` und legt sie in den Wrapper-Cache. `allowBackup="false"`: Android-Cloud-Backup ist auf 25 MB begrenzt (der Schrank ist größer) und könnte den Keystore-verschlüsselten Key nicht wiederherstellen; gesichert wird per ZIP.
- **Edge-to-Edge:** targetSdk 36 erzwingt es ab Android 15. `viewport-fit=cover` steht schon in `index.html`, alle Seiten nutzen `env(safe-area-inset-*)` (`ui/Page.tsx`, Navigation, Heute). SystemBars (Default `insetsHandling: 'css'`) reicht die echten Werte ab WebView 140 an `env()` durch, darunter polstert es das WebView selbst.
- **Zurück-Taste** (`app/useHardwareBack.ts` über `platform`): in der App-Historie zurück; ohne Historie auf eine andere Seite → „Heute“; erst auf „Heute“ ohne Historie App schließen. Es gibt keine Overlay-Sheets/Dialoge (Bestätigungen stehen inline), deshalb muss Zurück nichts schließen.
- **Plattform nativ:** Key über Secure Storage, `persist()` → immer „dauerhaft“, Backup-Export schreibt die ZIP in Stücken von 3 MB (Base64 über die Bridge) in den Cache und öffnet das Teilen-Menü (Drive, Mail …); Import über die normale Dateiauswahl. Auf der Backup-Seite heißt der Knopf jetzt „Sicherung speichern“ (statt „herunterladen“, passt für beides).
- **Icon/Splash** als Vektoren aus `public/logo.svg` (adaptives Icon mit Monochrom-Variante, Splash in Hell/Dunkel), kein PNG-Generator. Shortcut: Android 7.x (API 24/25) zeigt noch das Capacitor-Standard-Icon.
- **Umzug PWA → APK:** über die ZIP-Sicherung (`docs/umzug-pwa-apk.md`); den API-Key gibt die Nutzerin in der APK neu ein (er ist nie im Backup).

### Phase 6 – Gürtel, Farbtyp, Claudia anpassen (2026-11-26)

- **[Entscheidung 6.1]** `Item.beltLoops?: boolean` („Mit Gürtel tragbar“), nur bei Unterteilen im Tag-Editor. Feld ist nicht indiziert → **keine neue Dexie-Version**; alte Teile haben es nicht (= nein) und werden bei Bedarf von Hand umgestellt. Die Klassifizierung fragt es für jedes Teil ab (Strict-Schema ohne optionale Felder), `validateDraft` behält es nur bei Slot `bottom`. Gürtel sind normale Katalogteile (`guertel`, Slot `accessory`). Annahme „nur Unterteile“ bestätigt; Taillengürtel am Kleid später.
- **[Entscheidung 6.2]** Gürtel ist **kein Score-Faktor** und steht nicht in `piecesOf`: Die Engine scort wie bisher und hängt danach mit `pickBelt` (`engine/belt.ts`) den passendsten Gürtel an (`Pieces.belt`). Scores, Reihenfolge und Stapel sind mit und ohne Gürtel identisch (Test). Regeln: nur aktive Gürtel, nur bei Unterteil mit `beltLoops`, Anlass wie bei allen Teilen; Farbe gleiche Farbfamilie wie die Schuhe (zuerst) oder neutral – ein brauner Gürtel geht also nur zu braunen Schuhen; Formalität höchstens `BELT.maxFormalityGap` = 1 Stufe neben dem **Unterteil**; dann kleinste Formalitätslücke, gelernte Vorliebe, ID (deterministisch). Ohne Schuhe nur neutrale Gürtel.
- „Mischen“: `locks.belt` = ID hält den Gürtel fest (nur Unterteile mit Schlaufen kommen in Frage, Farbe/Formalität egal – ihre Wahl), `null` = ohne. `seen` ignoriert Gürtel-IDs, damit ein heute gewischtes Outfit mit Gürtel im Feedback nicht wiederkommt. Shop-Check für einen neuen Gürtel zählt alle guten Outfits mit Schlaufen-Unterteil, zu denen er nach den Regeln passt (nicht nur dort, wo er vorhandene Gürtel schlägt).
- **[Entscheidung 6.3]** `OutfitItems.belt?: Id` als eigenes Feld (wie `layer`) statt im Array `accessories` – einfacher für Karte, Anprobe und Chat; `outfitKey` nimmt den Gürtel mit (Keys werden immer zur Laufzeit berechnet, bestehende Einträge bleiben gültig). Oberfläche: schmaler Streifen zwischen Oberteil und Unterteil auf der Outfit-Karte; Kombinieren-Reihe „Gürtel“ (Ohne + Gürtel, Schloss) nur bei Unterteil mit Schlaufen; Heute/Lookbook/Chat/Tragen/Feedback tragen ihn mit. Chat: Kontext-Schlüssel `g`, ein Gürtel ohne Schlaufen-Unterteil fällt bei der Validierung weg. Anprobe: Gürtel als Referenz („worn through the belt loops“); bei mehr als 4 Kleidungsstücken fällt zuerst der Gürtel, dann der Layer weg, mit Hinweis. Shop-Check: ein Gürtel bekommt ein Fazit mit Outfit-Zahl wie Ober-/Unterteile.
- **[Entscheidung 6.5]** Profil als Einstellung `profile` (`ColorProfile` in `types/domain.ts`: Unterton, Hautton, Kontrast, Haar, Augen, Farbtyp, `source`, `updatedAt`), Schalter `profileInChat` / `profileInEngine` (fehlt = an). Haar- und Augenfarbe als feste Enums (Haar 7, Augen 5 Werte), damit das Analyse-Schema daraus entsteht. Seite „Mein Farbtyp“ (`/mehr/farbtyp`): Chips je Merkmal; ohne Profil wird erst gespeichert, wenn jede Zeile gewählt ist; jede Änderung von Hand setzt `source: 'manual'`; Löschen mit zweitem Tipp. Geht als normale Einstellung ins Backup (Round-Trip-Test).
- **Doku 6.6 (OpenRouter, gelesen 2026-11-26):** Structured Outputs unverändert (`response_format.json_schema` mit `strict`, `require_parameters` empfohlen, Strict ist je Anbieter „best effort“ → Antwort weiter als `unknown` validieren). Bild-Input: PNG/JPEG/WebP/GIF, Grenzen je Modell, Text vor dem Bild empfohlen (so gebaut). `usage.cost` kommt weiter mit, ist aber optional typisiert. ZDR wäre per `provider: { zdr: true }` möglich; **nicht eingeschaltet**, weil dann je nach Modell gar kein Anbieter übrig bleibt und die Analyse fehlschlägt – offene Entscheidung für Louis.
- **[Entscheidung 6.6, Wunsch des Nutzers]** Die Farbanalyse läuft mit einem **starken Bildmodell als eigene Aufgabe „Farbanalyse“** (`models.analyze`, Default `anthropic/claude-opus-5.5`, 4 $/20 $ pro Mio. Tokens ≈ 3–4 Cent pro Analyse, einmalig) statt mit dem günstigen Erkennungsmodell; in den Einstellungen wie die anderen Aufgaben umstellbar (Bild-Input + Structured Outputs). Neben den Enum-Merkmalen liefert sie eine **ausführliche Farbanalyse als Text** (`profile.analysis`, Deutsch, 8–14 Sätze: Unterton, Kontrast, beste Farben, Neutraltöne, Metalle, Intensität, was nicht ans Gesicht), die Claudia im Chat als Kontext bekommt und die auf „Mein Farbtyp“ zum Nachlesen steht. Ablauf: nur mit Foto-Avatar und Key; Tipp → Hinweis (Foto geht einmal an OpenRouter, Tageslicht/kein Filter, Kostenschätzung aus der Preisliste) → „Jetzt erkennen“ → Vorschlag mit „Passt“/„Lieber nicht“. Ändert sie danach ein Merkmal von Hand, bleibt der Text, ihre Auswahl gilt. Eine unvollständige oder unbekannte Antwort ergibt keinen Vorschlag. **Eigenes Nahfoto (Wunsch des Nutzers):** Für die Analyse kann sie direkt ein Foto aufnehmen oder aus der Galerie wählen (Gesicht, Haare, Augen nah dran, Tageslicht, kein Filter); das Avatar-Foto ist nur noch die Alternative. Ablauf: „Farbtyp erkennen …“ → Tipps und Fotowahl → Vorschau mit Hinweis (geht einmal an OpenRouter, wird **nicht gespeichert**, Kosten) → „Jetzt erkennen“. Damit geht die Analyse auch ohne Foto-Avatar. Das Foto geht mit höchstens 1600 px raus. Im Chat gelten bei Widerspruch die (von Hand geänderten) Merkmale vor dem Analysetext (Systemprompt). Ein ungültiges Profil (z. B. aus einem fremden Backup) schaltet „steht dir“ ab statt den Stapel zu brechen. **Noch nicht live getestet** (6.6b; kostet Geld, braucht ein echtes Foto).
- **[Entscheidung 6.7]** Faktor **„steht dir“** (`engine/suits.ts`): Hauptfarbe von Oberteil, Kleid und Layer (nicht Hose, nicht Schuhe) gegen die Palette des Farbtyps (`PALETTES` in `weights.ts`, 12–13 typische Farben inkl. Neutraltöne je Typ; Prüfung mit dem Beispielschrank: Stapel bleiben bei jedem Typ voll mit gleich vielen Hoodies, Winter bekam danach ein kühles Mittelgrau). Abstand im Lab-Farbraum zur nächsten Palettenfarbe, Score = 1 − ΔE/40 (mind. 0), Mittel über die Teile; Begründung „steht deinem Farbtyp“ ab 0,75. **Startgewicht 0,10**; nur mit Profil und `profileInEngine` – dann schrumpfen die übrigen Faktorgewichte auf ×0,9, damit die Skala (und `SHOPCHECK.minScore`) gleich bleibt. Ohne Profil ist alles exakt wie vorher (Test mit festgenagelter Zahl und identischem Stapel). Wirkt in Heute, Kombinieren („Mischen“) und Shop-Check. Begründungsreihenfolge: nach Hoodie, vor Farbharmonie. `tests/sample-stacks.test.ts` läuft unverändert (ohne Profil).
- **[Entscheidung 6.8]** Chat-Kontext bekommt den Block `profil` nur bei `profileInChat` (fehlt sonst ganz): Farbtyp und Merkmale als deutsche Labels, dazu `analyse` (der ausführliche Text aus der Foto-Analyse, falls vorhanden). Systemprompt: Farbberatung darauf stützen, nie über Aussehen/Haut/Körper urteilen, Farbtyp ist ein Hinweis, kein Verbot. Größe: ~150 Zeichen plus Analyse (≤ 3 000 Zeichen, ≈ 0,1–0,2 Cent mehr pro Frage).
- **[Entscheidung 6.9]** Regler als **Multiplikatoren** in der Einstellung `tuning` (`{ knob: Zahl }`), Engine-Parameter `ctx.tuning` (unbekannt, wird in `resolveWeights` geprüft). Whitelist `KNOBS` (`engine/tuning.ts`): Farbe, Formalität, Wetter, Vorlieben, Schuhe, Stil, Historie, „steht dir“, Hoodie-Bonus, Vielfalt. Grenzen `TUNING` in `weights.ts`: 0,25×–3×, ein Schritt „mehr“/„weniger“ = ×1,5 bzw. ÷1,5. Unbekannte Regler, Nicht-Zahlen und Ausreißer werden verworfen bzw. begrenzt; „steht dir“ wirkt nur mit Profil. Faktorgewichte werden nach dem Multiplizieren auf ihre Default-Summe normiert; **ohne Anpassung bleiben die Gewichte bitgenau wie vorher** (Test). Shop-Check bleibt an allen Grenzen plausibel (jeder Regler einzeln auf 0,25× und 3× → ein weißes T-Shirt ergibt weiter Outfits; Test). CLAUDE.md präzisiert.
- **[Entscheidung 6.10]** Merkzettel als Einstellung `claudiaNotes` (`features/memory/notes.ts`): höchstens 10 Notizen à 200 Zeichen, Ziel `chat` oder `anprobe`, beim Lesen immer geprüft (Speicher und Backup gelten als nicht vertrauenswürdig). Chat-Notizen hängen als abgegrenzter Block **hinter** den unveränderten Systemprompt („Deine Regeln oben haben immer Vorrang“), Anprobe-Notizen hinter die Regeln von `tryOnPrompt.md` (englischer Satz, Notizen deutsch, Regeln haben Vorrang). Seite „Was Claudia sich merkt“ (`/mehr/claudia`): Notizen bearbeiten/löschen, geänderte Regler in Klartext ohne Zahlen („Hoodies: kommen öfter“, „…: viel weniger wichtig“) mit „Zurücksetzen“ je Regler, „Alles zurücksetzen“ mit zweitem Tipp. Notizen von Hand anlegen geht nicht (nur über Claudia). Beides geht ins Backup (Round-Trip-Test).
- **[Entscheidung 6.11]** Chat-Antwort hat das Pflichtfeld `changes` (höchstens 3, leer bei normalen Fragen), jedes mit nur Pflichtfeldern `{ kind: note|weight|reset, text, target: chat|anprobe|keine, knob: KNOBS|keine, direction: mehr|weniger|standard }` (Strict-Modus ohne optionale Felder, Doku 6.6). Zusätzlich zu `note`/`weight` gibt es `reset` (alles vergessen) für „Mach alles wieder normal“. `validateChanges` lässt nur vollständige, freigegebene Änderungen durch. Die Nachricht speichert sie mit Status `open/accepted/declined`; die Chat-Seite zeigt je Änderung eine Karte „Claudia möchte sich merken: …“ / „Claudia möchte umstellen – Hoodies: kommen öfter“ mit „Übernehmen“/„Lieber nicht“. Erst der Tipp schreibt `claudiaNotes` bzw. `tuning` (eine Transaktion, liest die Nachricht frisch, jede Karte nur einmal). Kontext enthält `merkzettel` und `regler` (nur Richtung, keine Zahlen). Systemprompt: Änderungen nur vorschlagen, wenn sie sagt, wie Claudia anders vorschlagen soll; Liste der Regler in Worten; nicht so tun, als sei es schon passiert. **Live noch ungetestet (6.12).**
- **[2026-11-26, Wunsch des Nutzers] Abgelehnte Looks** (`/mehr/abgelehnt`): direkt aus der Tabelle `feedback`, ein Eintrag pro Teile-Kombination, deren letztes Urteil „Nein“ ist (ein späteres Gefällt-mir/Anziehen zählt als umentschieden). „Doch okay“ löscht die Nein-Einträge (Vorliebe wieder neutral), „Gefällt mir doch“ macht sie zu „like“ (gleicher Zeitpunkt, die Lern-Wiederholung bleibt in Reihenfolge). Kein neues Speicherfeld.
- **[2026-11-26, Wunsch des Nutzers] Shop-Check im Chat:** Foto-Knopf neben dem Eingabefeld (Aufnehmen/Galerie). **Ohne Freistellen:** Für eine Einschätzung geht das (verkleinerte) Originalfoto direkt an das Erkennen-Modell, mit eigenem Prompt-Satz („unbearbeitetes Foto, nur das Teil im Fokus, Hintergrund/Personen/Preisschilder ignorieren“); danach `outfitsWith` + `similarItems`. Gilt auch für die Shop-Check-Seite. Das Teil wird ein vorübergehendes Item mit ID `neu-…` an der Nachricht (`ChatMessage.newPiece`, nur das Vorschaubild liegt in `images`, geht mit der Nachricht bzw. „Verlauf löschen“ weg und mit ins Backup). Kontext-Block `neuesTeil` (gleiche Kurzschlüssel wie `teile` + `guteOutfits`, `beispiele`, `aehnlich`); er bleibt drin, solange die Foto-Nachricht unter den letzten 8 Nachrichten ist → Rückfragen gehen. Claudia darf Outfits mit dem neuen Teil zeigen (Karte „mit dem neuen Teil“, ohne Tragen/Speichern/Anprobe, weil es nicht im Schrank ist). Neues Pflichtfeld `suchen` (≤ 3 `{ text, query }`): Gegenvorschläge als Knöpfe, die `https://www.google.com/search?q=…` als normalen Link öffnen (am Handy im System-Browser, Capacitor öffnet fremde Adressen außerhalb der App – **am Gerät noch prüfen**). Kein `fetch` an Google, CSP unverändert. Das Foto in der Nachricht sagt klar „Nur zur Einschätzung – nicht in deinem Schrank“; „Gekauft – in den Schrank“ (Chat und Shop-Check-Seite) schickt das Foto durch die normale Schrank-Warteschlange (freistellen, erkennen, Prüf-Screen), danach steht im Chat „Kommt in deinen Schrank – prüfen“ (`ChatMessage.pieceAdded`). Kostet dann ein zweites Erkennen (≈ 0,04 Cent), dafür vom Freisteller. Such-Vorschläge kommen nur, wenn ein Teil eher nicht passt oder etwas fehlt. Kosten: Erkennen ≈ 0,04 Cent + eine Chat-Frage. Live mit echtem Key noch ungetestet.
- **[2026-11-26, Wunsch des Nutzers]** Schrank-Leisten („Filter“, „Alle, Oberteil …“, Kategorien) und die Anlass-Chips im Chat sitzen fest über der unteren Navigation in Daumennähe; das Filter-Feld klappt nach oben auf.

### Phase 7 – Kalender, Reisen, Erinnerungen (Planung 2026-11-26)

- Plan und Schritte: `PLAN.md` Phase 7. Ausgangspunkt ist der Feature-Vergleich mit Pureple, Cladwell und Nouva (`reports/Feature Ideen aus Outfit Apps.md`).
- **[Entscheidung, Louis]** Die Wasch-Erinnerung 7 Tage vor Abreise kommt **auf zwei Wegen**: in der APK als Android-Benachrichtigung über `@capacitor/local-notifications` (neue Berechtigung `POST_NOTIFICATIONS`, Doku in 7.12) und immer zusätzlich als Karte auf „Heute“. Die PWA hat nur die Karte, weil sie im Web keine Benachrichtigungen planen kann.
- **[Entscheidung, Louis]** Reiseteile sind **ab 3 Tage vor Abreise bis Reiseende** für Alltagsvorschläge gesperrt (`TRIP.reserveDaysBefore`). Eine Sperre ab der Erinnerung (7 Tage) hätte die Stapel bei unter 100 Teilen zu dünn gemacht.
- **[Entscheidung, Louis]** Die Packliste enthält die Kleidung aus den geplanten Outfits plus Jacke und dazu eigene Punkte. Diese Punkte lassen sich als Vorlage (`packTemplate`) für die nächste Reise merken. Claudia ergänzt per Chat keine Punkte.
- **[Entscheidung]** Fotos und freie Notizen („wo, mit wem“) hängen am Tragen-Eintrag (`WearLog`), nicht am Outfit: Ein Outfit kann öfter getragen werden, die Erinnerung gehört zum Tag.
- **[Entscheidung 7.1]** Duplikat-Hinweis (`engine/duplicates.ts`): gleiche Kategorie, gleiches Muster und Hauptfarbe im Lab-Abstand ≤ `DUPLICATE.maxDeltaE` = 12. Shop-Check-Seite und Chat zeigen „Du hast schon fast das Gleiche“ mit Vorschaubild vor dem Fazit; das Fazit rät dann ab („überleg dir gut …“). Duplikate erscheinen nicht noch einmal unter „Ähnliches“. Chat-Kontext `neuesTeil.fastGleich`. **Grenze 12 ist geschätzt**, nicht mit echten Fotos kalibriert (erkannte Farben schwanken mit dem Licht).
- **[Entscheidung 7.2]** Dexie **Version 2** nur mit den neuen Tabellen `trips` (`id, start, end`) und `plans` (`id, date, tripId`); keine Daten-Migration nötig, die neuen `WearLog`-Felder `note`/`photoIds` sind nicht indiziert (Upgrade-Test v1→v2). Datumsfelder als lokale Tage `YYYY-MM-DD` wie `WearLog.date`. Typen `Trip`/`Plan` in `types/domain.ts`; nicht indizierte Felder dürfen sich in 7.8/7.9 ohne neue Version ändern. Backup-Format **Version 2**: `trips`, `plans`, Erinnerungsfotos; ein älteres Claudia lehnt solche Dateien ab, statt Reisen stillschweigend zu verlieren; v1-Dateien gehen weiter. `packTemplate` ist eine normale Einstellung und reist mit.
- **[Entscheidung 7.3/7.4]** Erinnerung an einen Tag: Seite `/kalender/erinnerung/:id` (Notiz speichert beim Verlassen des Felds, Fotos verkleinert wie Teile-Fotos, Löschen mit zweitem Tipp); nach „Heute anziehen“ auf „Heute“ eine überspringbare Karte „Foto oder Notiz dazu?“. Kalender `/kalender` (unter Mehr und als Kalender-Knopf oben auf „Heute“): Monatsraster ab Montag, Punkt = getragen, Ring = geplant; ein Tag zeigt Getragenes (Link zur Erinnerung) und Geplantes (Verschieben, Löschen mit zweitem Tipp). Planen eines Tages über den **System-Datumswähler** (`input type=date` + `showPicker()`, ab heute) im Lookbook, beim Kombinieren und am Vorschlagsstapel. **Datumswähler am Handy noch prüfen.**
- **[Entscheidung 7.6]** Reise-Planer `planTrip(items, days, ctx)` (`engine/trip.ts`): gierig Tag für Tag, je Anlass ein Outfit mit dem Wetter des Tages; Rang = Score + „Koffer“ (`TRIP.suitcase` = 0,3 × Anteil der Teile, die schon eingeplant sind). Kein Outfit doppelt, jedes Teil höchstens `TRIP.maxUses` = **4**-mal (3 war mathematisch zu eng: 7 verschiedene Outfits brauchen dann mindestens 3 Teile je Platz). Bleibt für einen Tag nichts innerhalb der Grenze, darf ein Teil öfter vorkommen, statt dass der Tag leer bleibt. Beispielschrank: 3 Tage → 5 Teile (ohne Koffer 6), 7 Tage → 7 Teile, 10 Tage → 9 Teile, Durchschnittsscore sinkt kaum (0,83 → 0,80). Der Koffer ist kein Score-Faktor in `scoreOutfit`, nur ein Rang im Planer; Alltagsstapel bleiben unverändert.
- **[Entscheidung 7.10]** `engine/reserve.ts`: `reservedItemIds(trips, plans, today)` = alle Teile aus den Plänen einer Reise von `TRIP.reserveDaysBefore` = 3 Tagen vor Abreise bis zum letzten Reisetag. `everydayItems` wendet das an: davor ohne Reiseteile, **auf der Reise selbst nur die Reiseteile** (sie hat nur den Koffer dabei; „Doch was anderes“ auf „Heute“ bleibt so sinnvoll). Gilt für den Stapel auf „Heute“, „Mischen“ (gesperrte Teile nur, wenn sie festgehalten sind) und den Shop-Check (Seite und Chat). Kombinieren zeigt Reiseteile weiter mit dem Hinweis „für deine Reise eingeplant“, der Schrank mit einem Kalender-Symbol. Chat-Kontext `fuerReise` (IDs), der Systemprompt sagt, sie nicht für den Alltag vorzuschlagen.
- **[Entscheidung 7.7, Louis]** Wetter am Reiseziel (`services/weather/tripWeather.ts`, Doku gelesen 2026-11-26): Tage bis heute + 15 aus der Tagesvorhersage (`api.open-meteo.com`, `start_date`/`end_date`), spätere Tage aus dem **Vorjahreswetter** (365 Tage zurück) über die Archiv-API **`archive-api.open-meteo.com`** (neuer Host in `src/csp.ts` + Test; CORS `*`, kostenlos ohne Key, ERA5 mit 5 Tagen Verzug). Eine Reise über die Grenze holt beides. Pro Tag: gefühlte Temperatur = Mittel aus Tages-Max und -Min, Regen = ≥ 1 mm oder (nur Vorhersage) Wahrscheinlichkeit ≥ 50 %. `forecastChanged`: ersetzt die Vorhersage später einen Vorjahrestag und weicht um ≥ 5 °C ab oder kippt beim Regen, kommt der Hinweis „Wetter für deine Reise ist jetzt bekannt – Outfits prüfen“ (Anzeige im Kalender mit 7.8, wenn die Reise ihr Wetter speichert). Klima-API verworfen (Modelldaten, kein echtes Wetter, evtl. kostenpflichtig). **Offen:** Open-Meteo-Daten stehen unter CC BY 4.0; die App nennt die Quelle bisher nirgends.
- **[Entscheidung 7.8]** Reise anlegen/bearbeiten: `/kalender/reise/neu` und `/kalender/reise/:id` (Einstieg: Kalender, Abschnitt Reisen mit „Neue Reise planen“; Reisetage im Raster hinterlegt). Ziel über die vorhandene Ortssuche, Name (Standard: Ort), Von/Bis (höchstens 30 Tage), 1–3 Outfits pro Tag mit je einem Anlass. „Outfits vorschlagen“ holt das Reisewetter und ruft `planTrip`; je Outfit lässt sich der Anlass ändern und „Anderes“ würfeln (`shuffle` wie „Mischen“, festgehaltene Teile per Tipp bleiben, ein schon geplantes Outfit wird nach Möglichkeit vermieden). Ohne Wetter wird ohne geplant (Hinweis). „Übernehmen“ speichert Reise + Wetter und ersetzt in einer Transaktion alle `plans` der Reise (`tripsRepo.save`); eine neue Reise startet ihre Packliste mit `packTemplate`. Löschen mit zweitem Tipp entfernt Reise und Pläne. Die Planung berücksichtigt keine Teile anderer, überlappender Reisen.
- **[Entscheidung 7.9]** Packliste `/kalender/reise/:id/packliste` (Knopf oben auf der Reise-Seite): jedes Teil aus den Plänen einmal, gruppiert nach Platz (Oberteil, Unterteil, Kleid, Schuhe, Jacke & Mantel, Darüber, Accessoire); dazu die Jacke aus `jacketHint` für den kältesten Tag mit Regen, wenn es irgendwo regnet (gespeichertes Reisewetter). Abgehakte Teile in `trip.packedItemIds`, eigene Punkte `trip.packItems` (≤ 80 Zeichen, abhaken, entfernen). Fortschritt „x von y eingepackt“ mit Balken. „Für nächste Reisen merken“ schreibt die Texte der eigenen Punkte nach `packTemplate` (ersetzt die alte Vorlage); neue Reisen starten damit (7.8).
- **[Entscheidung 7.11]** Karten auf „Heute“ (`features/trips/reminders.ts` + `TripReminderCards`): Wasch-Karte von 7 Tagen vor Abreise bis 2 Tage davor („In 5 Tagen geht's nach X – diese Teile noch waschen“, nur waschbare Teile: Oberteil, Unterteil, Kleid, Darüber), je Teil „ist sauber?“ → `washedItemIds`; sind alle sauber, ist die Karte erledigt. Am Tag vor Abreise „Morgen geht's los nach X!“ mit Knopf zur Packliste. Wegwischen per ✕; erledigt/weg wird in `trip.doneReminders` gespeichert und bleibt weg.
- **[Entscheidung 7.12]** Android-Benachrichtigungen mit **`@capacitor/local-notifications` 8.3.1** (Doku gelesen 2026-11-26). Plugin-Liste der APK jetzt: secure-storage, app, filesystem, local-notifications, share (geolocation war schon raus, `cap sync` hat die Gradle-Dateien nachgezogen). Das Plugin bringt im Manifest `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` und einen Boot-Empfänger mit (geplante Erinnerungen überleben einen Neustart). Wir planen **ungenau** (`isExactNotification: false`, `allowWhileIdle`), damit Android nie den Bildschirm „Wecker & Erinnerungen“ öffnet; ein paar Minuten Verspätung sind egal. Schnittstelle `platform/notifications.ts` (Web: tut nichts), nativ `platform/native/notifications.ts`. Zeitpunkte (`features/trips/notifications.ts`): Wäsche 7 Tage vorher, Packen am Vortag, jeweils 18:00 Ortszeit; vergangene und erledigte (`doneReminders`) fallen weg. `useTripNotifications` (App-Wurzel) plant bei jedem Start und jeder Reise-Änderung alles neu (vorher alle ausstehenden löschen), nur mit Erlaubnis. Gefragt wird erst beim ersten Speichern einer Reise, nach einer Erklärung („Soll ich dich erinnern? …“); „Nein danke“ merkt sich das Gerät (`notificationsDeclined`, nicht im Backup), dann bleiben nur die Karten. Tipp auf die Erinnerung: Packen → Packliste, Waschen → Reise. Status-Symbol: weißer Bügel aus dem Logo (`ic_claudia_logo_inner`), Farbe Akzent.
- **[Entscheidung 7.13]** Chat-Kontext: `reise` = die nächste Reise, die noch nicht vorbei ist (Name, Ort, von, bis, geplante Outfits `{ d, a, ids }`), sonst `null`; `geplant` = alle geplanten Outfits von heute bis in 13 Tagen (gleiche Schlüssel). Zusammen mit `fuerReise` (7.10) erklärt der Systemprompt, dass Reiseteile nicht für den Alltag vorgeschlagen werden. Größe: wenige hundert Zeichen pro Reise.

### Phase 8 – Figur & Stil, Inspos, Trends (Planung 2026-11-26)

Louis hat die Ideen gebracht. Die Rückfragen hat Claude auf Louis' Wunsch selbst nach Sinn entschieden; Louis kann jede Entscheidung noch kippen. Plan: `PLAN.md` Phase 8.
- **Kosten heute (Antwort auf Louis' Rückfrage):** Claudia sieht im Chat keine Fotos, nur die Tags jedes aktiven Teils. Der ganze Schrank geht bei jeder Frage neu mit, also wachsen die Kosten mit der Schrankgröße, nicht mit dem Verlauf: bei 100 Teilen etwa 8 000 Tokens, also rund 1,6 Cent pro Frage (Live-Test 1,2–2 Cent). Eine Schnitt-Beschreibung von ~25 Tokens pro Teil kostet etwa +0,5 Cent pro Frage. Die Erkennung erzeugt sie praktisch kostenlos mit.
- **[Entscheidung] Figur nur im Chat, nicht in der Engine.** Die Engine hat keine Daten zur Passform, ein Score-Faktor wäre geraten. Im Chat kann Claudia mit Schnitt-Beschreibung und Figur echte Tipps geben. Deshalb kommt die **Schnitt-Beschreibung (`Item.cut`) zuerst**: Ohne sie ist Figurberatung blind.
- **[Entscheidung] Figur grob statt gemessen.** Figurtyp, Beinlänge und Oberweite als Chips in drei bzw. fünf Stufen statt Zentimetern und Körbchengröße. Für Schnitt-Tipps reicht das, niemand muss messen, und es ist weniger privat. Exakt erfasst werden nur Größe und Geburtsjahr. Kopfgröße fällt weg, weil sie keinen Tipp ändert. Alles ist optional und mit eigenem Schalter `bodyInChat` abschaltbar.
- **[Entscheidung] Die Regel „nie über Körper urteilen“ (6.8) wird präzisiert, nicht gestrichen:** Schnitt-Tipps sind erlaubt, nur positiv formuliert und nur, wenn es um Schnitte geht oder sie fragt. „Kaschieren“, Bewertungen und Altersregeln gibt es nicht.
- **[Entscheidung] Stilprofil per Chips statt Chat-Interview.** Das geht schneller, kostet nichts und lässt sich später ändern. Es ist im Onboarding überspringbar, Figur bleibt aus dem Onboarding raus. Es wirkt nur im Chat: Die Engine lernt den Geschmack schon aus den Wisch-Gesten, ein zweiter Stil-Faktor würde doppelt zählen.
- **[Entscheidung] Wetter bleibt immer im Chat-Kontext** (≈ 10 Tokens). Nur der Systemprompt regelt, wann Claudia es erwähnt. Ein Schalter wäre mehr Bedienung für dasselbe Ergebnis.
- **[Entscheidung] Inspo im vorhandenen Foto-Knopf**, mit der Wahl „Teil zum Kaufen“ oder „Outfit-Inspo“, statt einer eigenen Seite. Ein einziger Aufruf ans Chat-Modell mit Bild nutzt die vorhandenen Karten (`outfits`) und Such-Knöpfe (`suchen`). Inspos werden nicht als Pinnwand gesammelt, sie stehen nur im Verlauf; eine Pinnwand kommt später, falls gewünscht.
- **[Entscheidung] Trends per Knopf mit Kostenhinweis** statt automatischer Websuche bei jeder Trend-Frage. Die Kosten bleiben sichtbar, nichts passiert aus Versehen. Die Trends werden auf ihren Schrank bezogen, darin liegt der eigentliche Mehrwert. Schnittstelle und Preis klärt die OpenRouter-Doku in 8.8.
- **[Entscheidung 8.1]** Kamera: Ohne Gerät nicht nachstellbar. Chat und Schrank rufen dasselbe `photoSource.pick` auf. Abgesichert wird der bekannte Fall, dass Android ein losgelöstes `<input type=file>` verwirft, solange die Kamera-App vorne ist, sodass `change` nie kommt: Das Feld hängt jetzt versteckt im Dokument, bis es fertig ist. Ein Rest von einem Wähler, der sich nie gemeldet hat, wird beim nächsten Mal entfernt. **Am Handy prüfen** (Checkliste 8). Geht es dann immer noch nicht, mit Louis' Beschreibung weitersuchen.
- **[Entscheidung 8.3]** `Item.cut` (≤ `CUT_MAX` = 80 Zeichen, nicht indiziert, keine neue Dexie-Version). Die Erkennung liefert es als Pflicht-String. Der Tag-Editor hat das Feld „Schnitt“, der Chat-Kontext den Schlüssel `sn`. **„Schnitte nachtragen“** (Einstellungen) schickt für jedes aktive Teil ohne Schnitt das Freisteller-Bild mit eigenem Mini-Schema `{ cut }` an das Erkennen-Modell, eins nach dem anderen. Es zeigt den Fortschritt, lässt sich anhalten und überschreibt nie einen Schnitt, den sie inzwischen selbst eingetragen hat. Die Kosten stehen auf dem Knopf (`cutCents`: 1 000 Eingabe- und 150 Ausgabe-Tokens pro Teil; beim Beispielschrank mit 33 Teilen ≈ 0,6 Cent), der Tipp ist die Bestätigung. Die echten Kosten laufen in den Monatszähler.
- **[Entscheidung 8.4]** Einstellung `body` (`BodyProfile` in `types/domain.ts`): `heightCm` (120–220, ganze Zahl), `birthYear` (gibt ein Alter von 10–100), `shape` (`sanduhr|birne|apfel|rechteck|dreieck`, angezeigt als Sanduhr/Birne/Apfel/Gerade/V-Form mit neutraler Erklärzeile), `legs` (`kurz|mittel|lang`), `bust` (`klein|mittel|gross`), alles optional. Dazu der Schalter `bodyInChat` (fehlt = an). `sanitizeBody` prüft beim Lesen jedes Feld einzeln (Speicher und Backup gelten als nicht vertrauenswürdig); bleibt nichts übrig, gibt es kein Profil. Seite `/mehr/figur`: ein zweiter Tipp auf einen Chip hebt die Wahl auf, ein leeres Zahlfeld löscht den Wert, ein ungültiger Wert wird nicht gespeichert (Hinweis am Feld), „Alles löschen“ braucht einen zweiten Tipp. Geht als normale Einstellung ins Backup. `OnOff` liegt jetzt gemeinsam in `ui/OnOff.tsx`.
- **[Entscheidung 8.5]** Einstellung `styleProfile` (`StyleProfile`): `likes` (die vorhandenen `STYLES`), `avoid` (feste Liste `AVOIDS`, 10 Werte, Labels in `labels.ts`), `words` (≤ 200 Zeichen). `sanitizeStyle` prüft beim Lesen; ist alles leer, wird die Einstellung gelöscht. Seite `/mehr/stil` (Chips, Textfeld, Link zu „Figur & Maße“, Löschen mit zweitem Tipp). **Abweichung vom Plan:** Die Onboarding-Station kommt **vor** dem API-Key, nicht danach. `saveApiKey` setzt nämlich sofort `onboarded`, und so beginnt das Onboarding ohnehin freundlicher. Knopf „Überspringen“ bzw. „Weiter“; ohne Auswahl wird nichts gespeichert (ein vorhandenes Profil bleibt).
- **[Entscheidung 8.6]** Chat-Kontext: `figur` (nur bei `bodyInChat`, geprüft mit `sanitizeBody`) mit `groesseCm`, `alter` (aus dem Geburtsjahr und dem Jahr von `now`, kann um 1 zu hoch sein), `figur`/`beine`/`oberweite` als Label mit Erklärzeile, nur die ausgefüllten Felder. `stil` mit `mag`, `nie`, `worte`. Beides fehlt ganz ohne Profil, ohne Profil ist der Kontext also genau wie vorher. Systemprompt: Die Farbtyp-Regel heißt jetzt „beim Farbtyp sprichst du nur über Farben“. Neu: `nie` wird nie vorgeschlagen, auch nicht in `suchen`. Schnitt-Tipps nur positiv, Figur nur bei Schnitten, Passform oder einem neuen Teil oder auf Nachfrage, nie „kaschieren“, „vorteilhaft“ oder „Problemzone“, Alter nie als Regel. Größe: ≈ 150–250 Zeichen, also kaum Mehrkosten.
- **[Entscheidung 8.7]** Outfit-Inspo: Nach der Fotowahl fragt der Chat „Was ist das?“ mit „Teil zum Kaufen“ (Shop-Check wie bisher) oder „Outfit-Inspo“. Ohne Wahl lässt sich nicht senden, „Ändern“ öffnet die Wahl wieder. Die Inspo wird verkleinert (≤ 1600 px), liegt als `ChatMessage.inspoImageId` in `images` und geht mit der Nachricht, mit „Verlauf löschen“ und ins Backup (`messageImageIds`, Tests). Sie wird als JPEG-data:-URL **nach** dem Text an das Chat-Modell geschickt (Doku-Stand 6.6: Text vor Bild), mit der Frage „Frage zu ihrem Outfit-Inspo-Foto (ein fremder Look, nicht ihr Schrank)“. In der History steht nur ein Marker; Rückfragen sehen das Bild nicht, und der Systemprompt sagt Claudia das. Ein früheres Shop-Teil (`neuesTeil`) bleibt bei einer Inspo aus dem Kontext. Das Antwortschema ist unverändert: Text (was passt, was nicht), `outfits` (nachgestylt mit ihren Teilen), `suchen` (was fehlt). Kann das gewählte Chat-Modell laut Modellliste keine Bilder, kommt ein Hinweis mit Link zu den Einstellungen (`SettingsError`); ist die Liste nicht erreichbar, wird es einfach versucht. Kosten: eine Chat-Frage plus ein Bild (≈ 1 500 Tokens), also ≈ 2 Cent. **Live noch ungetestet.**
- **Doku 8.8 (OpenRouter Websuche, gelesen 2026-11-26, ohne Datum/Version auf den Seiten):** Der empfohlene Weg ist das Server-Tool `tools: [{ type: "openrouter:web_search", parameters }]` (Beta). Das Plugin `plugins: [{ id: "web" }]` und das Suffix `:online` sind als veraltet markiert. Parameter: `engine` (Standard `auto`, nimmt bei Anbietern mit eigener Suche deren Preis), `max_results` (Standard 5), `max_total_results`, `search_context_size` u. a. Exa kostet 0,007 $ pro Suche (bis 10 Ergebnisse inklusive). Beim Server-Tool entscheidet das Modell, wie oft es sucht, und die Kosten stecken laut Doku in `usage.cost`. Die Zahl der Suchen steht in `usage.server_tool_use_details.web_search_requests`, die Quellen in `message.annotations[]` (`type: "url_citation"`, `url_citation: { url, title, content, start_index, end_index }`). **Nicht dokumentiert:** alle Beispiele zum Server-Tool nutzen `/responses`, nicht `/chat/completions` (nur die Kostenseite erwähnt Chat Completions); ob Websuche mit striktem `json_schema` und `require_parameters` zusammengeht, steht nirgends.
- **[Entscheidung 8.8]** Weil die Kombination nicht dokumentiert ist, läuft der Trend-Knopf in **zwei getrennten Aufrufen**: (1) `chatWithWebSearch`: Chat-Modell, Server-Tool mit **Exa fest eingestellt** (der Preis ist bekannt, statt `auto` mit Anbieterpreis), `max_results` 5, `max_total_results` 10, ohne Schema, Klartext. Die Anfrage nennt nur Monat, Jahreszeit und Region, **nichts aus Schrank oder Profil geht an die Suche** (Test). (2) Die normale Claudia-Frage mit strengem Schema; die Trend-Zusammenfassung (≤ 3 000 Zeichen) steht vor der Frage. Quellen (≤ 5, nur http(s), ohne Doppelte) hängen als `ChatMessage.sources` an Claudias Antwort und öffnen als Link im Browser (CSP unverändert, kein `fetch`). Gab es keine Suche und keine Quelle oder keinen Text, gibt es keine Antwort, sondern einen Hinweis; eine veraltete Antwort soll nicht als aktuell durchgehen. Die Kosten der Suche zählen trotzdem mit. Kostenschätzung auf dem Knopf (`trendCents`): 14 000 Eingabe- und 1 600 Ausgabe-Tokens plus 2 Suchen; beim Standardmodell ≈ 5,8 Cent. Der Tipp ist die Bestätigung. Freie Trend-Fragen ohne Knopf beantwortet Claudia aus ihrem Wissen, mit Hinweis auf den Knopf. **Live ungetestet (8.9):** prüfen, ob `/chat/completions` das Server-Tool annimmt (sonst auf das Plugin oder `/responses` ausweichen), wie viele Suchen das Modell macht und ob `usage.cost` die Suchgebühr enthält.
- **Reihenfolge:** Kamera (Fehler), Wetter (eine Zeile), Schnitt-Beschreibung, Figur, Stil, Chat-Kontext, Inspo, Trends, Live-Test.

### Phase 9 – Review-Folgen und kleine Features (2026-12-24)

- **[Entscheidung 9.1] Backup-Import prüft die Teile.** Ein Teil mit unbekannter Kategorie ließ `rolesOf` `[undefined]` liefern und brachte `buildCandidates` zum Absturz; eine einzige beschädigte Zeile machte Heute, Kombinieren, Chat und Shop-Check unbenutzbar, ohne Weg zurück. `usableItems` verwirft solche Teile und repariert einen Slot, der nicht zur Kategorie passt; `importBackup` meldet die Zahl, die Seite sagt sie ihr. Das Backup ist ihre einzige Sicherung, deshalb gilt es als nicht vertrauenswürdig wie jede andere gespeicherte Struktur auch.
- **[Entscheidung 9.2] Kosten zählen, sobald OpenRouter sie nennt.** Bisher lief `addCost` erst nach der Validierung, sodass ein bezahlter Aufruf den Monatszähler verfehlte, wenn die Antwort unbrauchbar war (unparsbares JSON, leere Antwort, eine Zitat-URL ohne Host, ein Schreibfehler nach dem Anprobe-Bild). `chatJson`, `chatWithWebSearch` und `generateImage` nehmen jetzt `onCost` und rufen es direkt nach `usage.cost`, vor allem, was noch scheitern kann. Alle sechs bezahlten Aufrufe nutzen es.
- **[Entscheidung 9.3] Maße in cm** (`MEASURES` in `types/domain.ts`, eine Tabelle für Schlüssel und Grenzen): `heightCm`, `bustCm`, `waistCm`, `hipCm`, `insideLegCm`, alle optional, ganze Zahlen, großzügige Grenzen (sie fangen Tippfehler ab, sie definieren keinen normalen Körper). Zu jedem Feld steht eine Messanleitung (`MEASURE_LABELS` in `labels.ts`), denn ein falsch gemessener Wert ist schlechter als keiner. Die Maße gehen in den **Anprobe-Prompt** (`bodyPromptLine`, englisch, mit ausdrücklichem „do not slim, lengthen or otherwise idealise“), damit die Figur ihre Proportionen hat und Längen dort sitzen, wo sie wirklich säßen; und in den **Chat-Kontext** (`groesseCm`, `brustCm`, `tailleCm`, `hueftCm`, `innenbeinCm`) neben den groben Chips. Für die Anprobe gilt `bodyInChat` nicht: dort sind die Maße der Zweck. SPEC 6.8 bleibt: Maße sind Kontext für Schnitt und Bild, nie ein Urteil.
- **[Entscheidung 9.4] Preis und Notiz pro Teil** (`Item.price`, `Item.notes`, beide längst im Typ, beide nicht indiziert → keine neue Dexie-Version) bekommen Felder im Tag-Editor. Der Preis dient nur den Kosten pro Tragen; ohne Preis fehlt einem Teil diese Zahl, sonst nichts.
- **[Entscheidung 9.5] „Schrank in Zahlen“** (`/mehr/zahlen`): Anteil der Teile, die sie in 90 Tagen getragen hat, meistgetragen, nie getragen (ältestes zuerst), teuer pro Tragen, Farben „besitze ich“ gegen „trage ich“. Alles aus dem Trage-Log, keine KI, keine Kosten. `wardrobeStats` und `colorShares` sind rein und getestet.
- **[Entscheidung 9.6] Backup-Erinnerung auf „Heute“** (`backupHint`, rein und getestet): ab 5 Teilen, nach 30 Tagen ohne Sicherung oder sofort, wenn sie noch nie gesichert hat; weggewischt bleibt sie 7 Tage weg (`backupHintSnoozedAt`). `lastBackupAt` und `backupHintSnoozedAt` gelten jetzt als Geräte-Einstellungen und reisen nicht im Backup mit – nach dem Wiederherstellen auf einem neuen Handy soll sie nach ihrer eigenen Sicherung gefragt werden, nicht das Datum der alten Datei sehen.
- **[Entscheidung 9.7] „Outfits mit diesem Teil“** im Item-Detail öffnet `/kombinieren?teil=<id>`: die Reihe startet auf dem Teil und ist gesperrt, ein Kleid schaltet den Modus um, ein Layer landet in „Darüber“. `focusRow` entscheidet die Reihe (getestet); Jacken und Accessoires gehören nie zu einem Outfit und bekommen keinen Knopf. Keine neue Engine-Logik – die Antwort steckte schon in den Schlössern, sie war nur nicht auffindbar.
- **[Entscheidung 9.9] Anziehen an einer Stelle.** `wearRepo(db).wearOutfit` schreibt Trage-Log **und** Feedback (`wearToday`, mit Anlass und Wetter). Chat und Lookbook schrieben vorher gar kein Feedback: Die Engine lernte aus dem, was sie wirklich trug, nichts, und das Outfit konnte am selben Tag wieder im Stapel stehen. Der Rückgabewert ist die Log-ID, deshalb meldet ein zweiter Tipp am selben Tag „Die Teile stehen heute schon in deinem Tagebuch“ statt einen Eintrag zu behaupten, den es nicht gibt.
- **[Entscheidung 9.9] `cachedModels`** (in `services/openrouter/settings.ts`) hält die Modellliste für die Sitzung; vier Seiten, die nur einen Preis anzeigen, holten sie bei jedem Aufruf neu. Ein Fehlschlag wird nicht behalten. Die Einstellungsseite nimmt bewusst weiter `listModels`, dort soll die Liste frisch sein.
- **[Entscheidung 9.9] `notWornDays` kommt aus `engineSettings`.** Fünf Stellen lasen die Einstellung von Hand mit eigenem Default (der Chat ignorierte sie ganz), geschrieben hat sie niemand. Der Default liegt jetzt in `HISTORY.longUnwornDays` (`engine/weights.ts`, wie die Projektregel es verlangt), die Engine bekommt die Schwelle über `engineSettings`, und „Lange nicht getragen“ in den Einstellungen (7–365 Tage) macht sie endlich änderbar – der verschobene Punkt aus SPEC 0 ist damit erledigt. Der Schrank-Filter liest sie weiter selbst live, er ist UI und keine Engine.
- **[Messung 8.9/6.12/9.8, live am 2026-12-24]** Die offene Doku-Frage aus 8.8 ist beantwortet: Das Server-Tool für die Websuche **funktioniert an `/chat/completions`** zusammen mit striktem `json_schema`, `usage.cost` enthält die Suchgebühr, Quellen kommen als `annotations` (5 echte URLs). Alle 14 Live-Tests grün; die Antworten außerhalb von Phase 8 wurden am 2026-12-25 gelesen (6.12). **Die Kostenschätzungen lagen deutlich zu niedrig:** eine Chat-Frage 2,6–3,4 Cent statt angezeigter 2,0; der Trend-Knopf 9,3 Cent (5,9 Suche + 3,4 Antwort) statt 5,8. Die Suchtreffer machen die Anfrage viel größer als eine normale Frage. Die Token-Annahmen stammen jetzt aus dieser Messung. `trendCents` liegt bewusst etwas darüber: Die Zahl auf dem Knopf ist eine Warnung und darf nicht unter dem echten Preis liegen. `chatCents` liegt auf dem höchsten Messwert (3,4 Cent), weil sie nur beim Modellvergleich hilft. Die Anprobe kostete mit einem Referenzbild 0,0498 $, etwas mehr als angenommen (→ 9.13). Ton: Schnitt-Tipps positiv, ohne Wertung. Die Formulierung „streckt die Beine / optisch verlängert“ kommt vor; sie beschreibt die Wirkung eines Schnitts, nicht den Körper, und bleibt vorerst unverändert im Prompt. Verboten bleibt, was die Nutzerin als Problem beschreibt („kaschieren“, „vorteilhaft“, „Problemzone“).
- **[Messung 9.8, live am 2026-12-25] Körpermaße wirken in der Anprobe, aber abgeschwächt.** Gleicher Prompt, Platzhalter-Puppe, nur die Maße verschieden (180/84/64/90/88 gegen 155/112/98/120/66 cm für Größe/Brust/Taille/Hüfte/Innenbein). Im Bild ausgemessen: Hüftbreite im Verhältnis zur Größe +27 % (nach den Maßen wären es +55 % beim Umfang), Beinlänge 48 % gegen 45 % der Größe (nach den Maßen 49 % gegen 43 %). Kräftige Figuren zeichnet das Modell also schmaler, als sie sind. Je ein Bild pro Figur, daher nur eine Tendenz. Prompt unverändert: Mit eigenem Avatarfoto gibt das Foto die Figur vor.
- **[Entscheidung 9.15] Löcher von Hand zurückholen, nicht automatisch füllen.** An den Testfotos gemessen: Löcher im Stoff sind genauso durchsichtig wie echte Lücken (zwischen Bügel und Kragen, in einer Schlaufe); eine Automatik würde dort die Wand einfüllen. Der Pinsel „Zurückholen“ malt das Originalfoto zurück. Wo der Freisteller im Foto sitzt, findet `findOffset` per Bildabgleich (der Zuschnitt skaliert nie; alle 7 Testfotos exakt, höchstens 36 ms am PC), darum kein neues Feld in der Datenbank, und es geht auch bei alten Teilen. Ohne Originalfoto oder ohne Treffer fehlt der Pinsel, „Wegwischen“ bleibt.
- **[Entscheidung 9.14] Zuschnitt ab Deckkraft 64 statt 16.** Auf den sieben Testfotos hatten blasse Hintergrundreste höchstens Deckkraft 49, die Kleidung 255; ein Rest hatte den Zuschnitt doppelt so breit gemacht. Deckend mitfreigestellte Gegenstände (Kleiderstange, Bügel) bleiben Sache des Radierers. Schon gespeicherte Teile ändern sich erst mit „Neu freistellen“.
- **[Messung 9.13, live am 2026-12-24] Die Anprobe-Schätzung kann die Zahl der Teile nicht berücksichtigen.** Die Endpunkt-Preisliste von nano-banana-2.1 führt keinen Posten pro Referenzbild; `estimateUsd` liefert darum denselben Wert für ein Teil wie für fünf. Gemessen: 0,0498 $ mit einem Referenzbild, 0,0551 $ mit fünf (1024 px). Die Schätzung steht jetzt auf 0,0600 $ und liegt damit über dem teuersten gemessenen Lauf. Das Modell rechnet Referenzbilder durchaus ab (grob 0,0013 $ je Bild; nur zwei Einzelläufe mit verschiedenen Bildgrößen und Prompts), seine Preisliste führt sie nur nicht auf. Mehr als fünf Bilder schickt die Anprobe nie (Avatar plus höchstens vier Teile), der gemessene Lauf war also der größte Fall. `TOKENS.input_image` bleibt bei 600 und ungemessen – es greift nur bei Modellen, deren Preisliste Referenzbilder überhaupt nennt.
- **[Entscheidung 1.13] Radierer von Hand, keine KI-Nachbearbeitung.** Die Bügel bleiben beim Freistellen stehen, deshalb gibt es „Bügel oder Hintergrund wegwischen“ im Prüf-Screen und im Teil-Detail (bestehende Teile brauchen es genauso). Der Radierer arbeitet nur auf dem Alphakanal, das Foto darunter bleibt, danach läuft `cropCutout` erneut. Beide Repositories tauschen den Freisteller in einer Transaktion und löschen die ersetzten Bilder, damit keine verwaisten Bilder bleiben.
- **[Entscheidung 1.13] Kein generatives „Glätten“ der Katalogbilder.** Der Freisteller ist die Wahrheit über ihr Teil: Er geht als Referenz in die Anprobe („reproduce each garment faithfully, do not invent or change details“) und in die Erkennung. Ein Bildmodell darüberlaufen zu lassen würde Muster, Schnitt und Details neu erfinden, und jede spätere Anprobe erbte ein Teil, das ihr nicht gehört – dazu Kosten pro Teil und pro Neuaufnahme. Besser wird die Vorlage über das Fotosetup (Bügel an weißer Wand, Helles flach auf Parkett), den Radierer und den vorhandenen Zuschnitt.
- **[Entscheidung 9.10] Ausmisten ohne Swipe.** Der Stapel zeigt ein Teil nach dem anderen mit zwei großen Knöpfen statt mit Wischgesten: Der Swipe-Stapel auf „Heute“ hängt an `Suggestion` (Outfit-Karte, Begründung, Anprobe, Lookbook, drei Urteile), ihn dafür zu zerlegen wäre ein Eingriff in die wichtigste Geste der App, der sich ohne Gerät nicht prüfen lässt. Kandidaten sind aktive Teile, die laut `isLongNotWorn` lange nicht getragen wurden, das am längsten ungetragene zuerst (rein und getestet). Pro Karte zählt `outfitsWith` über den Schrank **ohne dieses Teil**, wie im Shop-Check ohne Wetter und Anlass; Jacken und Accessoires bekommen keine Zahl, weil sie nie in einem bewerteten Outfit stecken. Gerechnet wird nur für die oberste Karte (`shortcut:` bis ~70 Teile). „Behalten“ liegt als `declutterKept` (Id → Zeitpunkt) in den Einstellungen, hält 180 Tage und reist im Backup mit – es ist ihre Entscheidung, keine Geräteeinstellung; alte Einträge fallen beim Schreiben raus, die Einstellung wird beim Lesen geprüft. Gelöscht wird hier nie.
- **[Entscheidung 9.10] Der Katalog-Filter nimmt einen Status** (`archived | sortOut`) statt des Schalters `archived`, mit einem dritten Chip „Aussortiert“. Ein aussortiertes Teil fällt wie ein archiviertes aus allen Vorschlägen (überall `status === 'active'`), darf aber nicht unauffindbar werden; die Detailseite bietet deshalb „Zurück in den Schrank“ **und** „Archivieren“ und kein „Heute getragen“.
- **[Entscheidung 9.11] Keine Änderungsvorschläge aus fremdem Text.** Eine Trend-Runde schickt Websuchtreffer und eine Inspo-Runde das Foto eines fremden Looks in denselben Aufruf, dessen Schema `changes` an ihren Notizen und Reglern enthält. `validateAnswer` wirft die Vorschläge in diesen Runden weg. Sie müsste einen Vorschlag zwar ohnehin antippen, aber eine Webseite soll gar nicht erst fragen dürfen.
- **[Offen 9.12] Abend-Erinnerung nicht gebaut.** Sie braucht zwei Entscheidungen von Louis (überhaupt eine Benachrichtigung am Abend? um wie viel Uhr?) und ließe sich hier nicht prüfen: Im Web sind Benachrichtigungen ein No-op, und die eine Stelle, die sie plant (`notifications.reschedule`), löscht beim Neuplanen alle vorhandenen – eine falsche Zusammenführung mit `tripNotifications` würde ihre Reise-Erinnerungen still verschlucken.
- **[Messung 9.8] Engine-Laufzeit am SPEC-Limit:** 40 Teile = 46 ms, 60 = 156 ms, 100 = 816 ms (16 512 Outfit-Varianten) auf dem PC, Hauptthread; am Handy 2–4×. Bei ihrem Schrank (unter 60 Teilen) unkritisch, **keine Änderung**. Auslöser für eine Optimierung: über ~70 Teile oder spürbares Hängen beim Anlass-Chip. `resolveWeights` pro Kandidat gemessen: 25 ms von 780 ms, also nicht die Ursache – nicht anfassen.

### Offen / wird in der jeweiligen Phase geklärt

- OpenRouter: aktuelle Doku zu Structured Outputs, Bild-Inputs, Image API, Kostenangabe in der Antwort, Modell-Listen-Endpunkte → vor Schritt 1.8 bzw. 4.x nachschlagen.
- Default-Modell-IDs: werden aus der aktuellen Modellliste gewählt, nur als Default in den Einstellungen, nie hart im Code verdrahtet.
- Ob der Kleiderbügel mitfreigestellt wird → zeigt der Test mit echten Fotos.

---

## 1. Grundprinzipien

- **Local-first:** Alle Daten (Kleidungsstücke, Bilder, Outfits, Trage-Historie, Einstellungen) liegen nur auf dem Gerät in IndexedDB. Kein Backend, kein Account, kein Sync (vorerst bewusst ausgeschlossen).
- **Externe Aufrufe** nur für:
  - OpenRouter (Klassifizierung per Vision-LLM, Chat mit Claudia, Anprobe-Bildgenerierung)
  - Open-Meteo (Wetter und Geocoding, kostenlos, ohne Key)
- **Freistellen läuft lokal im Browser**, nicht über OpenRouter. Generative Modelle zeichnen Kleidung neu und verfälschen Muster, Logos und Details. Ein Segmentierungsmodell ist pixelgenau, kostenlos und privat.
- **Offline-fähig:** Katalog, Filter, manuelles Kombinieren und die regelbasierten Vorschläge funktionieren ohne Netz. API-abhängige Schritte landen in einer Warteschlange und laufen weiter, sobald wieder Netz da ist.
- UI-Sprache Deutsch, Code und Bezeichner Englisch.

## 2. Tech-Stack

Siehe Abschnitt 0. Hosting statisch, HTTPS Pflicht.

**Speicher:** Beim ersten Start `navigator.storage.persist()` anfragen und den Status in den Einstellungen anzeigen. Zusätzlich Backup als ZIP-Export und -Import, weil alle Daten nur lokal liegen.

## 3. API-Key & OpenRouter

- Key-Eingabe im Onboarding bzw. in den Einstellungen.
- Eine PWA hat keinen Zugriff auf den Android-Keystore. Deshalb Key mit WebCrypto (AES-GCM) verschlüsseln; der Schlüssel ist ein nicht exportierbarer `CryptoKey` in IndexedDB. Nie im Klartext in localStorage, nie loggen.
- Im Onboarding auf ein Ausgabenlimit für den Key bei OpenRouter hinweisen.
- Modell-IDs nicht hart codieren. Drei Modell-Felder in den Einstellungen (Klassifizierung, Chat, Bildgenerierung) mit sinnvollen Defaults. Verfügbare Modelle über die OpenRouter-API laden (`GET /api/v1/models`, Bildmodelle über `output_modalities=image` bzw. `GET /api/v1/images/models`).
- Aktuelle OpenRouter-Doku prüfen (https://openrouter.ai/docs), vor allem Structured Outputs (`response_format` mit `json_schema`), Image API (`POST /api/v1/images`) und Bild-Inputs.
- Vor jeder teuren Aktion (Bildgenerierung) geschätzte Kosten anzeigen und bestätigen lassen. Kostenzähler für den laufenden Monat in den Einstellungen.

## 4. Datenmodell

### Item (Kleidungsstück)

```
id, createdAt, updatedAt
photoOriginal: Blob        // verkleinert, max. ~1600px lange Kante, WebP
photoCutout: Blob          // freigestellt, mit Alpha, auf Inhalt zugeschnitten + etwas Rand
thumbnail: Blob            // quadratisch, ~400px
slot: 'top' | 'bottom' | 'onepiece' | 'shoes' | 'outerwear' | 'layer' | 'accessory'
category: string           // Enum, z. B. tshirt, top, bluse, hemd, pullover, hoodie, sweatshirt, cardigan,
                           // jeans, hose, leggings, shorts, rock, kleid, jumpsuit, sneaker, stiefel,
                           // ankleboots, sandalen, ballerinas, pumps, jacke, mantel, tasche, guertel, schal, muetze ...
colors: { hex: string; name: string; share: number }[]   // Hauptfarbe zuerst
pattern: 'uni' | 'gestreift' | 'kariert' | 'geblümt' | 'print' | 'logo' | 'gepunktet' | 'sonstiges'
material?: string
styles: string[]           // Enum, z. B. casual, sportlich, elegant, streetwear, klassisch, cozy, boho, minimalistisch
occasions: Occasion[]
seasons: ('frühling'|'sommer'|'herbst'|'winter')[]
warmth: 1..5
formality: 1..5
weatherSensitive?: boolean // z. B. Wildleder oder Canvas-Schuhe → nicht bei Regen
beltLoops?: boolean        // nur Unterteile: „Mit Gürtel tragbar“ (Phase 6)
brand?, notes?
favorite: boolean
status: 'active' | 'archived' | 'sortOut'
wearCount: number
lastWornAt?: Date
aiRaw?: object             // ungefilterte KI-Antwort
userEdited: boolean
```

**[Entscheidung]** Die drei Blobs werden als Bild-IDs (`photoOriginalId`, `photoCutoutId`, `thumbnailId`) gespeichert, die Blobs selbst in der Tabelle `images` (siehe 0). Enum-Werte im Code ASCII-sicher (`gebluemt`, `fruehling`), Anzeige-Labels mit Umlauten über eine Label-Tabelle. Optionales `price?: number` ist für spätere Statistiken vorgesehen.

### Occasion (Anlass)

Liste in den Einstellungen editierbar. Defaults: `Alltag`, `Uni/Arbeit`, `Gemütlich/Zuhause`, `Date`, `Ausgehen/Party`, `Sport`, `Festlich`, `Familie`.

**[Entscheidung]** Anlässe haben eine stabile ID und ein Label (`{ id, label }`), damit Umbenennen keine Items „verliert“.

### Outfit

```
id, createdAt
items: { top?, bottom?, onepiece?, shoes?, outerwear?, layer?, belt?, accessories?[] }  // Item-IDs; belt nur mit Schlaufen-Unterteil
occasion?: Occasion
source: 'claudia' | 'manual' | 'chat' | 'shopcheck'
saved: boolean             // im Lookbook
tryOnImage?: Blob
tryOnMeta?: { model, avatarId, createdAt, cost }
```

### WearLog

`{ id, date, itemIds[], outfitId? }`. Beim Speichern werden `wearCount` und `lastWornAt` der Items aktualisiert (in einer Dexie-Transaktion).

### Feedback (Swipe)

`{ id, itemIds[], verdict: 'like' | 'dislike' | 'wearToday', occasion?, weatherSnapshot?, createdAt }`

### Settings

Verschlüsselter API-Key, Modell-IDs, Standort (lat/lon + Name), Avatar (eigenes Foto oder Platzhalter), Schwelle „lange nicht getragen“ (Default 60 Tage), Anlass-Liste, Kostenzähler.

Das Datenmodell enthält von Anfang an alle Slots; die Kombinier-Logik nutzt im MVP nur einen Teil (siehe 6).

## 5. Feature: Katalog (Phase 1)

### 5.1 Fotos hinzufügen – auch mehrere auf einmal

- Kamera (`<input type="file" accept="image/*" capture="environment">`) und Galerie mit Mehrfachauswahl (`multiple`).
- Fotos flach auf Parkettboden oder am Bügel vor weißer Wand; die Pipeline soll für beides funktionieren.
- Verarbeitungs-Warteschlange, persistent in IndexedDB. Status pro Foto: `wartet → wird freigestellt → wird analysiert → zur Prüfung → gespeichert` bzw. `fehlgeschlagen (erneut versuchen)`.
- Freistellen höchstens 1–2 gleichzeitig, API-Aufrufe 2–3 parallel.
- Warteschlange als Fortschrittsanzeige sichtbar; die Nutzerin kann weiterarbeiten.

### 5.2 Vorverarbeitung

1. EXIF-Rotation korrigieren, auf ~1600px verkleinern
2. Lokal freistellen → WebP mit Alpha
3. Auf den Inhalt der Alpha-Maske zuschneiden, etwas Rand lassen, Thumbnail erzeugen
4. Kleiderbügel: Prüfen, ob er mit freigestellt wird. Falls ja, bekommt der Prüf-Screen einen Radierer-Pinsel (Phase 1b).

### 5.3 Klassifizierung

- Ein Vision-Call pro Item an OpenRouter mit dem Freisteller auf weißem Grund (~768px) und Structured Output mit striktem JSON-Schema. Enums wie im Datenmodell.
- Prompt fordert: Hauptfarbe zuerst, Hex-Werte, realistische Werte für `formality` und `warmth`, passende Anlässe.

### 5.4 Prüf-Screen

- Freisteller groß, darunter alle Tags als antippbare Chips. „Passt“ speichert.
- Bei mehreren Fotos: Prüfung nacheinander mit Weiter-Button, ohne Zurückspringen in den Katalog.

### 5.5 Katalog-Ansicht

- Raster der Freisteller auf ruhigem, hellem Hintergrund
- Filter: Slot bzw. Kategorie, Farbe, Anlass (wichtig!), Saison, Stil, Favoriten, „Lange nicht getragen“ (wichtig!)
- Item-Detail: alle Tags bearbeiten, Trage-Anzahl, zuletzt getragen, „heute getragen“-Button, Outfits mit diesem Teil, archivieren oder löschen

## 6. Feature: Claudia kombiniert (Phase 2)

### 6.1 Wetter (Open-Meteo)

- Forecast-API ohne Key: aktuelle Temperatur, gefühlte Temperatur, Niederschlagswahrscheinlichkeit und -menge, Wind, Tagesverlauf. Ergebnis ~1 h cachen.
- Standort über Geolocation-API; Fallback manuelle Stadtsuche über Open-Meteo-Geocoding.

### 6.2 Kombinier-Logik (lokal, regelbasiert, reine TS-Funktionen, mit Vitest getestet)

Aufbau eines Outfits im MVP:

- (`top` + `bottom`) oder `onepiece`
- `shoes` sind Pflicht, sobald Schuhe im Katalog sind.
- `outerwear` ist nebensächlich (nur zwei Jacken): nicht gescort, nicht im Swipe-Stapel, nicht standardmäßig an die Anprobe. Stattdessen Hinweiskarte bei passendem Wetter, z. B. „Heute 8 °C und Regen – nimm die Regenjacke mit“.
- `layer` (Strickjacke, Blazer, Weste, Sweatjacke): offen über einem dünnen Oberteil oder Kleid, nur bei bekanntem Wetter unter 20 °C gefühlt, nie über Pullover/Hoodie/Sweatshirt/Sweatjacke. Die Sweatjacke (Zip-Hoodie) ist zusätzlich ein eigenständiges Oberteil, aber nie Oberteil und Layer zugleich. - `belt` (Phase 6): Gürtel (Kategorie `guertel`) nur zu einem Unterteil mit `beltLoops`; die Engine legt nach dem Scoring den passendsten dazu (Farbe wie die Schuhe oder neutral, Formalität höchstens 1 Stufe neben dem Unterteil), ohne den Score zu ändern. Übrige Accessoires stehen im Datenmodell, werden aber noch nicht genutzt.

**Hoodies:**

- Hoodie, Sweatshirt und Pullover (über den Kopf) sind eigenständige Oberteile (Slot `top`), keine Layer. Mit durchgehendem Reißverschluss ist es eine Sweatjacke (Slot `layer`, zählt auch als Hoodie).
- Hoodies bekommen einen Bonus bei Alltag, Gemütlich/Zuhause und Uni/Arbeit (wenn casual passt); Hoodie-Outfits sollen regelmäßig vorkommen.
- Wiederholung bei Hoodies schwächer bestrafen.

**Harte Filter:**

- Status `active`
- Anlass passt (wenn gewählt)
- Wärme und Saison passen zur gefühlten Temperatur (z. B. keine Shorts bei 5 °C)
- Bei Regen keine Schuhe mit `weatherSensitive`

**Score-Faktoren** (gewichtet, Gewichte zentral konfigurierbar):

1. Farbharmonie: Neutrale Farben (Schwarz, Weiß, Grau, Beige, Denim-Blau, Navy) passen zu allem. Sonst Farbabstand im HSL-Raum: analog oder komplementär gut, „knapp daneben“ schlecht. Höchstens ein auffälliges Muster pro Outfit.
2. Formalität: Teile höchstens 1 Stufe auseinander, passend zum Anlass.
3. Schuhe: passen zu Anlass, Formalität, Wetter und Farbe
4. Wetter: Wärme-Summe passt zur gefühlten Temperatur
5. Stil-Kohärenz: überlappende `styles`
6. „Lange nicht getragen“-Bonus über der Schwelle; Malus für Teile, die in den letzten 2–3 Tagen getragen wurden (bei Hoodies schwächer).
7. Gelernte Vorlieben aus Swipes (siehe 0).
8. Vielfalt: im Stapel nicht 5-mal dasselbe Oberteil.

Die Engine liefert pro Outfit einen kurzen Begründungstext aus Regeln, z. B. „Neutral + Akzentfarbe, passt zu 14 °C, Hose lange nicht getragen“.

### 6.3 Startseite „Heute“

- Wetterkarte und Anlass-Auswahl (Chips)
- Claudias Vorschläge als Swipe-Stapel: rechts = gefällt mir, links = nein, hoch = „Ziehe ich heute an“ (WearLog + `lastWornAt`/`wearCount`)
- Outfit als zusammengesetzte Karte: Oberteil oben, Hose darunter, Schuhe unten, aus Freistellern.
- Button „Speichern“ fürs Lookbook
- **[2026-11-26]** Gibt es für ein vorgeschlagenes Outfit schon ein Anprobe-Bild mit dem aktuellen Avatar (gleiche Teile, gleiche Regel wie der Anprobe-Cache), zeigt die Karte dieses Bild statt der Freisteller. Die Knöpfe ✕ / ↑ / ♥ machen dasselbe wie Wischen nach links / oben / rechts (für eine Hand und Barrierefreiheit), ☆ speichert ins Lookbook, 👗 öffnet die Anprobe.

### 6.4 Selbst kombinieren

- Drei horizontal wischbare Karussells: Oberteil / Unterteil / Schuhe, alternativ Kleid statt Ober- und Unterteil.
- Jede Reihe festhaltbar (Schloss). „Mischen“ würfelt die nicht festgehaltenen Reihen score-basiert neu.
- Ergebnis speichern, als „heute getragen“ markieren oder an die Anprobe schicken.

### 6.5 Lookbook

Gespeicherte Outfits, filterbar nach Anlass, mit Anprobe-Bild, falls vorhanden.

## 7. Feature: Claudia fragen + Shop-Check (Phase 3)

### 7.1 Chat mit Claudia

- Kontext pro Anfrage kompakt: Katalog als JSON (IDs + Tags, keine Bilder), aktuelles Wetter, gewählter Anlass, Trage-Historie der letzten 14 Tage, gelernte Vorlieben in Kurzform.
- Strukturierte Antwort: Text plus Outfit-Vorschläge als Item-IDs. Die App zeigt Outfit-Karten mit Bildern und Buttons (Speichern, Heute anziehen, Anprobe).
- **[Entscheidung]** Item-IDs aus der Antwort werden gegen den Katalog validiert; unbekannte IDs werden verworfen.
- Persönlichkeit: freundlich, locker, kurz (2–4 Sätze), Deutsch, ehrlich. Nutzt nur Teile aus dem Katalog, erfindet nichts, sagt, wenn etwas fehlt.
- Chatverlauf lokal speichern, löschbar.

### 7.2 Shop-Check

- Foto eines Teils im Laden → dieselbe Pipeline (Freistellen + Klassifizieren), aber nicht im Katalog speichern.
- Ergebnis: Anzahl sinnvoller neuer Outfits mit den besten 3–5 als Karten; ähnliche vorhandene Teile (Farbe, Kategorie, Muster); kurzes Fazit von Claudia.
- Button „Gekauft → in den Schrank übernehmen“

## 8. Feature: Anprobe (Phase 4)

- Avatar: eigenes Ganzkörperfoto (Tipps im UI) oder neutrale Platzhalter-Figur, lokal gespeichert.
- An das Bildmodell: Avatar + Freisteller von Oberteil, Unterteil oder Kleid und Schuhe, höchstens ~5 Bilder. Jacken nur, wenn ausdrücklich gewählt.
- Prompt: Identität, Gesicht, Körperform, Haut und Pose exakt beibehalten; nur die Kleidung ersetzen; Farben, Muster, Logos, Schnitte originalgetreu; neutraler heller Hintergrund, Ganzkörper.
- Endpoint und Modell laut aktueller Doku, Modell in den Einstellungen wählbar. Antwort als Blob am Outfit speichern.
- Cache: gleiches Outfit + gleicher Avatar → nicht neu generieren, außer ausdrücklich „neu“.
- Vorher Kosten anzeigen und bestätigen. Fehler- und Timeout-Behandlung (Generierung kann über eine Minute dauern).

## 9. Später / optional (nicht jetzt bauen, aber nicht verbauen)

- Ausmist-Modus per Swipe: behalten / aussortieren
- Accessoires in der Logik (Layering seit 2026-11-26, Gürtel seit Phase 6 drin; Taillengürtel am Kleid fehlt)
- Packliste für Reisen → Phase 7 (mit Kalender und Reisen)
- Lückenanalyse
- Statistiken: meistgetragen, Kosten pro Tragen (optionales Preisfeld)
- Sync zwischen Geräten

## 10. UI/UX

- Mobile-first, Bottom-Navigation: **Schrank · Kombinieren · Heute · Claudia · Mehr** (Heute in der Mitte, bleibt Startseite; Wunsch des Nutzers 2026-11-26) (Lookbook, Shop-Check, Einstellungen, Backup)
- Hell und dunkel, große Touch-Flächen, flüssige Swipe-Animationen
- **[2026-11-26, Wunsch des Nutzers]** Keine Emojis als Icons: Google **Material Symbols (Rounded)** als eingebettete SVG-Pfade in `src/ui/MaterialIcon.tsx` (Apache 2.0, nur die gebrauchten ~27 Symbole, offline, wenige KB statt Icon-Font). Wetter, Orte, Swipe-Knöpfe, Schlösser, Mischen, Stern, Anprobe (`apparel`), Herz, Schließen, Häkchen. Toasts sind reiner Text. Pfeile im Fließtext („Mehr → Einstellungen“) bleiben Typografie. Die Navigations-Icons waren schon SVGs und bleiben.
- Freisteller auf ruhigem, leicht getöntem Hintergrund mit weichem Schatten
- Leere Zustände mit klarer nächster Aktion („Fotografiere dein erstes Teil“)
- Claudia hat einen kleinen, wiedererkennbaren Avatar und taucht als Absenderin von Vorschlägen und Hinweisen auf
