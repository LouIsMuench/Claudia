# Architektur – Briefing für ein LLM

Dieses Dokument erklärt, wie Claudia technisch gebaut ist. Es dient als Vorlage, um mit derselben Architektur eine **andere** App zu bauen (anderer Zweck, gleiches Gerüst): eine local-first Web-App, die als PWA im Browser läuft und dieselbe Codebasis als signierte Android-APK ausliefert. Details und Begründungen stehen in `SPEC.md` Abschnitt 0, Konventionen in `CLAUDE.md`.

## 1. Grundidee

- **Eine Codebasis, zwei Auslieferungen.** Vite + React + TypeScript erzeugt eine statische Web-App. Die gleiche App läuft
  1. als **PWA** (Service Worker, installierbar, offline), und
  2. als **APK** über **Capacitor**: Capacitor packt den statischen Build ins Android-System-WebView (`https://localhost/`).
- **Local-first.** Alle Nutzerdaten liegen auf dem Gerät in IndexedDB (über Dexie). Kein eigener Server, kein Login, kein Backend. Die App spricht nur mit wenigen externen APIs direkt aus dem Client.
- **Kein Server heißt:** Sicherung per ZIP-Export/-Import, API-Key der Nutzerin bleibt auf dem Gerät, Kosten trägt ihr eigener API-Key.

### Warum Capacitor und nicht TWA

Eine TWA (Trusted Web Activity, Bubblewrap) ist nur ein Chrome-Tab im App-Gewand: Die Daten liegen im Chrome-Profil („Browserdaten löschen“ löscht alles), und sie braucht eine gehostete HTTPS-Adresse mit Digital Asset Links. Capacitor liefert die Dateien aus der APK selbst aus; IndexedDB liegt im privaten App-Speicher und verschwindet nur beim Deinstallieren. Native Funktionen (Keystore, Benachrichtigungen, Teilen, Zurück-Taste) kommen über Plugins. **Für eine neue App: Capacitor nehmen, außer die App muss sowieso gehostet werden und braucht nichts Natives.**

## 2. Stack

| Bereich | Wahl | Zweck |
|---|---|---|
| Build | Vite | Dev-Server, Produktions-Build, Build-Modi (`web` / `native`) |
| UI | React 19, Tailwind CSS v4, react-router (Library-Modus) | Funktionskomponenten, Design-Tokens als CSS-Variablen (hell/dunkel) |
| Sprache | TypeScript strict, oxlint | keine `any`, externe Antworten als `unknown` validieren |
| Daten | Dexie 4 + `dexie-react-hooks` (`useLiveQuery`) | einziger persistenter State, UI aktualisiert sich live |
| Gesten | `motion` | Swipe/Drag mit Federn |
| PWA | vite-plugin-pwa (Workbox `generateSW`) | App-Shell precachen; nur im Web-Build |
| APK | Capacitor 8 + Gradle in Docker | kein Android Studio/JDK nötig |
| ML im Browser | transformers.js + onnxruntime-web (WebGPU, Fallback WASM) | Freistellen von Fotos lokal |
| Tests | Vitest + fake-indexeddb | Datenlayer und reine Logik |
| Backup | JSZip | Export/Import aller Daten als ZIP |

## 3. Ordnerstruktur und Schichten

```
src/
  app/        App-Shell, Router, Bottom-Navigation, Hardware-Zurück
  features/   ein Ordner pro Feature (Seiten + Feature-Logik)
  engine/     reine Fachlogik (bei Claudia: Outfit-Bewertung) – keine React/DB/fetch/Date.now-Imports
  db/         Dexie-Schema (versioniert), Repositories
  pipeline/   Foto-Verarbeitung: Worker, Freistellen, Job-Warteschlange
  platform/   Gerätezugriff hinter Interfaces, Weiche Web/nativ an genau einer Stelle
  services/   externe APIs (openrouter/, weather/) und crypto/ für den API-Key
  ui/         wiederverwendbare Komponenten
  lib/        kleine Helfer (Farben, Datum, Labels)
  types/      Domänentypen
android/      Capacitor-Projekt (im Repo, mit eigenen Änderungen an Manifest/Icons)
scripts/      APK-Build und Keystore-Erzeugung
```

Abhängigkeitsrichtung: `features → engine, db, pipeline, platform, services, ui, lib`. `engine` hängt von nichts ab außer `types`/`lib`; Zeit und Daten kommen als Parameter. Dadurch ist die Kernlogik voll testbar.

## 4. Datenhaltung

