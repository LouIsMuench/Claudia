import type { ClaudiaDB } from '../../db/db'
import { outfitKey } from '../../db/repositories'
import { newId } from '../../lib/id'
import type { ImagePrice } from '../../services/openrouter/client'
import type { BodyProfile, Id, Item, Outfit, OutfitItems } from '../../types/domain'
import { bodyPromptLine } from '../body/body'
import type { Avatar } from './avatar'
import { tryOnNotesBlock, type Note } from '../memory/notes'
import template from './tryOnPrompt.md?raw'

/** Order and wording of the garment references; at most 4 garments + avatar = 5 images (SPEC 8). */
const GARMENT_SLOTS = [
  ['onepiece', 'dress / one-piece'],
  ['top', 'top'],
  ['bottom', 'bottom (trousers, jeans or skirt)'],
  ['shoes', 'shoes'],
  ['belt', 'belt, worn through the belt loops of the bottom'],
  ['layer', 'open cardigan / blazer / vest / zip jacket, worn open over the top'],
  ['outerwear', 'jacket / coat, worn open over the outfit'],
] as const
const MAX_GARMENTS = 4

/**
 * Pieces sent to the model: dress or top + bottom, shoes, belt, layer, the jacket only if it is part of the outfit.
 * At most 4 garments: the belt gives way first, then the layer (an open jacket covers most of it).
 */
export function tryOnPieces(o: OutfitItems, byId: ReadonlyMap<Id, Item>) {
  const pieces = GARMENT_SLOTS.flatMap(([slot, label]) => {
    if ((slot === 'top' || slot === 'bottom' || slot === 'belt') && o.onepiece) return []
    const item = o[slot] ? byId.get(o[slot]) : undefined
    return item ? [{ slot, item, label }] : []
  })
  let kept = pieces
  for (const drop of ['belt', 'layer']) if (kept.length > MAX_GARMENTS) kept = kept.filter((p) => p.slot !== drop)
  return kept
}

/** Link to the try-on of an outfit (jackets are left out; she adds one on the page if she wants). */
export function tryOnLink(items: OutfitItems, source: Outfit['source']) {
  const p = new URLSearchParams({ source })
  for (const s of ['top', 'bottom', 'onepiece', 'shoes', 'layer', 'belt'] as const) if (items[s]) p.set(s, items[s])
  return `/anprobe?${p}`
}

const PERSON = {
  photo: 'Reference image 1 shows the person. Use exactly this person.',
  placeholder:
    'There is no photo of the person. Show a neutral, faceless, light-grey fashion mannequin figure with a natural adult female body shape, standing straight, arms relaxed at the sides.',
}

/** The fixed prompt with person, measurements and garments filled in; her try-on notes come after the rules. */
export function tryOnPrompt(avatar: Avatar['kind'], garmentLabels: readonly string[], notes: Note[] = [], body?: BodyProfile) {
  const first = avatar === 'photo' ? 2 : 1
  return (
    template
      .replace('{{PERSON}}', PERSON[avatar])
      // without measurements the whole line goes, including its line break (the file may use CRLF)
      .replace(/\{\{BODY\}\}\r?\n/, body && bodyPromptLine(body) ? `${bodyPromptLine(body)}\n` : '')
      .replace('{{GARMENTS}}', garmentLabels.map((l, i) => `- Reference image ${first + i}: ${l}`).join('\n'))
      .trimEnd() + tryOnNotesBlock(notes)
  )
}

// shortcut: token-priced models (Gemini, GPT-image) do not state tokens per image in the price list; Google lists
// 1120 output tokens for a 1K image, OpenAI ~1400-1600 for a medium portrait.
// Measured live on 2026-12-24 with nano-banana-2.1: 0.0498 USD for one reference, 0.0551 USD for five at 1024 px.
// Its price list carries output_image only (checked against the raw list), so the estimate cannot follow the number
// of pieces - it is the same for one and for five. The model does charge for references, the list just does not say
// so: the bill rose by very roughly 0.0013 USD per reference (two single runs). 2000 output tokens (0.0600 USD) keep the
// flat estimate above the avatar plus five pieces, extrapolated to ~0.056 USD and not measured. The number on the
// button is a warning and may not come out under the real price. input_image only ever applies to a model whose list
// does name references; 600 is the 2026-11-24 guess and still unmeasured.
const TOKENS = { output_image: 2000, input_image: 600, input_text: 400 }

/**
 * Rough USD for one image with `inputImages` references, from the per-endpoint price lists.
 * Takes the most expensive endpoint (we do not pick the provider). undefined if nothing is priced.
 */
export function estimateUsd(endpoints: readonly (readonly ImagePrice[])[], inputImages: number): number | undefined {
  const perEndpoint = endpoints.map((prices) => {
    let sum = 0
    for (const billable of new Set(prices.map((p) => p.billable))) {
      const options = prices.filter((p) => p.billable === billable)
      // the base price has no variant; with variants only (1k, 2k …) take the cheapest, i.e. the smallest size
      const p = options.find((o) => !o.variant) ?? options.toSorted((a, b) => a.usd - b.usd)[0]!
      // input_image / input_reference are billed per reference; output and prompt text once
      const count = billable.startsWith('input') && billable !== 'input_text' ? inputImages : 1
      const units = p.unit === 'token' ? (TOKENS[billable as keyof typeof TOKENS] ?? 0) : 1 // megapixel: ~1 MP each
      sum += p.usd * units * count
    }
    return sum
  })
  const max = Math.max(0, ...perEndpoint)
  return max > 0 ? max : undefined
}

/** Cache: an outfit row with the same pieces and a try-on made with this avatar. Occasion does not matter. */
export async function findTryOn(db: ClaudiaDB, items: OutfitItems, avatarId: Id): Promise<Outfit | undefined> {
  const key = outfitKey(items)
  return (await db.outfits.toArray()).find((o) => o.tryOnImageId && o.tryOnMeta?.avatarId === avatarId && outfitKey(o.items) === key)
}

/**
 * Stores a new try-on image on an outfit row with these pieces (the one that already has a try-on, else any,
 * else a new unsaved row so it stays out of the lookbook) and deletes the image it replaces.
 */
export async function attachTryOn(
  db: ClaudiaDB,
  items: OutfitItems,
  source: Outfit['source'],
  image: Blob,
  meta: NonNullable<Outfit['tryOnMeta']>,
): Promise<Id> {
  const key = outfitKey(items)
  return db.transaction('rw', db.outfits, db.images, async () => {
    const same = (await db.outfits.toArray()).filter((o) => outfitKey(o.items) === key)
    const row = same.find((o) => o.tryOnImageId) ?? same[0]
    const imageId = await db.images.add({ id: newId(), blob: image })
    if (row) {
      if (row.tryOnImageId) await db.images.delete(row.tryOnImageId)
      await db.outfits.update(row.id, { tryOnImageId: imageId, tryOnMeta: meta })
      return row.id
    }
    return db.outfits.add({ id: newId(), createdAt: meta.createdAt, items, source, saved: false, tryOnImageId: imageId, tryOnMeta: meta })
  })
}
