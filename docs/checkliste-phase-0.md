# Handy-Checkliste Phase 0 (Android, Chrome)

## Vorbereitung (am PC)

```
npm run build
npm run preview
adb reverse tcp:4173 tcp:4173
```

Am Handy in Chrome `http://localhost:4173` öffnen.

## Durchklicken

- [ ] Die App lädt und zeigt „Heute“ mit dem Claudia-Symbol (Bügel mit Funkeln) und dem Knopf „Zum Schrank“.
- [ ] Die Leiste unten hat 5 Tabs: Heute · Schrank · Kombinieren · Claudia · Mehr. Jeder Tab lässt sich gut mit dem Daumen treffen, und der aktive Tab ist farbig markiert.
- [ ] Jeder Tab zeigt einen freundlichen Leer-Zustand. Bei Heute, Kombinieren und Claudia führt der Knopf zum Schrank.
- [ ] „Mehr“ zeigt Lookbook, Shop-Check, Einstellungen und Sichern. Jeder Eintrag öffnet sich, der Pfeil oben links führt zurück zu „Mehr“.
- [ ] Die Leiste unten überdeckt nichts und sitzt nicht unter der Gestensteuerung des Handys.
- [ ] **Dunkel:** Handy auf dunkles Design stellen, die App wird dunkel. Zurück auf hell, die App wird hell.

## Installieren

- [ ] Chrome-Menü ⋮ → „App installieren“ (bzw. „Zum Startbildschirm hinzufügen“). Das Symbol auf dem Startbildschirm ist der weiße Bügel auf Beere-Rosa.
- [ ] Die App startet vom Startbildschirm ohne Adressleiste.
- [ ] Mehr → Einstellungen → „Speicher“: Nach der Installation steht dort meist „Dauerhaft gespeichert“ (eventuell erst nach einem Neustart der App). Wenn nicht: „Erneut versuchen“ tippen und notieren, was passiert.

## Offline

- [ ] Die App einmal öffnen, dann am PC `npm run preview` beenden (Strg + C) **oder** am Handy den Flugmodus einschalten.
- [ ] Die App schließen und vom Startbildschirm neu öffnen: Sie lädt trotzdem, alle Tabs funktionieren.

## Schnell im WLAN (optional, ohne Installation/Offline)

```
npm run dev -- --host
```

Am Handy `http://<IP des PCs>:5173` öffnen. Hier gibt es bewusst keinen Service Worker, also keine Installation und keinen Offline-Modus.
