# Claudia – Ist-Stand, geplante und ausgeschlossene Features (Codebase-Inventur, Stand 2026-11-26)

Quellen sind Dateien im Repo `C:/Users/Louis/Documents/Claude/Claudia` (Pfade relativ dazu) und `git log` (Commit-Hashes). Keine Web-Recherche. „Implementiert“ heißt: Code und Commit vorhanden; viele Punkte sind am echten Gerät bzw. live mit API-Key noch nicht getestet (jeweils markiert).

## 1. Welche Features sind heute implementiert?

### Takeaway
Claudia ist für eine einzelne, nicht technische Nutzerin gebaut und deckt Phasen 0–4 und 6 weitgehend ab: Schrank per Foto (lokal freigestellt, per KI getaggt), regelbasierte Outfit-Vorschläge als Swipe-Stapel mit Wetter, Lernen aus Swipes und Farbtyp, selbst kombinieren, Lookbook, Chat mit „Claudia“, Shop-Check (auch im Chat), KI-Anprobe auf Avatar, Backup und eine Android-APK. Mehrere Teile sind nur im Code fertig und live bzw. am Gerät ungetestet.

### Cited Findings

**Plattform / Rahmen**
- Bottom-Navigation: Schrank · Kombinieren · Heute (Mitte, Startseite) · Claudia · Mehr; unter „Mehr“: Lookbook, Anprobe-Avatar, Abgelehnte Looks, Was Claudia sich merkt, Mein Farbtyp, Shop-Check, Einstellungen, Sichern — [src/app/App.tsx, src/features/settings/MorePage.tsx]; [SPEC.md §10]
- Installierbare PWA mit Offline-App-Shell (vite-plugin-pwa) — [PLAN.md 0.3]
- Android-APK über Capacitor 8 (appId `app.claudia`), signiert, im Docker gebaut; Daten im privaten App-Speicher, API-Key im Android-Keystore; nur Berechtigungen INTERNET und ungefährer Standort — [SPEC.md §0 „Android-App“]; Commits `80f9bb7`, `bd52dba`, `61ab7fe`. Gerätetests 5.5–5.9 noch offen — [PLAN.md Phase 5]
- Hell/Dunkel-Theme, Material Symbols statt Emojis, App-Schrift DM Sans offline — [SPEC.md §10]; Commits `8cb32be`, `8600890`
- Onboarding mit API-Key-Eingabe (AES-GCM-verschlüsselt bzw. Keystore), Hinweis auf Ausgabenlimit, Key-Prüfung — [PLAN.md 1.7]; [SPEC.md §0 „API-Key“]
- Einstellungen: „Meine Modelle“ mit Suche in der OpenRouter-Modellliste, Zuordnung pro Aufgabe (Erkennen, Chat, Anprobe, Farbanalyse), monatlicher Kostenzähler, Speicher-Persistenzstatus, Orte (Zuhause/Uni) — [SPEC.md §0 „Modellverwaltung“]; [src/features/settings/ModelSettings.tsx, PlaceSettings.tsx]
- Backup als ZIP (JSON + Bilder, nie der API-Key), Import ersetzt den ganzen Schrank; nativ über Teilen-Menü — [SPEC.md §0 Phase 1 + Android]; Commit `ca629f5`

**Schrank / Katalog**
- Fotos per Kamera oder Galerie-Mehrfachauswahl, Resize auf 1600 px WebP im Worker, persistente Job-Warteschlange (fortsetzbar nach Neustart/online) — [PLAN.md 1.2–1.3]
- Lokales Freistellen (Hintergrund entfernen) mit ormbg über transformers.js, WebGPU mit WASM-Fallback, Modell ~44–88 MB einmaliger Download — [SPEC.md §0 „Freistellen“]; Commit `b0ed39e`. Kein Radierer für Bügelreste (1.13 offen)
- Automatische Klassifizierung per Vision-LLM (OpenRouter, Structured Output): Kategorie (33 Kategorien inkl. Sweatjacke, Gürtel, Schmuck), Farben mit Hex und Anteil, Muster, Material, Stile (8), Anlässe, Saisons, Wärme 1–5, Formalität 1–5, Wetterempfindlichkeit, Gürtelschlaufen, Marke — [src/types/domain.ts]; [SPEC.md §4, §5.3]
- Prüf-Screen: großer Freisteller, Tag-Chips, „Passt“, nacheinander durch alle Fotos — [PLAN.md 1.9]
- Katalog-Raster mit Filtern: Slot/Kategorie, Farbfamilie, Anlass, Saison, Stil, Favoriten, „lange nicht getragen“ (Default 60 Tage) — [PLAN.md 1.10]; Filterleisten in Daumennähe über der Navigation — Commit `fea9f79`
- Item-Detail: Tags bearbeiten, Favorit, Trage-Anzahl + zuletzt getragen, „heute getragen“, archivieren, löschen — [PLAN.md 1.11]; [src/features/wardrobe/ItemDetailPage.tsx]

