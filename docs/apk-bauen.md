# Claudia als APK bauen (für Louis)

Du brauchst nur **Docker Desktop** (läuft) und für die USB-Installation `adb` (ist da). Kein JDK, kein Android Studio.

## Einmalig: Release-Schlüssel anlegen

```powershell
npm run apk:keystore
```

Legt `%USERPROFILE%\.claudia-signing\` an mit `claudia-release.jks` (der Schlüssel) und `signing.properties` (das zufällige Passwort). Beides liegt außerhalb des Repos und kommt nie ins Git.

### Den Ordner sichern – wirklich

Android installiert ein Update nur, wenn es mit **demselben** Schlüssel signiert ist. Ist der Schlüssel weg, geht nur noch Deinstallieren + Neuinstallieren, und dabei löscht Android alle Daten der App (ohne ZIP-Sicherung ist der Schrank weg).

- Kopier den ganzen Ordner `.claudia-signing` an **zwei** Orte außerhalb des PCs, z. B. USB-Stick und Passwort-Manager (als Dateianhang) oder verschlüsselter Cloud-Ordner.
- Nicht in Google Drive der Nutzerin, nicht ins Repo, nicht per Mail.
- Neuer PC: Ordner nach `%USERPROFILE%\.claudia-signing\` zurückkopieren (oder `CLAUDIA_SIGNING_DIR` auf den Ordner setzen).

Das Skript überschreibt einen vorhandenen Schlüssel nie.

## APK bauen

```powershell
npm run apk
```

Baut die Web-App für das WebView, synchronisiert `android/` und startet Gradle im Container `ghcr.io/cirruslabs/android-sdk:36`. Der erste Lauf lädt Image und Gradle (einige Minuten), danach geht es schneller (Cache im Docker-Volume `claudia-gradle`).

Ergebnis: `apk\claudia-<version>-<versionCode>.apk`, signiert. versionCode = Anzahl Git-Commits, also **erst committen, dann bauen** – sonst hat das Update dieselbe Nummer wie das alte und Android lehnt es ab.

Ohne Schlüssel entsteht `…-DEBUG-NICHT-AN-DIE-NUTZERIN.apk`. Die nie weitergeben: Sie hat einen anderen Schlüssel, der Wechsel auf die echte App ginge nur über Deinstallieren.

## Aufs Handy

**Per USB** (USB-Debugging an):

```powershell
adb install -r apk\claudia-1.0.0-60.apk
```

`-r` installiert über die vorhandene Version, die Daten bleiben.

**Ohne Kabel (für die Nutzerin):** APK in Google Drive hochladen und mit ihr teilen. Am Handy in der Drive-App antippen → „Installieren“. Beim ersten Mal fragt Android, ob Drive Apps installieren darf: „Einstellungen“ → „Aus dieser Quelle zulassen“ an → zurück → „Installieren“. Ein Update geht genauso: neue APK antippen → „Aktualisieren“.

Play Protect warnt eventuell („unbekannte App“) – „Trotzdem installieren“ ist hier richtig, die App kommt ja von dir.

## Alternative ohne Docker

`android/` in Android Studio (Otter 2025.2.1 oder neuer) öffnen, vorher `npm run build:native` und `npx cap sync android`. Zum Signieren dort dieselbe `claudia-release.jks` verwenden, nie einen neuen Schlüssel erzeugen.
