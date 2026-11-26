# Cladwell – Feature Inventory (state: Nov 2026)

Context: Cladwell Inc., Cincinnati, Ohio, "since 2016". Founder Blake Smith, with capsule-styling input from Chris Merchich; $2.8M seed from Midwest angels + 500 Startups (2017) — [TechCrunch 2017](https://techcrunch.com/?p=1549689); [cladwell.com/home-with-chat](https://cladwell.com/home-with-chat). Big relaunch "6.0" in Oct 2026 (AI stylist, try-on, capsule with outfit formulas, shopping list, credit-based AI allowance). The 6.x changelog lines show no year. Placing them in Oct–Nov 2026 is an inference: they come after 5.12.4 (Mar 6), which comes after 5.12.3 (Feb 10, 2026 per AppGoblin) — [App Store](https://apps.apple.com/us/app/id1140550878).

## 1. Adding items & item metadata

### Takeaway
Cladwell has always offered a generic image catalog, so you don't have to photograph your clothes. As of 2026 the catalog has about 15,000 items. You can also paste a product link, search the catalog, or snap a photo that AI cleans up and auto-describes. In April 2025 it added bulk adding from photos. I found no confirmation that the catalog images are "illustrations" rather than stock photos. The site does show "illustrated Home outfits", and the app shows flat-lay and cutout outfit images.

### Cited Findings
- Four ways to add: choose from about 15,000 cataloged items, paste a product link, search the catalog, or snap a photo ("Cladwell cleans up the image and fills in details", white-background result) — [cladwell.com](https://cladwell.com); [home-with-chat](https://cladwell.com/home-with-chat)
- Capsule program: "You don't need to buy anything or photograph your clothes". You pick from about 15k cataloged items or paste a link — [Capsule program](https://cladwell.com/capsule-wardrobe-program)
- Items are "recognized and described automatically" with editable details. "Improve photo" cleans up pictures and shows a before/after slider. You can search, filter and tag items and see what you do and don't wear — [App Store](https://apps.apple.com/us/app/id1140550878)
- Changelog: 5.11.0 (Apr 15, 2025) added AI-assisted bulk adding from photos. 5.12.1 (May 2025) let you edit an item's category and type. 5.10.1 (Mar 2025) added pinch-to-zoom and auto-save for item edits. 6.6 added quick photo-improvement swipes, new fabrics, and cost-per-wear per item. 5.14.0 added wardrobe preference settings. 6.11 added closet-empty guidance — [App Store](https://apps.apple.com/us/app/id1140550878)
- Older review: a picture database of "thousands of types of clothing". Per-item metadata is color, pattern and style. You can upload your own image (retailer or Google Images photos on white are recommended). A common workflow is to add a similar database item first and swap in an exact photo later. Cons: "less data on brands and sizes" than competitors — [Laurie Loo review](https://thelaurieloo.squarespace.com/blog/cladwell-review)
- Onboarding (older): you select items you own. They "don't need to be exact matches, only similar enough". Recommendations start at 10 or more items. Location is requested for weather — [DesignRush](https://www.designrush.com/best-designs/apps/cladwell)
- A 2022 blogger added items by photographing them or finding them online, and called setup slow ("did take me quite a while") — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)
- Supports menswear, womenswear, or both (chosen at setup) — [home-with-chat](https://cladwell.com/home-with-chat)

### Inferences
- The "pick something similar from the catalog" approach is Cladwell's main onboarding shortcut. Accuracy only needs to be "close enough" for the engine.
- Metadata appears to be category/type, color, pattern, fabric, tags and cost (cost is implied by cost-per-wear). Brand and size have historically been weak.

### Gaps
- Whether catalog images are drawn illustrations or stock photos is not verified (no screenshots inspected).
- No full list of item fields (season, formality, warmth?) found.

## 2. Daily outfit recommendations & feedback loop

### Takeaway
Each day Cladwell suggests outfits from your own closet. They account for weather, your style profile and your wear history, and as of 6.3 they lead with "Stylist recommended" picks plus a short "why it works" note. You can swap pieces, restyle, refresh, rate, log what you wore, plan ahead, and save outfits to lists. Streaks and wear counts give a light habit loop.

### Cited Findings
- Today's outfits: stylist-recommended looks appear first, each with a note on why it works. You can view more, swap pieces, request a restyle, or add looks from a photo. Optional "morning outfits" are available. Plan up to a year ahead or log past outfits. Outfits can have up to 12 pieces. Save to Lists. Track wear counts and streaks — [App Store](https://apps.apple.com/us/app/id1140550878)
- Changelog: 6.3 put stylist picks first each day and added rating from Home and morning outfit settings. 6.9 added "four illustrated outfit-finding methods", an adjustable morning outfit goal, and "more forgiving streaks". 6.8 extended planning to a year ahead with more accurate wear stats. 6.11 improved "Dress Like This" and added past-outfit totals. 6.10 added saving outfits from Home — [App Store](https://apps.apple.com/us/app/id1140550878)
- The Home UI shows "Today", "Stylist recommended", "Wear today", "Daily mix" and "Create your own look" — [home-with-chat](https://cladwell.com/home-with-chat)
- Older behaviour: 3 outfits a day based on weather. You can tweak, refresh or log your own outfit. Suggestions always included a layer, which could not be turned off. A calendar let you back-log worn outfits — [Laurie Loo](https://thelaurieloo.squarespace.com/blog/cladwell-review); [Cladwell via search snippet](https://cladwell.com/capsule-wardrobe-program/the-outfits-app)
- Outfits can be built around a chosen piece. Outfits can be planned two weeks ahead (2022) — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)
- Older outfit-validation UX: one user said the app showed "Are you sure this is a good match?" when they paired jean shorts — [App Store review, 2021](https://apps.apple.com/us/app/id1140550878)
- 2017 engine concept: first tells you what to buy, then suggests combinations for situations considering weather, season and trends, and recommends replacements as pieces age — [TechCrunch](https://techcrunch.com/?p=1549689)
- The app learns from likes and dislikes (user review) — [App Store via search](https://apps.apple.com/app/id1140550878)

### Inferences
- The feedback signals are rate, swap/restyle, wear-log and save-to-list. A "Dress Like This" feature seems to recreate inspiration looks from your closet.

### Gaps
- The algorithm is not documented publicly. No explicit like/dislike UI spec was found beyond "rating from Home".

## 3. Capsule, style quiz/Style Map, color palette, gaps/shopping

### Takeaway
All of these are paid in 6.x, except the Style Quiz and the web color quiz. The Style Quiz produces a Style Map. Color analysis works from a photo in the app (12 seasonal palettes) or a free 3-question web quiz. The season capsule has about 33 pieces, mostly from your closet, with outfit formulas and color roles (neutral, main, accent). Missing capsule pieces become a shopping list with 3–5 products each, matched to your chosen brands and budget.

### Cited Findings
- Season capsule: about 33 pieces, mostly from your closet, with outfit formulas and color roles. Shopping list: missing capsule pieces become items with 3–5 product suggestions from your chosen brands and budget. Style Map: a free Style Quiz describes your current style "and where you could take it". Color analysis: one photo gives your color season and palette, and the photo is used only for coloring analysis — [App Store](https://apps.apple.com/us/app/id1140550878)
- 6.7 redesigned the Style tab and Style Map and added style inspiration boards and sharing. 6.1 added "product shopping". 5.13.0 added Style Map, the color quiz, the Ask Cladwell tab and menswear content — [App Store](https://apps.apple.com/us/app/id1140550878)
- Web color quiz: free, 3 questions (tan vs. burn, hair lighter or darker, eye color), no photo, no account. 12 palettes (Light Spring … Deep Autumn). Roles: neutral, main color, accent. The palette is "a palette you can explore, not a set of rules" — [Discover your best colors](https://cladwell.com/discover-your-best-colors)
- A capsule roadmap separates pieces already in your closet from suggested additions (search snippet) — [Cladwell](https://cladwell.com/style-tips/the-capsule-for-your-lifestyle)
- Free 6-step capsule program: prep, closet cleanout by category, capsule freedom, identifying gaps "by the outfits each addition would unlock", a one-season test drive, and finalizing with the next seasonal swap — [Capsule program](https://cladwell.com/capsule-wardrobe-program)
- Older version (2022): a paid $99 course with 8 video and workbook sessions plus 3 months of app access. It included a style quiz with style direction, colors and silhouettes, plus gaps and a shopping list — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)
- Critique: the capsule tool indicates color only, not whether a piece should be solid or patterned (third-party, via search snippet) — [Inside Out Style](https://insideoutstyleblog.com/?p=29423)
- Business stance in 2017: no ads, affiliate links or drop-shipping, subscription only — [TechCrunch](https://techcrunch.com/?p=1549689). (Whether 2026 product shopping is affiliate-based is unknown.)

### Gaps
- What exactly the "outfit formulas" are (templates like top + bottom + layer?) is not documented publicly.

## 4. Packing, calendar, wear tracking, stats, declutter

### Takeaway
There is no dedicated packing-list module in 2026. Packing is handled by the AI stylist chat ("What should I pack?"). A 2021 review praised the older travel packing feature. There is calendar-style planning (up to a year ahead) and back-logging, plus wear counts, streaks, cost-per-wear, percent worn, and most- and least-worn items. Decluttering comes through the cleanout course and "least worn" insights, not an explicit donate feature.

### Cited Findings
- "What should I pack?" is a sample stylist prompt. No packing module is described — [home-with-chat](https://cladwell.com/home-with-chat)
- A 2021 App Store review said "the capsule and travel packing features work well" — [App Store](https://apps.apple.com/us/app/id1140550878)
- A 2025 review complained there is "no calendar view" (contradicted by the older calendar back-logging and the 6.8 year-ahead planning) — [App Store](https://apps.apple.com/us/app/id1140550878); [Laurie Loo](https://thelaurieloo.squarespace.com/blog/cladwell-review)
- Older Style Profile (unlocks after about 10 logged outfits): the number of possible outfits from your closet, consecutive days logged, item count, Percent Worn (about 20% on average), owned vs. worn color palette, go-to items, and least-worn items — [Laurie Loo](https://thelaurieloo.squarespace.com/blog/cladwell-review)
- 2022 analytics: average cost per wear, % of closet worn, and colors and types you tend to wear — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)
- 2026: cost-per-wear per item (6.6), past-outfit totals (6.11), "closet care" (6.0), and "what you wear and don't wear" — [App Store](https://apps.apple.com/us/app/id1140550878)
- A 2025 complaint said the app doesn't show most-worn pieces (search summary of reviews) — [App Store](https://apps.apple.com/us/app/id1140550878)

### Gaps
- Whether a dedicated trip or packing feature still exists in 6.x is not confirmed (probably chat-only).
- What "closet care" contains is unknown.

## 5. AI stylist, try-on, notifications, habits, coaching

### Takeaway
The 2025–2026 core is an LLM stylist chat ("Ask Cladwell"). It remembers your preferences, knows which screen you're on, can save looks and add items to lists, and can connect to ChatGPT. "See it on me" previews an outfit on a photo of you. Habit features are morning outfits, streaks and a morning outfit goal. Coaching comes from the capsule course and blog content.

### Cited Findings
- The stylist chat remembers preferences, knows the current screen, can save looks or add to lists, and connects to ChatGPT from Settings. "See it on me" previews a closet outfit on your photo — [App Store](https://apps.apple.com/us/app/id1140550878)
- 6.1 added stylist memory, photo context, one-tap actions and product shopping. 5.14.0 added See it on me while editing outfits and saved previews — [App Store](https://apps.apple.com/us/app/id1140550878)
- There is a "Cladwell in ChatGPT" link, and outfits are shown as flat-lay, cutout and try-on images — [home-with-chat](https://cladwell.com/home-with-chat)
- Older: an optional 30-minute call with a human stylist, which the 2022 author found offered little — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/). A 2025 reviewer felt the app "shifted toward professional stylists" — [App Store](https://apps.apple.com/us/app/id1140550878)

### Gaps
- Notification types (a daily outfit push?) are not documented. "Morning outfits" suggests a morning routine or reminder.

## 6. Pricing, model, platforms

### Takeaway
Freemium. Building, organizing and wear-tracking your closet is free. "Your Stylist" costs $9.99/month or $79.99/year and covers outfits, try-on, capsule, shopping list, color analysis and chat. There is a monthly AI credit allowance, and image features cost more. Cladwell runs on iOS (iPhone, iPad, Mac M1+, Vision) and Android. Sign-up happens in the app only, and the web is for legacy subscribers.

### Cited Findings
- Free: $0, no card required. Stylist: $9.99/month or $79.99/year ($6.67/month). The web subscription has no trial, and in-app trials vary. The AI allowance resets monthly, and image features use more. Data stays with your account if you unsubscribe — [Pricing](https://cladwell.com/pricing)
- In-app purchases: Legacy Monthly $9.99, Quarterly $21.99, Annual $79.99, Plus Monthly $19.99, Plus Annual $199.99. 5.13.0 introduced an annual plan with a 7-day trial. 6.6 made AI usage credit-based. Requires iOS 15+, 112 MB — [App Store](https://apps.apple.com/us/app/id1140550878)
- Price history: about $4/month, then a "Free for Life" move for existing subscribers — [Laurie Loo](https://thelaurieloo.squarespace.com/blog/cladwell-review). $4.99/month or $50/year plus a $99 course (2022) — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/). A few dollars a month (2017) — [TechCrunch](https://techcrunch.com/?p=1549689)
- Android: package com.cladwell, released Feb 2021, about 106K+ installs, 4.12 stars from 508 ratings, in-app purchases, no ads (aggregator) — [AppGoblin](https://appgoblin.info/apps/com.cladwell). iOS: 4.2 stars from about 1K ratings — [App Store](https://apps.apple.com/us/app/id1140550878). The site claims 1M+ downloads — [cladwell.com](https://cladwell.com)

## 7. Praise, complaints, feature requests

### Takeaway
Users praise the capsule concept, spending less, and the weather-aware daily picks. They complain about repetitive or illogical outfits (always a layer, a cardigan in heat), weather being ignored, slow setup, price versus value, and missing calendar or most-worn views.

### Cited Findings
- Praise: "life changing", spends less, "no comparison on the market", capsule and packing are good — [App Store](https://apps.apple.com/us/app/id1140550878). The style quiz and analytics are accurate, and dressing is faster — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)
- Complaints: the algorithm is "atrocious" and repetitive, and there is a match warning for jean shorts (2021, the user switched to Stylebook). AI ignores the weather, there is "no calendar view", and it is "not $60 a year good" (Jul 2025). A cardigan was suggested in near-100°F heat — [App Store](https://apps.apple.com/us/app/id1140550878)
- Request: be able to turn off the mandatory layer and customize suggestions — [Laurie Loo](https://thelaurieloo.squarespace.com/blog/cladwell-review)
- Setup takes a long time, and outfits are not useful until enough items are entered — [Champagne & Coffee Stains](https://www.champagneandcoffeestains.com/how-i-built-my-capsule-wardrobe-with-cladwell/)

### Gaps
- No Reddit threads were surfaced by search (two attempts). Google Play reviews could not be fetched (listing 404). Review sentiment about the 6.x relaunch from Oct 2026 is not yet available.
