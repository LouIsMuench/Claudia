# Nouva – Personal AI Stylist (wardrobe / outfit app): feature inventory as of Nov 2026

## Which app is "Nouva"? (identification and confidence)

### Takeaway
"Nouva" is **Nouva – Personal AI Stylist** (Google Play name: "Nouva: AI Stylist & Closet"), published by **Unique President Ltd.** (uniquepresident.com), at nouva.app, on iOS and Android. Confidence that this is the app the user means is **high**, because no other wardrobe app with that name or a close spelling variant ("Nuova", "Novua") turned up. The app is **very young and small**: version 1.7.9 came out on 24 Aug 2026, the App Store shows 2 ratings, and it is available in English and Turkish only.

### Cited Findings
- Official site tagline: "The stylist that starts with your own closet". Free AI stylist and wardrobe app for iOS and Android, © 2026, links to Uniquepresident.com — [nouva.app](https://nouva.app/)
- App Store: "Nouva - Personal AI Stylist", ID 6752895402, developer Unique President Ltd., Lifestyle category, 106 MB, English and Turkish, age rating 16+ ("contests and advertising"), iOS 16+ / macOS M1 / visionOS — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Google Play package `com.uniquepresident.nouvalive`, title "Nouva: AI Stylist & Closet". The page content could not be read (truncated) — [Google Play](https://play.google.com/store/apps/details?id=com.uniquepresident.nouvalive)
- Oldest visible version is 1.7.9 (24 Aug), then nearly daily bugfix releases from Aug to Nov. 1.8.3 (1 Sep) added Facebook login. 1.8.12 (12 Sep) carried a "price change". 1.8.20 (30 Oct) added daily outfit progress, an evening reminder and an email check screen. 1.9.1 (about 24 Nov 2026, "2 days ago") was a redesign with daily outfit, Stylist, My Style and dark mode — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- An aggregator (Stork.ai) gives a launch date of 21 Aug 2026 (seen in a search snippet, not on the fetched page) — [stork.ai](https://www.stork.ai/en/nouva)
- The App Store result "id6447482321" from the search is **not** Nouva. It is "Fits: Outfit Planner & Closet" (L. & J. Henne UG) — [App Store](https://apps.apple.com/app/id6447482321)
- Nouva's own blog calls it a "newer app still growing its feature set" — [Nouva Blog](https://www.nouva.app/blog/best-ai-stylist-apps-2026-comparison)

### Inferences
- Version numbers start at 1.7.x, so there were probably earlier internal or limited releases before the public App Store release in Aug 2026. The roughly 25 bugfix releases in 3 months point to a small team shipping fast, at an early stage.
- The Turkish localisation and the Turkish-sounding reviewer name ("Emreozocal") suggest the team may have Turkish roots. This is unconfirmed.

### Gaps
- Exact first release date and the company's headquarters are unknown. There was no press coverage and no Product Hunt entry.
- The Google Play page could not be read, so download counts, rating and the Data Safety section are missing.

## Adding items and item metadata

### Takeaway
Items are added only by **taking a photo**. The AI turns each photo into a clean product image (background removal) and tags it **automatically** with category, colour, style, formality and material. There is **no** import from receipts, emails or web links, and **no** price or care fields: by its own description the item record is deliberately "thin".

### Cited Findings
- "Photograph each piece" → turned into a clean product photo and tagged by category, colour and material — [nouva.app](https://nouva.app/)
- The App Store lists auto-tags for category, colour, style and **formality** — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- The AI recognises category, colour, style and fabric. There are "no care-instruction or price fields". Per-item records are "a much thinner record of each item than Stylebook's manual fields produce", a deliberate choice for speed over manual control — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- Automatic background removal plus AI auto-tagging. Con: "Items must be uploaded manually", which takes long for large wardrobes, and results depend on photo quality — [stork.ai](https://www.stork.ai/en/nouva)
- Closet caps: Free 20 pieces. Plus 100 pieces in the first month, then 150 — [nouva.app](https://nouva.app/). The aggregator lists Free 30 / Plus 150 plus 50 uploads per month, which contradicts the official site — [stork.ai](https://www.stork.ai/en/nouva)

### Inferences
- With no price field, Nouva cannot do cost-per-wear tracking (it says so itself, see Statistics).
- The hard cap of 150 items is a structural limit: Nouva targets small to medium wardrobes.

### Gaps
- No information on bulk upload, multiple items per photo, editing the cut-out, or manually correcting tags (correction is likely but not documented).
- Brand, size and season fields are not documented. "Brand affinity" is mentioned (see AI), so a brand might be detected, but this is unconfirmed.

## AI features (stylist, outfit generation, scoring, try-on, colour and body analysis)

### Takeaway
At its core Nouva is a **scoring stylist**. It offers the Outfit Generator with a **colour harmony score**, **Style Check** (scores a mirror selfie from 0 to 100 on 4 criteria plus improvement tips from your own closet), **Complete the Look** (pick 1–3 pieces, the rest is filled in), **My Style** (a mood board of saved looks or your own photos that steers the styling), and **learning from approvals and skips**. A "Stylist" feature (probably chat or sessions) arrived in v1.9.1. There is **no** virtual try-on, and there is no documentation of a body-type analysis, seasonal colour analysis or style quiz.

### Cited Findings
- **Outfit Generator ("From my closet")**: full outfits from your own pieces, based on weather and occasion ("where you're going"). Outfits are scored for colour harmony. "You can choose the colours you want" — [nouva.app](https://nouva.app/)
- Outfit generation takes into account the style profile, **weather, recent wear** and closet contents. Outfits are scored out of 100 — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Outfit generation adjusts to your approvals and skips — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- **Style Check**: scores a mirror selfie out of 100 on colour harmony, style coherence, proportion, and occasion fit — [wardrowbe.com](https://wardrowbe.com/blog/best-wardrobe-apps-2026/); the same 4 criteria plus improvement suggestions — [stork.ai](https://www.stork.ai/en/nouva); Nouva's own blog says it suggests "the single change that would improve it most" — [Nouva Blog](https://www.nouva.app/blog/best-ai-stylist-apps-2026-comparison); the official site says it scores and suggests improvements **from your own closet** — [nouva.app](https://nouva.app/)
- **Complete the Look**: pick up to 3 pieces from your closet, Nouva completes the look, and you can ask for more options per category — [nouva.app](https://nouva.app/). The App Store calls this "**Studio**": completes a look "using your own pieces or curated brands" — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402). Pinning a piece finds matching pieces "to shop" — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- **My Style**: save looks you like or add your own photos, which Nouva uses as direction for styling — [nouva.app](https://nouva.app/); arrived with 1.9.1 alongside "Stylist" — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- **Style intelligence**: tracks style preferences, colour patterns and brand affinity over time, based on outfit ratings — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- "Stylist sessions" with a quota of 3 per week on Free and 15 on Plus — [stork.ai](https://www.stork.ai/en/nouva). The official site lists "Complete the Look" sessions in that slot instead — [nouva.app](https://nouva.app/)
- **No virtual try-on** ("no virtual try-on yet"). Stylist chat, body type, style quiz and duplicate or gap detection are not mentioned in Nouva's own comparison — [Nouva Blog](https://www.nouva.app/blog/best-ai-stylist-apps-2026-comparison)

### Inferences
- "Stylist" in 1.9.1 is probably a conversational or session-based stylist mode. Its exact form (free-text chat or guided flow) is not documented.
- The differentiator is **explainable scores** (harmony score, 4-criteria Style Check), not a chat. The "one change" tip is a cheap, concrete form of feedback.

### Gaps
- Which AI models or providers are used, and whether processing happens on the device or on a server, is unknown.
- There is no documentation of colour-type or seasonal analysis, body shape, onboarding quiz or the content of the style profile.

## Planning (calendar, weather, packing lists, occasions)

### Takeaway
**Weather and occasion** are built in (daily outfit "Today" matched to the weather, occasion when generating, plus a daily reminder in the evening). There is **no calendar, wear diary or packing list**: Nouva itself concedes these to Stylebook.

### Cited Findings
- **Today**: daily outfit from your own closet, matched to the weather — [nouva.app](https://nouva.app/)
- 1.8.20: "daily outfit progress", **evening reminder**. 1.9.1: daily outfit — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Weather-aware generation on Free. Plus adds filters for weather, mood, colour and occasion — [stork.ai](https://www.stork.ai/en/nouva)
- Stylebook advantages conceded: packing lists, a wear calendar, an "Archived" status, a hand-built outfit canvas — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- Location (precise and coarse) is collected, most likely for weather — [App Store UK privacy labels](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)

### Inferences
- "Recent wear" feeds into generation, so Nouva must record what was worn (probably through the daily outfit). A visible wear calendar is still missing.

### Gaps
- How occasions are chosen (fixed list or free text) is unknown.

## Statistics, shopping assistance, wishlist, resale

### Takeaway
There are **no statistics** (no cost per wear, no wear counts visible as a feature). Shopping is a strong focus instead: **Shop Scan** (photograph an item in the shop → outfits with your own wardrobe, a buy-or-skip verdict, a **duplicate warning** "you already own something too similar"), plus a **Discover feed with shopping suggestions and reasons**, and shop links to US and UK retailers. No wishlist, resale or declutter feature is documented.

### Cited Findings
- **Shop Scan**: scan an item in a shop → outfits with your wardrobe. Flags whether you already own something too similar. Included in Free — [nouva.app](https://nouva.app/)
- Shop Scan gives a buy-or-skip verdict based on your wardrobe. Also "duplicate and gap detection" — [wardrowbe.com](https://wardrowbe.com/blog/best-wardrobe-apps-2026/) (competitor article)
- "Purchase preview: see how a new piece would pair with your wardrobe before buying". **Discover feed**: shopping suggestions "each with a stated reason" — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Product links go to US retailers (USD) or UK retailers (GBP). In other countries (e.g. Germany) the links are not local — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- "Nouva isn't trying to build a cost-per-wear ledger" — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- Both App Store reviews praise buying help: the app helps "buy well" and choose items to buy — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)

### Inferences
- The business model probably combines a subscription with shopping or affiliate revenue (Discover feed, "curated brands" in Studio, store links). Affiliate links are not confirmed.
- Shop Scan works on a raw photo of an item in the shop (no closet entry needed), which is directly comparable to our shop check.

### Gaps
- Whether a Shop Scan item can be moved into the closet with "bought" is not documented.
- No wishlist, resale or declutter feature was found. Absence is likely but not confirmed.

## Social features and inspiration

### Takeaway
There is no real social layer. The only inspiration source is a **curated feed** (Plus only) and the Discover feed. Sharing outfits with friends or a community is not documented.

### Cited Findings
- Feed: Plus users get a feed curated to their taste — [nouva.app](https://nouva.app/)
- Con: "No social sharing or community feedback" — [stork.ai](https://www.stork.ai/en/nouva)
- The age rating 16+ cites "contests and advertising", so contests or ads exist in the app — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402); the Free tier has ads (Plus = "no ads") — [nouva.app](https://nouva.app/)

### Gaps
- What the "contests" are is unknown.

## Pricing, paywall, platforms, privacy

### Takeaway
Freemium with **weekly quotas** that reset on Monday. **Free**: 20 pieces, 3 looks, 3 Style Checks and 3 Complete the Look per week, Shop Scan, ads. **Plus**: $4.99 / £4.99 per month or $12.99 / £12.99 per 3 months, 100 → 150 pieces, 30 looks, 15 Style Checks and 15 Complete the Look per week, feed, no ads. iOS and Android, with a cloud account and sync. Privacy: the marketing claim "wardrobe data isn't sold or used for ads" **contradicts** the App Store labels (tracking with identifiers and usage data, extensive data linked to the person).

### Cited Findings
- Prices, quotas and the Monday reset; Plus renews automatically; accounts sync across devices — [nouva.app](https://nouva.app/)
- IAP: Nouva Plus Monthly £4.99, 3 Months £12.99. 1.8.12 "price change" — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Price conflicts: $4.99/mo in the App Store vs **$6.99/mo on Nouva's website** — [wardrowbe.com](https://wardrowbe.com/blog/best-wardrobe-apps-2026/); the aggregator lists **$9.99/mo** (probably outdated, before the price change) — [stork.ai](https://www.stork.ai/en/nouva)
- Sign-in includes Facebook login (1.8.3) and an email check screen (1.8.20) — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Developer claim: wardrobe data is not sold, shared or used for ads. Privacy labels: **"Used to track you": identifiers, usage data**. Linked to you: purchases, precise and coarse location, name, email, phone, photos, search and browsing history, IDs, usage, diagnostics — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- Accessibility: VoiceOver, Larger Text, Dark Interface — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- The site links a privacy policy, terms, cookie policy and EULA. The contents were not summarised. Fetching `nouva.app/privacy` returned 404 — [nouva.app](https://nouva.app/)

### Inferences
- Server- and cloud-based with an account requirement. That is the opposite of local-first: photos and location go to the provider.
- Weekly quotas plus a hard closet cap are the main paywall levers.

### Gaps
- Not checked: the privacy policy text (AI subprocessors, storage location, deletion, export). No data export feature is documented.

## User opinions (praise, complaints, feature requests)

### Takeaway
There is **almost no independent user feedback**: 2 five-star reviews on the App Store, no Reddit or TikTok coverage found, and most "reviews" on the web are Nouva's own SEO blog articles. Praise is for buying help and outfits from your own clothes. Criticism (from comparison articles) is about the hard closet cap and weekly quotas.

### Cited Findings
- Reviews: "David99g" (31 Oct) says it helps buy well and outfits use your own clothes; "Emreozocal" (31 Aug) says it improves style and helps choose items to buy. The developer replies with a request for feedback by email — [App Store UK](https://apps.apple.com/gb/app/nouva-personal-ai-stylist/id6752895402)
- "Too few ratings to show yet" (self-assessment) — [Nouva vs Stylebook](https://www.nouva.app/blog/nouva-vs-stylebook-wardrobe-app)
- Criticism: closet caps are "a hard ceiling rather than a soft nudge". Weekly quotas restrict use. Recommended only for wardrobes under 150 items or as a "second opinion before buying" — [wardrowbe.com](https://wardrowbe.com/blog/best-wardrobe-apps-2026/) (written by a competitor)
- Cons: manual upload of every piece, dependence on photo quality, no community — [stork.ai](https://www.stork.ai/en/nouva)
- Nouva's blog runs many SEO comparisons (vs Stylebook, Alta, Lookastic, "best wardrobe apps 2026") — [Nouva Blog search results](https://www.nouva.app/blog/best-wardrobe-apps-2026-comparison)

### Inferences (for comparison with Claudia)
- Ideas worth considering from Nouva: (1) **Style Check**, scoring a mirror selfie on 4 criteria plus **the one most effective change from your own closet**; (2) a **visible harmony score per outfit**; (3) **"Complete the Look" with 1–3 pinned pieces** and "more options in this category"; (4) a **duplicate warning in the shop check** ("you already own something too similar"); (5) **My Style** mood board from saved looks or your own inspiration photos as a style signal; (6) an **evening reminder / daily outfit progress**; (7) "recent wear" as an input to generation.
- Claudia's possible advantages over Nouva: no item cap or quotas, local-first and no tracking, calendar or wear history possible, German UI (Nouva is English and Turkish only, with US/UK shop links only).

### Gaps
- No Reddit threads, TikTok coverage, press or Product Hunt entries were found (search done for Nov 2026). No feature requests from users are documented.
