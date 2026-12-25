Wir machen Schritt 1.6 aus PLAN.md: den Freistell-Vergleich und danach die Implementierung.

## Kontext
- Das Freistellen ist bisher ein Platzhalter (`src/pipeline/segment/none.ts`), der das Foto unverändert durchreicht. In der App erscheint deshalb überall das Originalfoto.
- Interface: `segment(photo, onProgress?): Promise<Blob>` in `src/pipeline/segment/types.ts` (RGBA, gleiche Größe wie das Foto).
- Kandidaten und Lizenzen: SPEC.md, Abschnitt „Freistellen – vorläufige Einschätzung“. Favorit ist transformers.js + BiRefNet (bzw. BiRefNet_lite). Der zweite Kandidat ist imgly. RMBG nur als Vergleich (Lizenz nicht-kommerziell, nicht ausliefern).
- Testfotos in `testdata/`: 7 Fotos, die über WhatsApp verkleinert wurden (~740 px). Darauf: Argyle-Pullover (Wand, Wäscheständer, Parkett), Jeans ×2 und Fleece-Jacke unter einem Regal mit Kuscheltieren, Lederjacke vor der Wand. Teils wenig Licht, Bügel im Bild. Originale in voller Auflösung kommen eventuell noch nach.
- Festgelegtes Foto-Setup für später: Bügel an weißer Wand im Hochformat. Helle Teile und Schuhe flach auf Parkett, von oben.

## Vorgehen
1. Zuerst die aktuelle Doku lesen (transformers.js, BiRefNet-Modellkarte, @imgly/background-removal, ggf. vite-plugin-pwa Runtime-Caching). Nicht aus dem Gedächtnis arbeiten.
2. **Vergleichsseite nur für die Entwicklung** unter `/dev/freistellen`. Sie darf nicht im Produktions-Build landen (z. B. nur bei `import.meta.env.DEV` registriert). Pro Testfoto eine Zeile: Original | imgly | BiRefNet(_lite) | RMBG. Die Freisteller auf Schachbrett-Hintergrund, mit Umschalter auf Weiß. Dazu Rechenzeit, Modellgröße und Backend (WebGPU/WASM). Fotos aus `testdata/` laden (Dev-Server-Zugriff oder Datei-Auswahl).
3. Ich schaue mir die Ergebnisse am PC und am Handy an (`adb reverse tcp:5173 tcp:5173`). Dann entscheiden wir gemeinsam. Kriterien: Kanten (Strick, Fleece), Bügel/Regal/Ständer weg, dunkel auf hell, hell auf Parkett, Ladezeit, Modellgröße, Lizenz.
4. Entscheidung in SPEC.md, Abschnitt 0, eintragen (auch: wird der Bügel mitfreigestellt?).
5. Gewähltes Modell im Worker hinter dem bestehenden Interface einbauen: WebGPU mit WASM-Fallback, Modelldateien per Runtime-Cache (`CacheFirst`). Den neuen Modell-Host zusammen mit `src/csp.ts` und dessen Test eintragen. Fortschritt beim ersten Modell-Download in klarem Deutsch anzeigen.
6. Fragen, ob „Alle Teile neu freistellen“ (für schon angelegte Teile) gleich mit rein soll.
7. `npm run check` und `npm run build` grün, dann Commit. Checkliste fürs Handy ergänzen (`docs/checkliste-phase-1.md`).

Konventionen stehen in CLAUDE.md (UI Deutsch, Code und Commits Englisch, Plattformzugriffe über `src/platform/`).