**Outfit-Engine (lokal, regelbasiert, getestet)**
- Harte Filter: Status, Anlass, Temperatur/Saison, Regen + wetterempfindliche Schuhe, höchstens ein lautes Muster — [SPEC.md §0 Phase 2, §6.2]
- Score-Faktoren: Farbharmonie (Neutrale inkl. Denim/Navy, analog/komplementär), Formalität, Schuh-Passung, Wetter-Wärme, Stil-Kohärenz, Trage-Historie (lange nicht getragen = Bonus, kürzlich getragen = Malus), gelernte Vorlieben, Hoodie-Bonus, Vielfalt im Stapel — [SPEC.md §0 Phase 2 „Startgewichte“]
- Lernen aus Swipes: Gewicht pro Teil und pro Teile-Paar, aus Feedback-Tabelle neu berechnet — [SPEC.md §0 „Scoring-Modell“]
- Begründungstext pro Outfit (bis 3 Stichworte, z. B. „Hose lange nicht getragen“, „steht deinem Farbtyp“) — [SPEC.md §0 Phase 2]
- Layering: offene Teile (Strickjacke, Blazer, Weste, Sweatjacke) über dünnem Oberteil/Kleid unter 20 °C gefühlt — [SPEC.md §0 „Layering“]; Commit `fadafc0`
- Gürtel automatisch passend (nur Hosen mit Schlaufen, Farbe wie Schuhe oder neutral) — [SPEC.md §0 6.2]; Commit `c2b8781`
- Faktor „steht dir“ gegen Palette des Farbtyps (nur gesichtsnahe Teile), abschaltbar — [SPEC.md §0 6.7]
- Jacken-/Mantel-Hinweiskarte statt Jacke im Outfit (unter 16 °C oder bei Regen) — [SPEC.md §0 Phase 2 „Heute“]
- Nutzer-Regler (Farbe, Formalität, Wetter, Vorlieben, Schuhe, Stil, Historie, „steht dir“, Hoodie-Bonus, Vielfalt) als begrenzte Multiplikatoren 0,25×–3× — [SPEC.md §0 6.9]

**Heute**
- Wetterkarte (Open-Meteo, gefühlte Temp., Regen-Hinweis ab 30 %, UV-Hinweis ab >3), Standort per GPS oder Stadtsuche, 1-h-Cache, Offline-Fallback — [SPEC.md §0 „Wetter“]
- Tagesziel: Zuhause + Uni oder einmaliger Ort; Engine nimmt die kältere Temperatur/Regen beider Orte — [SPEC.md §0 „Tagesziel“]; Commit `c1a24ac`
- Anlass-Chips (Defaults: Alltag, Uni/Arbeit, Gemütlich/Zuhause, Date, Ausgehen/Party, Sport, Festlich, Familie) — [SPEC.md §4]
- Swipe-Stapel: rechts = gefällt, links = nein, hoch = „Ziehe ich an“ (Trage-Log), plus Knöpfe, Lookbook-Speichern, Anprobe-Knopf; zeigt vorhandenes Anprobe-Bild statt Einzelteilen — [SPEC.md §6.3]; Commit `8115980`
- „Abgelehnte Looks“: weggewischte Outfits zurücknehmen oder zu „gefällt mir“ machen — Commit `59dd831`; [SPEC.md §0]

**Kombinieren / Lookbook**
- Selbst kombinieren: Karussells (Oberteil/Unterteil/Schuhe bzw. Kleid-Modus), Reihen „Darüber“ (Layer) und „Gürtel“, Schlösser, score-basiertes „Mischen“, Speichern, getragen, Anprobe — [SPEC.md §0 Phase 2, §6.4]
- Lookbook gespeicherter Outfits mit Anlass-Filter, „heute getragen“, entfernen, Anprobe-Bild — [PLAN.md 2.10]; [SPEC.md §6.5]