- **Dexie-Schema** in `src/db/db.ts`. Änderungen nur als neue `db.version(n).stores(…).upgrade(…)`, bestehende Versionen nie ändern (sonst gehen Daten auf installierten Geräten kaputt).
- **Bilder getrennt:** Tabelle `images` (`{ id, blob }`), Datensätze referenzieren nur IDs. Listenabfragen bleiben schnell, das Backup kann Bilder separat behandeln.
- **Repositories** (`src/db/repositories.ts`) kapseln Schreibzugriffe und bekommen die Zeit als Parameter.
- **Einstellungen** als Key-Value-Tabelle `settings`. Geräte-bezogenes (Wetter-Cache, Flags) wird vom Backup ausgeschlossen.
- **Zeitformate:** Zeitpunkte als Epoch-Millisekunden, Kalendertage als lokales `YYYY-MM-DD`. IDs per `crypto.randomUUID()` (mit Fallback außerhalb eines Secure Context).
- **Speicher-Persistenz:** Web fragt `navigator.storage.persist()`; nativ ist der Speicher automatisch dauerhaft.

## 5. Plattform-Schicht (Web vs. APK)

`src/platform/types.ts` definiert Interfaces, `src/platform/index.ts` wählt mit `Capacitor.isNativePlatform()` die Implementierung. Features importieren nur aus `platform`.

| Interface | Web/PWA | APK (Capacitor) |
|---|---|---|
| `photoSource` | `<input type=file capture/multiple>` | gleich (WebView öffnet Kamera-App/Galerie) |
| `secretStore` (API-Key) | AES-GCM, nicht exportierbarer `CryptoKey` in eigener IndexedDB | `@aparajita/capacitor-secure-storage` (Android-Keystore) |
| `persistentStorage` | `navigator.storage.persist()` | immer „dauerhaft“ |
| `fileSaver` (Backup) | Download | `@capacitor/filesystem` + `@capacitor/share` (Teilen-Menü) |
| `backButton` | nichts (Browser) | `@capacitor/app`: zurück, sonst „Heute“, dort App schließen |
| `notifications` | nichts | `@capacitor/local-notifications` (ungenau geplant) |
| `locationSource` | `navigator.geolocation` | gleich (Capacitor beantwortet die Berechtigung) |
| `tick` (Haptik) | `navigator.vibrate` | gleich, braucht `VIBRATE` im Manifest |

**Für eine neue App:** zuerst die Interfaces festlegen, Web-Implementierung schreiben, nativ nur dort ergänzen, wo das WebView es nicht selbst kann.

## 6. Build-Modi und Sicherheit

- `npm run build` → Web/PWA mit Service Worker und Manifest.
- `npm run build:native` → `vite build --mode native`: **ohne** vite-plugin-pwa (kein Service Worker im WebView), eigene CSP. `base` bleibt `'/'`, weil das WebView unter `https://localhost/` ausliefert und ein Neuladen auf Unterseiten sonst Assets falsch sucht.
- **Content Security Policy** als Meta-Tag, an einer Stelle (`src/csp.ts`) mit Test. `connect-src` nur auf die erlaubten Hosts (hier OpenRouter, Open-Meteo, Hugging Face für Modelldateien). Neuer Host = CSP + Test ändern.
- **API-Key:** nie loggen, nie im Klartext speichern, nie exportieren; eigene Datenbank, damit das Backup ihn technisch nicht erfassen kann.
- **CORS:** Die genutzten APIs erlauben Aufrufe aus dem Browser (`Access-Control-Allow-Origin: *`), auch vom WebView-Origin `https://localhost`. Für eine neue API vorher prüfen; nur wenn eine blockt, `CapacitorHttp` für genau diesen Aufruf.

## 7. Bild-Pipeline

Ziel: Foto rein → freigestelltes, zugeschnittenes Bild + Thumbnail + KI-Tags raus, ohne die UI zu blockieren.

1. **Aufnehmen/Auswählen** über `platform/photoSource`.
2. **Job anlegen** in der Dexie-Tabelle `jobs`. Der Status ist der nächste fällige Schritt: `waiting → segmenting → classifying → review` bzw. `failed`. Läuft, solange die App offen ist; nach Neustart, `online`-Event oder Rückkehr in den Vordergrund geht es weiter (keine Background-Sync-Annahmen unter Android).
3. **Verkleinern** im Web Worker (`pipeline/image.worker.ts`): `createImageBitmap` (berücksichtigt EXIF-Drehung) → `OffscreenCanvas` → WebP, lange Kante max. 1600 px.
4. **Freistellen** im eigenen Worker (`pipeline/segment/transformers.worker.ts`) hinter dem Interface `segment(photo, onProgress?) → Promise<Blob>` (RGBA). Modell ormbg über transformers.js:
   - WebGPU (fp16 wenn möglich) mit Probelauf; scheitert er, neuer Worker mit WASM (q8).
   - Modelldateien lädt transformers.js beim ersten Mal von Hugging Face und legt sie selbst in Cache Storage. **Nicht** in den Workbox-Precache (zu groß). Funktioniert auch in der APK ohne Service Worker.
   - ORT-WASM wird selbst ausgeliefert (gepinnte Version mit Test), nicht vom CDN.
   - Download-Fortschritt in klarem Deutsch anzeigen.
   - Max. 1 Freistellung gleichzeitig, API-Aufrufe max. 3 parallel.
