<div align="center">

<img src="docs/screenshots/hero.png" alt="Claudia – your AI stylist for the clothes you already own" width="100%">

# Claudia

**An AI stylist for the clothes you already own. Claudia knows your wardrobe, today's weather and your taste, and she gets better with every swipe.**

PWA and Android app · React 19 · TypeScript · vision, chat and image models of your choice · on-device ML

![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_7_strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_v4-0f172a?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Capacitor](https://img.shields.io/badge/Capacitor_Android-119eff?style=flat-square&logo=capacitor&logoColor=white)
![Tests](https://img.shields.io/badge/tests-255_passing-e88caa?style=flat-square)

</div>

---

## The idea

You open the app in the morning. It's 4 °C and cloudy, you have a lecture, and Claudia has already picked an outfit from your own closet: the black zip hoodie with the high-waisted jeans and boots, *"cosy hoodie day, casual all the way, take your jacket"*. You swipe right because you like it, left if you don't, or up to wear it. Each swipe teaches her what you like.

Claudia brings AI into one everyday decision and keeps the user in control:

- **AI where it adds value:** recognising clothes from photos, talking about style, virtual try-on.
- **Deterministic code where it must be reliable:** the outfit engine, the weather logic and validating every answer the model gives.
- **Your choice of model:** you pick the model for each AI task and only send what that task needs.

## What Claudia can do

<table>
<tr>
<td width="25%"><img src="docs/screenshots/today.png" alt="Today"></td>
<td width="25%"><img src="docs/screenshots/schrank.png" alt="Wardrobe"></td>
<td width="25%"><img src="docs/screenshots/kombinieren.png" alt="Combine"></td>
<td width="25%"><img src="docs/screenshots/claudia.png" alt="Chat"></td>
</tr>
<tr>
<td align="center"><sub><b>Today</b>: outfit for the weather, swipe to teach</sub></td>
<td align="center"><sub><b>Wardrobe</b>: catalogued from photos</sub></td>
<td align="center"><sub><b>Combine</b>: lock rows, shuffle the rest</sub></td>
<td align="center"><sub><b>Ask Claudia</b>: chat about your closet</sub></td>
</tr>
</table>

### 🤖 AI features

**📸 From photo to catalogue in seconds**
Snap one piece or a whole stack of clothes from the camera or gallery. A background queue handles everything while you keep using the app:
1. **Background removal on the device**: `ormbg` (ONNX) runs in a Web Worker on WebGPU, with a WASM fallback. I picked it after benchmarking five models on real photos. No image leaves the phone for this step.
2. **Vision-model tagging** with a strict JSON schema (structured output): category, colours as hex, pattern, styles, occasions, seasons, warmth and formality.
3. **You review** the tags as tap-to-edit chips before anything is saved.

**💬 A stylist who knows your closet**
- Ask *"What should I wear tonight for a date?"* or *"What goes with my favourite trousers?"*. Claudia answers in 2–4 sentences with **real outfit cards** built from your own clothes.
- With each question she gets a compact context: your wardrobe as tags (no photos), the current weather, the chosen occasion, the last 14 days of wear history and the preferences she has learned.
- **Guardrails:** answers are structured JSON. Every item ID is **validated against your catalogue**, so the model can't invent a sweater you don't own.
- **Memory you control:** Claudia keeps a notebook of your wishes ("no skinny jeans") and may adjust a few engine settings. She always asks first, and you can review or reset everything.

**🧥 Virtual try-on**
- See yourself in the outfit: your avatar photo and the cut-out clothes go to an image model, which keeps face, body and pose and swaps only the clothes.
- Results are cached per outfit and avatar. **The price is shown before every request.**

**🛍️ Shop-Check**
- Take a photo of a piece in the store. Claudia shows how many new outfits it would create with your wardrobe, which similar pieces you already own and her verdict.

**🎨 Colour type & fit**
- Your colour type is read from a photo, and it shapes both the chat and the outfit engine. Each of these can be switched off on its own. Body shape and measurements help her suggest cuts that suit you.

### 🌦️ Outfit engine: deterministic, tested, explainable
The daily suggestions don't call an LLM at all. A local, rule-based engine (pure TypeScript functions, unit-tested) does it:
- **Weather-aware:** forecast from Open-Meteo, filters by *feels-like* temperature and rain ("4 °C, take your jacket"), layering rules (cardigan over a T-shirt, never over a hoodie).
- **Learns from you:** swipes feed preference weights, and "not worn in a while" gets a bonus.
- **Style sense:** colour harmony in HSL space, formality spread, shoe fit, belts for trousers with belt loops, variety across the stack.
- **Explains itself:** every outfit comes with a reason, e.g. *"Based on your taste, cosy hoodie day, casual all the way"*.

### 🗓️ Planning
Wear history and a calendar of planned outfits. Trips get outfits for the forecast at the destination, a packing list and a laundry reminder before you leave. There is also a lookbook, disliked looks and a backup to a ZIP.

<table>
<tr>
<td width="25%"><img src="docs/screenshots/onboarding.png" alt="Onboarding"></td>
<td width="25%"><img src="docs/screenshots/mehr.png" alt="More"></td>
<td width="25%"><img src="docs/screenshots/kalender.png" alt="Calendar"></td>
<td width="25%"><img src="docs/screenshots/stil.png" alt="Style"></td>
</tr>
</table>

<sub>The UI is in German. Apart from the first screenshot, these use the built-in demo wardrobe (drawn silhouettes).</sub>

## Your model, your choice

| AI task | What is sent | Model |
|---|---|---|
| Background removal | **nothing**, it runs on the device | `ormbg` via WebGPU/WASM |
| Clothing recognition | one cut-out image on white | any vision model, your choice |
| Chat with Claudia | wardrobe as text tags, weather, recent wears | any chat model, your choice |
| Virtual try-on | avatar plus the outfit's cut-outs, only on request | any image model, your choice |

- **Bring your own key and models.** In the settings you search the [OpenRouter](https://openrouter.ai) catalogue and assign a model per task. That can be a frontier model or an open-weight one, and you can switch any time. Costs are shown per request.
- **Data stays with you:** everything else (closet, photos, outfits, history) lives only on the device. There is no backend, no account and no tracking.

## Security

| | |
|---|---|
| **API key** | Encrypted at rest (Android Keystore in the app, a non-extractable AES-GCM key in the PWA) and kept out of every backup. |
| **Network** | A strict Content Security Policy allows only the AI provider, Open-Meteo and the model download. It is defined in one place and covered by a test. |
| **Model output** | JSON schemas, validation against the catalogue and plausibility checks. The app never trusts free text. |
| **Platform layer** | Camera, secure storage and persistence go through one switch with PWA and Capacitor implementations. |

## Tech stack

`Vite 8` · `React 19` · `TypeScript 7 (strict)` · `oxlint` · `Tailwind CSS v4` · `react-router 8` · `vite-plugin-pwa` · `Dexie 4` (IndexedDB) · `motion` (swipe gestures) · `transformers.js` + `onnxruntime-web` (WebGPU/WASM) · `Capacitor` · `Vitest` · OpenRouter (vision, chat, image generation) · Open-Meteo

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # typecheck + lint + tests (required before every commit)
npm run build        # production build
npm run apk          # signed Android APK via Docker, no Android Studio needed (see docs/apk-bauen.md)
```

In dev mode, **More → Settings → "Beispielschrank laden"** loads a demo wardrobe. For the AI features, add your API key in the settings and give it a spending limit at the provider.

## How it was built

I built Claudia **spec-first with AI coding agents**. I write the product decisions, a phased plan and acceptance checklists, and the agent implements one phase at a time against them. Every phase ends with a review and a green `npm run check`.

- [`SPEC.md`](SPEC.md): specification and the log of every product and technical decision (including the model benchmark)
- [`PLAN.md`](PLAN.md): phase plan (0 scaffold → 8 fit & style)
- [`docs/`](docs): architecture, checklists per phase and the Android build guide
- [`prompts/`](prompts): the phase prompts used to steer the agent
- [`CLAUDE.md`](CLAUDE.md): project conventions for the agent

---

<sub>Built by Louis Münch · [MIT License](LICENSE)</sub>