**Claudia-Chat (LLM über OpenRouter)**
- Chat mit Persona (kurz, Deutsch, ehrlich), Kontext = ganzer Katalog als kompaktes JSON, Wetter, Anlass, 14 Tage Historie, Vorlieben, ggf. Farbprofil, Merkzettel, Regler — [SPEC.md §0 Phase 3, 6.8, 6.11]
- Antwort mit bis zu 3 Outfit-Karten (gegen Katalog validiert), Aktionen „Heute an“, „Lookbook“, Anprobe; Verlauf gespeichert und löschbar; Beispielfragen — [SPEC.md §0 Phase 3]
- Claudia schlägt Merkzettel-Notizen, Regler-Änderungen oder Reset vor; wirkt erst nach Bestätigung; Seite „Was Claudia sich merkt“ — [SPEC.md §0 6.10–6.11]; Live-Test 6.12 offen — [PLAN.md]

**Shop-Check**
- Foto eines Teils im Laden → Klassifizierung des rohen Fotos (ohne Freistellen), Anzahl guter neuer Outfits (Schwelle Score 0,65) + Top 5, ähnliche vorhandene Teile, regelbasiertes Fazit (0 / 1–4 / ≥5 Outfits), „Gekauft → in den Schrank“ — [SPEC.md §0 Phase 3 Shop-Check]; Commit `a6e895e`
- Shop-Check im Chat: Foto senden, Claudia erklärt mit Engine-Zahlen, Outfits „mit dem neuen Teil“, Rückfragen, Google-Suchvorschläge als externe Links bei Lücken — [SPEC.md §0 „Shop-Check im Chat“]; Commit `324a7dd`. Live mit Key ungetestet

**Anprobe (virtuelles Try-on)**
- Avatar: eigenes Ganzkörperfoto oder neutrale Schaufensterfigur — [SPEC.md §0 Phase 4]
- Bildgenerierung über OpenRouter Images API mit Avatar + bis zu 4 Kleidungsstücken; Kostenschätzung auf dem Knopf (~4,5–4,7 Cent), Cache pro Outfit+Avatar, „neu generieren“, Abbrechen, 3-min-Timeout; Einstiege aus Heute, Kombinieren, Chat, Lookbook — [SPEC.md §0 Phase 4]

**Farbtyp**
- Profil (Unterton, Hautton, Kontrast, Haar, Augen, Farbtyp Frühling/Sommer/Herbst/Winter) von Hand oder per KI-Analyse eines Nahfotos (nicht gespeichert) bzw. Avatar-Fotos, inkl. ausführlichem Analysetext; wirkt im Chat und in der Engine, je einzeln abschaltbar — [SPEC.md §0 6.5–6.8]; Live-Analyse 6.6b ungetestet — [PLAN.md]

### Inferences
- Claudias Differenzierung liegt im Lernen aus Swipes, der Wetter-/Tagesziel-Logik, dem lokalen Freistellen, Shop-Check mit Outfit-Zählung, Farbtyp und dem anpassbaren KI-Chat.
- Viel steckt in lokaler Regel-Logik; KI-Aufrufe sind auf Erkennen, Chat, Farbanalyse und Anprobe begrenzt und kosten jeweils Centbeträge über den eigenen OpenRouter-Key.

### Gaps
- Kein Gerätebericht im Repo, der bestätigt, dass Phasen 1 (Checkliste) und 5.5–5.9 am Handy durchgelaufen sind.
- `docs/naechste-session-1.6.md` ist eine alte Start-Anweisung für Schritt 1.6 (inzwischen erledigt), kein neuer Plan.

## 2. Welche Features sind geplant, aber noch nicht gebaut?

### Takeaway
Offene Plan-Schritte sind fast nur Tests/Prüfungen (Live-Tests, Gerätetests) plus der Radierer-Pinsel; echte neue Features stehen nur in SPEC §9 „Später / optional“ und in einzelnen „Verschoben“-Notizen.