5. **Zuschneiden** auf die Alpha-Maske mit Rand, Thumbnail 400×400 WebP mit Alpha.
6. **Klassifizieren** über OpenRouter (Vision-Modell, Structured Outputs mit JSON-Schema, Antwort validieren).
7. **Prüf-Screen:** die Nutzerin bestätigt/korrigiert, erst dann wird der Datensatz angelegt und der Job gelöscht.

Für eine neue App mit anderem Bildzweck: Schritte 3, 4 und 5 bleiben fast gleich, nur das Modell und der Klassifizier-Prompt ändern sich.

## 8. Externe KI über OpenRouter

- Direkt aus dem Client, mit dem Key der Nutzerin. Client in `src/services/openrouter/client.ts`.
- **Modell-IDs nie hart codieren:** Defaults an genau einer Stelle (`defaults.ts`), sonst aus den Einstellungen.
- Strukturierte Antworten: `response_format: { type: 'json_schema', json_schema: { strict: true, … } }` plus `provider: { require_parameters: true }`. Antwort trotzdem als `unknown` validieren; unbekannte IDs fallen weg.
- Kosten: `usage.cost` aus jeder Antwort in einen Kostenzähler. Teure Aktionen (Bildgenerierung) nur nach Kostenanzeige und Bestätigung.
- Fehler (auch in 200-Antworten) auf deutsche Meldungen mit nächster Aktion abbilden (401 Key, 402 Guthaben, 429, 5xx).
- Systemprompts als eigene `.md`-Dateien, per `?raw` importiert.

## 9. APK bauen und verteilen

- `npm run apk` (Skript `scripts/build-apk.mjs`): `build:native` → `npx cap sync android` → Gradle im Docker-Image `ghcr.io/cirruslabs/android-sdk:36`. Der PC braucht nur Docker Desktop.
- **Signieren:** `npm run apk:keystore` erzeugt einmalig einen Release-Keystore außerhalb des Repos (`~/.claudia-signing`). Ohne denselben Schlüssel installiert Android kein Update → nur Deinstallieren = Daten weg. Schlüssel doppelt sichern.
- **versionCode = Anzahl Git-Commits**, also erst committen, dann bauen.
- **appId nie ändern** (`app.claudia`): Updates, Daten und Berechtigungen hängen daran.
- Verteilung ohne Play Store: APK per Drive teilen oder `adb install -r`.
- Berechtigungen minimal halten und im Manifest begründen.
- Details: `docs/apk-bauen.md`, Umzug PWA → APK per ZIP-Backup: `docs/umzug-pwa-apk.md`.

## 10. Entwicklung und Test am Handy

- `npm run dev`, Handy per USB mit `adb reverse tcp:5173 tcp:5173` → am Handy `http://localhost:5173` (gilt als Secure Context: Service Worker, Kamera, Geolocation funktionieren).
- Kein selbstsigniertes Zertifikat und kein Tunnel nötig.
- Gate vor jedem Commit: `npm run check` (Typecheck + Lint + Vitest) und `npm run build`.
- Nach jeder Phase eine Handy-Checkliste (`docs/checkliste-phase-*.md`).
- Dev-only-Seiten (z. B. Beispieldaten, Modellvergleich) nur hinter `import.meta.env.DEV` und per dynamischem Import, damit sie nicht im Build landen.

## 11. Rezept für eine neue App auf diesem Gerüst

1. Repo kopieren, Features und Engine leeren, `types/domain.ts` und Dexie-Schema (Version 1) neu schreiben.
2. **Neue appId** in `capacitor.config.ts` und `android/` (einmal festlegen, danach nie ändern), App-Name, Icons aus einer SVG.
3. Externe Hosts festlegen → CSP + Test anpassen.
4. Plattform-Interfaces übernehmen, nicht benötigte Plugins entfernen (`npm uninstall`, `npx cap sync`), Manifest-Berechtigungen anpassen.
5. Fachlogik als reine Funktionen in `engine/` mit Tests, UI in `features/`.
6. Bild-Pipeline nur behalten, wenn Fotos verarbeitet werden; Modell austauschbar hinter `segment`.
7. Eigenen Keystore erzeugen (nie den von Claudia verwenden), committen, `npm run apk`.
