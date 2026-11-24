# Phase 5 starten – Android-App (APK)

Phase 4 von Claudia ist fertig. Starte jetzt **Phase 5 (Android-App)**: Claudia soll als installierbare, signierte APK laufen, damit die Daten nicht mehr am Chrome-Speicher hängen.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0, „Plattformweiche und Sicherheit“ und „Lokale Entwicklung und Handy“) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Gerätezugriff nur über `src/platform/` (die Features ändern sich nicht), Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, neue externe Hosts nur mit CSP-Änderung, API-Key nie loggen, nie im Klartext, nie exportieren.
- Lies aktuelle Doku nach, statt zu raten (Capacitor 8, Android-Build, Docker-Image, jedes Plugin vor dem Einbau). Bevorzuge offizielle Capacitor-Plugins; ein Community-Plugin nur mit kurzer Begründung (Pflege, Lizenz) in SPEC 0.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen; die alte Zeile „Kein APK-Build jetzt“ ersetzen.
- Die Nutzerin ist keine Technik-Nutzerin: Installation und Updates müssen mit einer Anleitung in klarem Deutsch klappen, ohne dass sie etwas einrichten muss außer „Installation aus unbekannten Quellen erlauben“ und dem API-Key.
- Ändere keine Features und keine Oberfläche, außer wo das WebView es verlangt.

Schwerpunkte dieser Phase:
- **Weg:** Capacitor 8 (bestehende Vite-App im WebView, Daten im privaten App-Speicher). Kurz begründen, warum nicht TWA/Bubblewrap (hängt an Chrome-Daten und braucht Hosting). Kein Play Store, die APK wird direkt installiert.
- **appId:** Steht in SPEC 0 und ist als „nie ändern“ markiert; Updates, Daten und Berechtigungen hängen daran. Ist sie noch nicht festgelegt, frag mich vor 5.2.
- **Bauen in Docker:** Der PC braucht nur Docker Desktop, kein JDK und kein Android Studio. Prüfe statt „was fehlt“ nur: läuft Docker? `scripts/build-apk.mjs` (Node, damit es unter Windows ohne Pfad-Umbiegen von Git Bash läuft) führt `build:native` und `npx cap sync android` aus und startet Gradle im Image `ghcr.io/cirruslabs/android-sdk` (Tag passend zu Capacitors compileSdk, Gradle-Cache als Docker-Volume). `npm run apk` ist nur ein Wrapper. Den lokalen Weg mit Android Studio nur als Alternative nennen.
- **Von Anfang an signiert:** Debug- und Release-APK haben verschiedene Schlüssel; ein Wechsel geht nur über Deinstallieren, und dann sind die Daten weg. Darum wird auch zum Testen signiert gebaut, und die Nutzerin bekommt nie eine Debug-APK. Keystore und `signing.properties` liegen außerhalb des Repos (in `.gitignore` absichern, Passwörter nicht im Code) und werden read-only in den Container gemountet. Ohne Keystore baut das Skript eine Debug-APK mit deutlicher Warnung im Dateinamen. Erkläre mir, dass ich den Keystore sichern muss: Ohne ihn lassen sich keine Updates mehr installieren, nur Neuinstallation (= Daten weg ohne Backup).
- **Versionen:** versionCode automatisch = Anzahl Git-Commits, versionName aus `package.json`. Ohne steigenden versionCode lässt sich ein Update nicht über die alte Version installieren.
- **Build-Modus `build:native`** (Env-Variable): `base: './'`, kein Service Worker, eigene CSP für das WebView (mit Test). CORS von OpenRouter und Open-Meteo mit dem WebView-Origin `https://localhost` prüfen; nur falls ein Dienst blockt: `CapacitorHttp` für genau diesen Aufruf, mit Begründung in SPEC 0.
- **Wenig Plugins, wo das WebView es schon kann:** `src/platform/photos.ts` nutzt schon `<input type="file">` mit `multiple` und `capture`. Erst am Gerät testen, ob das reicht; nur sonst `@capacitor/camera`. Backup-Import ebenso über die normale Dateiauswahl. Plugins braucht es für: Backup-Export (`@capacitor/filesystem` + `@capacitor/share`), Key im Android-Keystore (`@aparajita/capacitor-secure-storage`, Community, gepflegt, MIT → Begründung in SPEC 0), Standort (`@capacitor/geolocation`). `persist()` gibt nativ einfach „dauerhaft“ zurück. Die Weiche (nativ oder Web) steht an genau einer Stelle in `src/platform/`.
- **Was das WebView zusätzlich verlangt:**
  - Hardware-Zurück-Taste (`@capacitor/app`): erst offenes Sheet/Dialog schließen, dann im Router zurück, erst auf der Startseite die App verlassen.
  - Edge-to-Edge (targetSdk 35+ erzwingt es): Status- und Navigationsleiste dürfen nichts überdecken; `env(safe-area-inset-*)` nutzen.
  - Tastatur schiebt Eingabefelder hoch (`@capacitor/keyboard`, `resize: 'body'`).
  - Manifest: nur benötigte Berechtigungen; was Plugins zusätzlich mitbringen, mit `tools:node="remove"` entfernen.
- **Update-Test:** wirklich mit zwei signierten Builds hintereinander (versionCode N, dann ein Commit, dann N+1 über die alte installieren) → Daten bleiben.
- **Umzug:** Daten aus der bisherigen PWA per ZIP-Backup in die APK übernehmen; kurze Anleitung `docs/umzug-pwa-apk.md`.
- **Freistellen (1.6), falls bis dahin umgesetzt:** prüfen, ob WebGPU im Android-WebView verfügbar ist, sonst WASM; Modelldateien in die APK bündeln oder per Runtime-Cache laden (Größe der APK nennen).

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy, als Datei `docs/checkliste-phase-5.md` und im Chat. Mit drin: Installation aus Datei, Update über alte Version, Zurück-Taste, nichts unter Status-/Navigationsleiste, Tastatur verdeckt keine Felder, „Chrome-Daten löschen“ ändert nichts an der App, Deinstallation löscht die Daten (vorher sichern).
2. Wie ich die APK aufs Handy bekomme: per USB (`adb install -r …`, adb läuft lokal, nicht im Container) und ohne Kabel (APK-Datei z. B. über Google Drive teilen, am Handy öffnen, „unbekannte Quellen“ erlauben).
3. Was offen geblieben ist oder bewusst verschoben wurde.