### Cited Findings
- Offen in PLAN.md: 1.13 Radierer-Pinsel im Prüf-Screen (nur falls Bügel mitfreigestellt werden); Handy-Checkliste Phase 1 — [PLAN.md Phase 1]
- Offen: 5.5–5.7 Gerätetests (WebView-CORS, Zurück-Taste, Edge-to-Edge, Tastatur, Kamera/Key/Standort nativ, Backup im WebView), 5.8 Update-Test zweier signierter Builds + Umzug PWA→APK, 5.9 Freistellen im WebView — [PLAN.md Phase 5]
- Offen: 6.4 echte Anprobe mit Gürtel (kostet Geld), 6.6b Live-Farbanalyse, 6.12 Live-Test „Claudia anpassen“ — [PLAN.md Phase 6]
- SPEC §9 „Später / optional (nicht jetzt bauen, aber nicht verbauen)“: Ausmist-Modus per Swipe (behalten/aussortieren); Accessoires in der Logik (Taillengürtel am Kleid fehlt; Taschen, Schals, Mützen, Schmuck stehen im Datenmodell, werden aber nicht genutzt); Packliste für Reisen; Lückenanalyse; Statistiken (meistgetragen, Kosten pro Tragen über optionales Preisfeld); Sync zwischen Geräten — [SPEC.md §9, §6.2]
- Vorbereitet, aber ohne UI: Item-Status `sortOut` existiert im Typ (für Ausmisten), `price?: number` im Item-Typ, aber nicht im Tag-Editor — [src/types/domain.ts Z. 144]; [SPEC.md §4 Entscheidung]
- Verschoben aus Phase 1: Anlässe und Schwelle „lange nicht getragen“ in den Einstellungen bearbeiten (Datenmodell da, UI fehlt); „Outfits mit diesem Teil“ im Item-Detail nur als Anzahl; Aufräumen verwaister Bilder; automatisches Retry bei 429/5xx — [SPEC.md §0 „Umsetzung Phase 1 – Verschoben“]
- Verschoben aus Phase 4: Preis pro Bild im Modellfeld der Einstellungen; Anprobe-Bild teilen/in Galerie speichern; Jacke auf der Outfit-Karte zeigen — [SPEC.md §0 Phase 4 „Verschoben“]
- Statisches Hosting (z. B. Cloudflare Pages) für eine feste HTTPS-Adresse der PWA „früher oder später“ — [SPEC.md §0 Rahmendaten, „Lokale Entwicklung“]
- Offene Entscheidung: Zero-Data-Retention (`provider.zdr`) bei OpenRouter für die Farbanalyse nicht eingeschaltet, offen für Louis — [SPEC.md §0 Doku 6.6]
- Mögliche spätere Änderung: regelbasiertes Shop-Check-Fazit „kann später durch eine Claudia-Antwort ersetzt werden“ (im Chat-Shop-Check faktisch schon so) — [SPEC.md §0 Phase 3 Shop-Check]

### Inferences
- Für einen Konkurrenzvergleich (Pureple, Cladwell, Nouva) sind Ausmist-Modus, Packliste, Lückenanalyse, Statistiken/Cost-per-Wear, Kalender-/Outfit-Planung und Sync die naheliegenden Felder, die Claudia als „später“ führt oder gar nicht erwähnt.
- Nicht im Repo erwähnt (also weder geplant noch ausgeschlossen, soweit gefunden): Outfit-Kalender/Vorausplanung für künftige Tage, Capsule-Wardrobe-Funktionen, Social/Community, Import von Produktbildern aus Online-Shops per Link, Wäsche-Status. (Unsicher: per Textsuche in SPEC/PLAN nicht gefunden, nicht erschöpfend im Code geprüft.)

### Gaps
- Keine Priorisierung der §9-Punkte im Repo; keine Phase 7 in PLAN.md.

## 3. Was ist ausdrücklich ausgeschlossen oder verworfen?

### Takeaway
Ausgeschlossen sind Backend, Account und Sync (vorerst), alles, was die Nutzerin selbst einrichten muss, Cloud-Freistellen über generative Modelle, sowie eine Reihe von technischen Alternativen.

