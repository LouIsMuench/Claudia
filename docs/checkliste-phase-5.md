# Handy-Checkliste Phase 5 – Android-App (APK)

Vorher: `npm run apk:keystore` (einmalig, Ordner sichern!), committen, `npm run apk`. Nur signierte APKs testen.

## Installation und Update

- [ ] **Installation aus Datei:** APK über Google Drive teilen, am Handy antippen, „unbekannte Quellen“ für Drive erlauben, installieren. Symbol „Claudia“ mit Kleiderbügel erscheint.
- [ ] Erster Start: kurzer Splash mit Logo (hell bzw. dunkel passend zum Handy), dann Onboarding.
- [ ] **Update über die alte Version:** ein paar Teile anlegen → am PC einen Commit machen → `npm run apk` (versionCode +1) → `adb install -r apk\claudia-1.0.0-<N+1>.apk` bzw. per Drive „Aktualisieren“ → Teile, Outfits, API-Key sind noch da.
- [ ] Eine APK mit gleicher oder kleinerer Nummer lässt sich nicht drüberinstallieren (Android meldet einen Fehler) – erwartetes Verhalten.

## WebView-Grundlagen

- [ ] **Zurück-Taste / Zurück-Geste:** Heute → Schrank → Teil öffnen → Zurück → Schrank → Zurück → Heute → Zurück → App schließt sich. Auf einer Unterseite (z. B. Mehr → Sichern) führt Zurück zur vorherigen Seite, nie direkt raus.
- [ ] **Nichts unter Status- oder Navigationsleiste:** Überschriften auf allen Tabs unter der Uhr/Akku-Zeile, untere Navigation über der Gesten-Leiste bzw. den drei Knöpfen. Auch quer gehalten, falls das Handy dreht.
- [ ] **Tastatur verdeckt keine Felder:** Claudia-Chat (Eingabefeld bleibt über der Tastatur), Ortssuche auf „Heute“, API-Key in den Einstellungen, Notiz im Item-Detail.
- [ ] Hell/Dunkel: Systemeinstellung umschalten → App folgt, Statusleisten-Symbole bleiben lesbar.

## Gerätezugriff

- [ ] **Kamera:** Schrank → Foto aufnehmen → Kamera-App öffnet sich direkt (ohne Berechtigungsfrage) → Foto landet in der Warteschlange. Falls stattdessen nur die Dateiauswahl kommt: notieren (dann doch `@capacitor/camera`).
- [ ] **Galerie mit Mehrfachauswahl:** mehrere Fotos auf einmal auswählen → alle kommen in die Warteschlange.
- [ ] **Standort:** Heute → Ort → „Meinen Standort verwenden“ → Android fragt nach dem Standort („Ungefähr“ reicht) → Wetter erscheint. Abgelehnt → deutsche Meldung, Stadtsuche geht.
- [ ] **API-Key:** eingeben, App komplett schließen (aus „Zuletzt verwendet“ wischen), neu öffnen → Erkennen/Chat funktionieren ohne neue Eingabe.
- [ ] Einstellungen → Speicher zeigt „dauerhaft“.
- [ ] OpenRouter (Erkennen, Chat, Anprobe-Preis) und Wetter laden ohne Fehlermeldung.

## Sicherung

- [ ] Mehr → Sichern → „Sicherung speichern“ → Teilen-Menü → Google Drive → Datei liegt in Drive.
- [ ] Teilen-Menü einfach schließen → keine Fehlermeldung, „zuletzt gesichert“ ändert sich nicht.
- [ ] „Sicherung auswählen“ → die ZIP aus Drive/Downloads wählen → „Ersetzen“ → alles wieder da (Round-Trip).
- [ ] **Umzug aus der Browser-App** nach `docs/umzug-pwa-apk.md` einmal komplett durchspielen.

## Daten hängen nicht mehr an Chrome

- [ ] Chrome → Einstellungen → Datenschutz → **Browserdaten löschen** (alles, „Gesamte Zeit“) → Claudia-App öffnen → alles noch da.
- [ ] **Deinstallation löscht die Daten:** vorher sichern! Dann App deinstallieren, neu installieren → Onboarding, leerer Schrank → Sicherung einspielen → alles wieder da. (API-Key neu eingeben.)

## Notizen

- APK-Größe: ______ MB
- Android-Version / WebView-Version (Einstellungen → Apps → Android System WebView): ______
