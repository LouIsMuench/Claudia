<div align="center">

<img src="docs/screenshots/hero.png" alt="Claudia – your wardrobe, styled by AI" width="100%">

# Claudia

**A personal wardrobe & outfit assistant: photograph your clothes, and Claudia cuts them out, tags them, and puts together outfits for today's weather.**

Local-first PWA and Android app · React 19 · TypeScript · on-device ML · LLM via OpenRouter

![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_7_strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_v4-0f172a?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Capacitor](https://img.shields.io/badge/Capacitor_Android-119eff?style=flat-square&logo=capacitor&logoColor=white)
![Tests](https://img.shields.io/badge/tests-255_passing-e88caa?style=flat-square)

</div>

---

## Why

Most outfit apps want an account, upload your whole wardrobe to their cloud and then sell you clothes. Claudia keeps the closet on the phone. Background removal runs locally in the browser, and the AI only gets what it needs: a cut-out image for tagging, or a compact text list of your clothes for chat. Everything else, including the outfit engine, runs on the device and works offline.

## Features

<table>
<tr>
<td width="25%"><img src="docs/screenshots/today.png" alt="Today"></td>
<td width="25%"><img src="docs/screenshots/schrank.png" alt="Wardrobe"></td>
<td width="25%"><img src="docs/screenshots/kombinieren.png" alt="Combine"></td>
<td width="25%"><img src="docs/screenshots/claudia.png" alt="Chat"></td>
</tr>
<tr>
<td align="center"><sub><b>Today</b>: swipe through suggestions</sub></td>
<td align="center"><sub><b>Wardrobe</b>: cut-out catalogue</sub></td>
<td align="center"><sub><b>Combine</b>: lock rows, shuffle the rest</sub></td>
<td align="center"><sub><b>Ask Claudia</b>: chat about your closet</sub></td>
</tr>
</table>

**📸 Catalogue from photos**
- Add one or many photos from the camera or the gallery. A persistent queue processes them in the background (*waiting → cutting out → analysing → review*), so you can keep using the app.
- **On-device background removal** with `ormbg` (ONNX, Apache-2.0) via transformers.js in a Web Worker. It uses WebGPU (fp16 where supported) and falls back to WASM (q8). I chose the model after benchmarking five candidates on real photos.
- **Vision-LLM tagging** with strict JSON-schema structured output: category, colours (hex), pattern, styles, occasions, seasons, warmth and formality. You confirm or fix the tags on a review screen.

**👗 Outfit engine (local, rule-based, unit-tested)**
- Hard filters for occasion, season and *feels-like* temperature (no shorts at 5 °C, no rain-sensitive shoes when it pours).
- Weighted scoring: colour harmony in HSL space (neutrals, analogous and complementary colours), formality spread, shoe fit, warmth sum vs. weather, style overlap, a "not worn in a while" bonus, a penalty for recent wears and variety across the stack.
- **Learns from your swipes** (right = like, left = no, up = "wearing it today").
- Layering rules (a cardigan over a thin top but never over a hoodie), belts for trousers with belt loops, and weather hints ("8 °C and rain, take the rain jacket").
- Every suggestion comes with a short reason, e.g. *"Neutral + accent colour, fits 14 °C, trousers not worn in a while"*.

**💬 Ask Claudia & Shop-Check**
- Chat with a stylist that knows your wardrobe, the weather and what you wore recently. Answers come back as structured outfit cards, and **item IDs are validated against the catalogue** so the model cannot invent clothes.
- **Shop-Check:** take a photo of a piece in the store and see how many new outfits it would create and which similar items you already own.

**🪞 Virtual try-on**
- Generates an image of you wearing the outfit from your own avatar photo, using an image model of your choice. Results are cached per outfit and avatar, and the cost is shown before every request.

**🗓️ Calendar, trips & more**
- Wear history, a calendar with planned outfits and trips with forecast weather (falling back to last year's weather for later dates). It also builds packing lists and reminds you to do laundry before you leave.
- Colour type analysis, fit preferences, a lookbook, disliked looks and an editable memory of what Claudia has learned about you.

<table>
<tr>
<td width="25%"><img src="docs/screenshots/onboarding.png" alt="Onboarding"></td>
<td width="25%"><img src="docs/screenshots/mehr.png" alt="More"></td>
<td width="25%"><img src="docs/screenshots/kalender.png" alt="Calendar"></td>
<td width="25%"><img src="docs/screenshots/stil.png" alt="Style"></td>
</tr>
</table>

<sub>Screenshots use the built-in demo wardrobe (drawn silhouettes). The UI is in German.</sub>

## Privacy & security by design

| | |
|---|---|
| **Storage** | All data (items, images, outfits, history) is stored only in IndexedDB on the device. There is no backend, no account and no sync. Backups are exported as a ZIP. |
| **Network** | A strict Content Security Policy allows only OpenRouter, Open-Meteo (weather) and Hugging Face (model download). It is defined in one place and covered by a test. |
| **API key** | You bring your own OpenRouter key. It is encrypted at rest on the device (Android Keystore in the app, a non-extractable AES-GCM key in the PWA), kept out of every backup and only sent to OpenRouter. |
| **Platform layer** | Camera, secure storage and persistence go through a single `src/platform/` switch with PWA and Capacitor implementations. |
| **Release signing** | The keystore and its passwords live outside the repo. |

## Tech stack

`Vite 8` · `React 19` · `TypeScript 7 (strict)` · `oxlint` · `Tailwind CSS v4` · `react-router 8` · `vite-plugin-pwa` (Workbox) · `Dexie 4` · `motion` (swipe gestures) · `transformers.js` + `onnxruntime-web` (WebGPU/WASM) · `Capacitor` (Android) · `Vitest` + `fake-indexeddb` · OpenRouter (vision, chat, image generation) · Open-Meteo

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # typecheck + lint + tests (required before every commit)
npm run build        # production build
npm run apk          # signed Android APK via Docker, no Android Studio needed (see docs/apk-bauen.md)
```

In dev mode, **More → Settings → "Beispielschrank laden"** loads a demo wardrobe. For AI features, add an OpenRouter API key in the settings (set a spending limit on it).

## How it was built

I built Claudia **spec-first with AI coding agents**. I write the product decisions, a phased plan and acceptance checklists, and the agent implements one phase at a time against them. Every phase ends with a review and a green `npm run check`.

- [`SPEC.md`](SPEC.md): specification and the log of every product and technical decision
- [`PLAN.md`](PLAN.md): phase plan (0 scaffold → 8 fit & style)
- [`docs/`](docs): architecture, checklists per phase and the Android build guide
- [`prompts/`](prompts): the phase prompts used to steer the agent
- [`CLAUDE.md`](CLAUDE.md): project conventions for the agent

---

<sub>Built by Louis Münch · Personal project</sub>
