# Phase 5 starten – Android-App (APK)

Phase 4 von Claudia ist fertig. Starte jetzt **Phase 5 (Android-App)**: Claudia soll als installierbare APK laufen, damit die Daten nicht mehr am Chrome-Speicher hängen.

Lies zuerst `CLAUDE.md`, `SPEC.md` (vor allem Abschnitt 0, „Plattformweiche und Sicherheit“ und „Lokale Entwicklung und Handy“) und `PLAN.md` vollständig. Prüfe mit `git log`, welche Schritte schon erledigt sind, und setze dort fort, wo der Plan steht.

Arbeitsweise für diese Phase:
- Arbeite die Schritte der Phase aus `PLAN.md` einzeln ab. Nach jedem Schritt: `npm run check` und `npm run build` grün, Häkchen in `PLAN.md` setzen, Git-Commit mit klarer englischer Message.
- Halte die Regeln aus `CLAUDE.md` ein, besonders: Gerätezugriff nur über `src/platform/` (die Features ändern sich nicht), Modell-IDs nie hart codieren, `src/engine/` nur mit Tests ändern, neue externe Hosts nur mit CSP-Änderung, API-Key nie loggen, nie im Klartext, nie exportieren.
- Lies aktuelle Doku nach, statt zu raten (Capacitor, Android-Build, jedes Plugin vor dem Einbau). Bevorzuge offizielle Capacitor-Plugins; ein Community-Plugin nur mit kurzer Begründung (Pflege, Lizenz) in SPEC 0.
- Bei Architekturentscheidungen mit Tragweite: Optionen kurz nennen, dann entscheiden oder mich fragen. Ergebnis in `SPEC.md` Abschnitt 0 eintragen; die alte Zeile „Kein APK-Build jetzt“ ersetzen.
- Die Nutzerin ist keine Technik-Nutzerin: Installation und Updates müssen mit einer Anleitung in klarem Deutsch klappen, ohne dass sie etwas einrichten muss außer „Installation aus unbekannten Quellen erlauben“ und dem API-Key.

Schwerpunkte dieser Phase:
- **Weg:** Capacitor (bestehende Vite-App im WebView, Daten im privaten App-Speicher). Kurz begründen, warum nicht TWA/Bubblewrap (hängt an Chrome-Daten und braucht Hosting). Kein Play Store, die APK wird direkt installiert.
- **PC-Voraussetzungen:** Prüfe, was für den Android-Build fehlt (JDK, Android SDK bzw. Android Studio, Umgebungsvariablen). Installiere nichts ungefragt; gib mir eine kurze Liste der Schritte, die ich selbst machen muss, und warte darauf, bevor du baust.
- **Build:** `npm run apk:debug` für Tests per USB (`adb install -r`), `npm run apk:release` für die signierte APK. Service Worker nur im Web-Build. Prüfe, dass die CSP im WebView greift und OpenRouter/Open-Meteo erreichbar bleiben (CORS mit dem Capacitor-Origin testen).
- **Plattform-Schicht:** native Implementierungen für Foto (Kamera und Galerie mit Mehrfachauswahl), Key-Speicher im Android-Keystore, Standort; `persist()` gibt nativ „dauerhaft“ zurück. Die Weiche (nativ oder Web) steht an genau einer Stelle in `src/platform/`.
- **Backup:** Download per `<a download>` funktioniert im WebView nicht zuverlässig. Export über Speichern-/Teilen-Dialog, Import über Dateiauswahl. Round-Trip-Test am Gerät.
- **Signierung und Updates:** Release-Keystore außerhalb des Repos (in `.gitignore` absichern), Passwörter nicht im Code. Erkläre mir, dass ich den Keystore sichern muss: Ohne ihn lassen sich keine Updates mehr installieren, nur Neuinstallation (= Daten weg ohne Backup). Teste: neue APK über alte installieren → Daten bleiben.
- **Umzug:** Daten aus der bisherigen PWA per ZIP-Backup in die APK übernehmen; kurze Anleitung `docs/umzug-pwa-apk.md`.
- **Freistellen (1.6), falls bis dahin umgesetzt:** prüfen, ob WebGPU im Android-WebView verfügbar ist, sonst WASM; Modelldateien in die APK bündeln oder per Runtime-Cache laden (Größe der APK nennen).
- Ändere keine Features und keine Oberfläche, außer wo das WebView es verlangt.

Am Ende der Phase:
1. Eine kurze Test-Checkliste zum Durchklicken auf dem Android-Handy, als Datei `docs/checkliste-phase-5.md` und im Chat. Mit drin: Installation aus Datei, Update über alte Version, „Chrome-Daten löschen“ ändert nichts an der App, Deinstallation löscht die Daten (vorher sichern).
2. Wie ich die APK aufs Handy bekomme: per USB (`adb install -r …`) und ohne Kabel (APK-Datei z. B. über Google Drive teilen, am Handy öffnen, „unbekannte Quellen“ erlauben).
3. Was offen geblieben ist oder bewusst verschoben wurde.