### Cited Findings
- Kein Backend, kein Account, kein Sync „vorerst bewusst ausgeschlossen“ — [SPEC.md §1]
- Externe Aufrufe nur OpenRouter, Open-Meteo und Hugging Face (Modelldateien); neue Hosts nur mit CSP-Änderung + Test — [SPEC.md §0 „Plattformweiche und Sicherheit“]; [CLAUDE.md Regeln]
- Freistellen nicht über OpenRouter/generative Modelle, weil sie Muster/Logos verfälschen; nur lokales Segmentierungsmodell — [SPEC.md §1]
- Kein Tailscale o. Ä., nichts, was die Nutzerin selbst einrichten müsste — [SPEC.md §0 „Lokale Entwicklung“]; [CLAUDE.md]
- Kein „Alle Teile neu freistellen“ — [SPEC.md §0 Freistellen]
- Farbtyp: aus dem Foto wird nur der Farbtyp gelesen, **keine Figur**; Claudia urteilt nie über Aussehen/Haut/Körper — [PLAN.md Phase 6 Einleitung]; [SPEC.md §0 6.8]
- Feste Prompts bleiben unverändert; Claudia darf nur Notizen und Whitelist-Regler vorschlagen, nie automatisch übernehmen — [PLAN.md Phase 6]; [SPEC.md §0 6.11]
- Jacken/Mäntel werden nicht gescort, nicht im Swipe-Stapel, nur als Hinweiskarte — [SPEC.md §6.2]
- Kein Play Store, APK wird direkt installiert; TWA verworfen zugunsten Capacitor — [SPEC.md §0 Android-App]
- Android-Cloud-Backup deaktiviert (`allowBackup="false"`), Sicherung nur per ZIP — [SPEC.md §0 Android-App]
- Kein zweiter LLM-Aufruf für das Shop-Check-Fazit auf der Shop-Check-Seite (regelbasiert) — [SPEC.md §0 Phase 3]
- Keine Strumpfhosen-Logik; Tagesziel ohne Abfahrtszeiten — [SPEC.md §0 Phase 2, Wetter]
- Notizen von Hand anlegen geht nicht (nur über Claudia) — [SPEC.md §0 6.10]
- Verworfene Technik: imgly (AGPL, ORT-Version), BiRefNet, RMBG (nicht-kommerziell), `@use-gesture/react`, ESLint, Workbox-Cache für Modelle, `@capacitor/camera`/`geolocation`/`keyboard` — [SPEC.md §0]

### Inferences
- Konkurrenz-Features mit Cloud-Konto, Community/Social, Sync oder Shopping-Affiliate passen nicht zum Local-first-Prinzip; Sync steht nur als „später“.

### Gaps
- Keine explizite Aussage zu Social-/Community-Features oder Werbung/Affiliate im Repo gefunden.

## 4. Zentrale Rahmenbedingungen

### Takeaway
Eine Nutzerin, Android, Deutsch, unter 100 Teilen, alles lokal, KI nur über den eigenen OpenRouter-Key mit Kostenanzeige.

### Cited Findings
- Persönliche App für **eine Nutzerin** auf Android; Claudia ist auch die Persönlichkeit der App — [SPEC.md Einleitung]
- Schrankgröße unter 100 Teile → Chat bekommt immer den ganzen Katalog — [SPEC.md §0 Rahmendaten]
- Local-first: alle Daten in IndexedDB auf dem Gerät; Katalog, Filter, Kombinieren und regelbasierte Vorschläge offline — [SPEC.md §1]
- KI über OpenRouter mit eigenem Key; Modell-IDs nie hart codiert, Defaults: Erkennen `anthropic/claude-haiku-5.5`, Chat `anthropic/claude-sonnet-5.5`, Bild `google/gemini-nano-banana-2.1`, Farbanalyse `anthropic/claude-opus-5.5` — [SPEC.md §0 OpenRouter, 6.6]; [CLAUDE.md]
- Kosten: Erkennen ≈ 0,04 Cent/Teil, Chat ≈ 1,2–2 Cent/Frage, Anprobe ≈ 4,7 Cent, Farbanalyse ≈ 3–4 Cent; teure Aktionen nur nach Kostenanzeige und Bestätigung — [SPEC.md §0 Phasen 3, 4, 6.6]; [CLAUDE.md]
- Wetter von Open-Meteo (kostenlos, ohne Key) — [SPEC.md §0 Wetter]
- Nicht-Technik-Nutzerin: nichts selbst installieren/konfigurieren außer API-Key; Fehlermeldungen klares Deutsch mit nächster Aktion; UI Deutsch in Du-Form — [CLAUDE.md Regeln]
- API-Key nie loggen, nie im Klartext, nie exportieren — [CLAUDE.md]

### Inferences
- Jedes übernommene Konkurrenz-Feature muss ohne Server, ohne Konto und mit Cent-Kosten pro KI-Aufruf auskommen und in klarem Deutsch bedienbar sein.

### Gaps
- Keine Aussage zu iOS; nur Android (und PWA im Browser).
