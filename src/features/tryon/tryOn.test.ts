import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import { outfitsRepo } from '../../db/repositories'
import type { Item } from '../../types/domain'
import { attachTryOn, estimateUsd, findTryOn, tryOnPieces, tryOnPrompt } from './tryOn'

const item = (id: string, slot: Item['slot']) => ({ id, slot }) as Item
const byId = new Map(['t', 'b', 'd', 's', 'j'].map((id, i) => [id, item(id, (['top', 'bottom', 'onepiece', 'shoes', 'outerwear'] as const)[i]!)]))

test('pieces: top, bottom, shoes; a dress replaces top and bottom; jacket only when chosen; deleted items drop', () => {
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's' }, byId).map((p) => p.item.id)).toEqual(['t', 'b', 's'])
  expect(tryOnPieces({ top: 't', bottom: 'b', onepiece: 'd', shoes: 's' }, byId).map((p) => p.item.id)).toEqual(['d', 's'])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', outerwear: 'j' }, byId)).toHaveLength(4)
  expect(tryOnPieces({ top: 't', bottom: 'gone' }, byId).map((p) => p.item.id)).toEqual(['t'])
})

test('pieces: the layer goes along, but gives way to a jacket when that would make 5 garments', () => {
  const withLayer = new Map([...byId, ['l', item('l', 'layer')]])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', layer: 'l' }, withLayer).map((p) => p.item.id)).toEqual(['t', 'b', 's', 'l'])
  expect(tryOnPieces({ onepiece: 'd', shoes: 's', layer: 'l', outerwear: 'j' }, withLayer).map((p) => p.item.id)).toEqual(['d', 's', 'l', 'j'])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', layer: 'l', outerwear: 'j' }, withLayer).map((p) => p.item.id)).toEqual(['t', 'b', 's', 'j'])
})

test('pieces: the belt goes along with a bottom and gives way first, then the layer', () => {
  const more = new Map([...byId, ['l', item('l', 'layer')], ['g', item('g', 'accessory')]])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', belt: 'g' }, more).map((p) => p.item.id)).toEqual(['t', 'b', 's', 'g'])
  expect(tryOnPieces({ onepiece: 'd', shoes: 's', belt: 'g' }, more).map((p) => p.item.id)).toEqual(['d', 's'])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', belt: 'g', layer: 'l' }, more).map((p) => p.item.id)).toEqual(['t', 'b', 's', 'l'])
  expect(tryOnPieces({ top: 't', bottom: 'b', shoes: 's', belt: 'g', layer: 'l', outerwear: 'j' }, more).map((p) => p.item.id)).toEqual(['t', 'b', 's', 'j'])
})

test('prompt: try-on notes come after the rules, chat notes do not', () => {
  const notes = [
    { id: 'a', text: 'Haare offen lassen', target: 'anprobe' as const, createdAt: 1 },
    { id: 'b', text: 'Lieber schlicht, ohne große Muster', target: 'chat' as const, createdAt: 2 },
  ]
  const p = tryOnPrompt('photo', ['top'], notes)
  expect(p.indexOf('Haare offen lassen')).toBeGreaterThan(p.indexOf('Rules:'))
  expect(p).not.toContain('schlicht')
  expect(tryOnPrompt('photo', ['top'])).not.toMatch(/wishes/)
})

test('prompt numbers the references after the avatar photo, or from 1 for the placeholder', () => {
  const withPhoto = tryOnPrompt('photo', ['top', 'shoes'])
  expect(withPhoto).toContain('Reference image 1 shows the person')
  expect(withPhoto).toContain('- Reference image 2: top\n- Reference image 3: shoes')
  const placeholder = tryOnPrompt('placeholder', ['top'])
  expect(placeholder).toContain('mannequin')
  expect(placeholder).toContain('- Reference image 1: top')
  expect(placeholder).not.toMatch(/\{\{/)
})

test('estimate: per-image prices incl. input references, base variant, most expensive endpoint', () => {
  // seedream-like: 0.02 per output + 0.008 per input image
  const seed = [
    [
      { billable: 'output_image', unit: 'image', usd: 0.02 },
      { billable: 'output_image', unit: 'image', usd: 0.035, variant: 'high_resolution' },
      { billable: 'input_image', unit: 'image', usd: 0.008 },
    ],
  ]
  expect(estimateUsd(seed, 4)).toBeCloseTo(0.052)
  // variants only → smallest size
  expect(estimateUsd([[{ billable: 'output_image', unit: 'image', usd: 0.1, variant: '2k' }, { billable: 'output_image', unit: 'image', usd: 0.048, variant: '1k' }]], 3)).toBeCloseTo(0.048)
  // token-priced: rough token counts, max over endpoints. No per-reference price in the list, so the number stays
  // the same for one piece and for four - that is the real nano-banana-2.1 case, measured live on 2026-12-24.
  const gemini = [[{ billable: 'output_image', unit: 'token', usd: 0.00003 }], [{ billable: 'output_image', unit: 'token', usd: 0.000033 }]]
  expect(estimateUsd(gemini, 4)).toBeCloseTo(0.066)
  expect(estimateUsd(gemini, 1)).toBeCloseTo(estimateUsd(gemini, 4)!)
  expect(estimateUsd([], 4)).toBeUndefined()
})

let db: ClaudiaDB
beforeEach(() => void (db = openDb(`t-${crypto.randomUUID()}`)))
afterEach(() => db.delete())

const meta = (avatarId: string, createdAt = 1) => ({ model: 'm', avatarId, createdAt, cost: 0.04 })

test('cache: same pieces and avatar hit, another avatar misses; a new unsaved row stays out of the lookbook', async () => {
  const items = { top: 't', bottom: 'b', shoes: 's' }
  const id = await attachTryOn(db, items, 'claudia', new Blob(['img']), meta('a1'))
  expect((await db.outfits.get(id))?.saved).toBe(false)
  expect((await findTryOn(db, { shoes: 's', bottom: 'b', top: 't' }, 'a1'))?.id).toBe(id)
  expect(await findTryOn(db, items, 'a2')).toBeUndefined()
  expect(await findTryOn(db, { ...items, outerwear: 'j' }, 'a1')).toBeUndefined()
})

test('regenerating replaces the image on the same row; a lookbook entry gets the try-on', async () => {
  const items = { top: 't', bottom: 'b' }
  const saved = await outfitsRepo(db).save(items, 'manual', 1, 'alltag')
  const id1 = await attachTryOn(db, items, 'chat', new Blob(['one']), meta('a1'))
  expect(id1).toBe(saved)
  const first = (await db.outfits.get(saved))!.tryOnImageId!
  await attachTryOn(db, items, 'chat', new Blob(['two']), meta('a1', 2))
  const o = (await db.outfits.get(saved))!
  expect(o.tryOnImageId).not.toBe(first)
  expect(await db.images.get(first)).toBeUndefined()
  expect(await db.images.count()).toBe(1)
  expect(await db.outfits.count()).toBe(1)
  expect(o.saved).toBe(true)
})

test('her measurements go into the prompt, and without them no placeholder is left behind', () => {
  const withBody = tryOnPrompt('photo', ['top'], [], { heightCm: 168, hipCm: 100, updatedAt: 0 })
  expect(withBody).toContain('height 168 cm')
  expect(withBody).toContain('hip circumference 100 cm')
  expect(tryOnPrompt('photo', ['top'], [], { updatedAt: 0 })).not.toMatch(/\{\{|measurements/)
})
