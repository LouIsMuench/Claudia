import { describe, expect, test } from 'vitest'
import { DAY, NOW, item } from '../../engine/testItems'
import { localDay } from '../../lib/format'
import { DEFAULT_OCCASIONS, type Plan, type Trip } from '../../types/domain'
import { buildChatContext, type ChatContextInput } from './context'

const base: ChatContextInput = {
  items: [item('a', 'tshirt', { lastWornAt: NOW - 3 * DAY }), item('b', 'jeans'), item('x', 'hoodie', { status: 'archived' })],
  occasions: DEFAULT_OCCASIONS,
  wearLogs: [],
  now: NOW,
}
const ctx = (over: Partial<ChatContextInput> = {}) => JSON.parse(buildChatContext({ ...base, ...over }))

describe('buildChatContext', () => {
  test('only active items, compact, no image ids', () => {
    const c = ctx()
    expect(c.teile.map((t: { id: string }) => t.id)).toEqual(['a', 'b'])
    expect(c.teile[0]).toEqual({ id: 'a', k: 'tshirt', f: ['schwarz'], m: 'uni', st: ['casual'], a: ['alltag'], s: [], w: 3, fo: 2, zg: 3 })
    expect(c.teile[1].zg).toBeNull()
    expect(JSON.stringify(c)).not.toContain('thumbnailId')
  })

  test('the colour type goes in only when passed, in words, with the analysis', () => {
    expect(ctx().profil).toBeUndefined()
    const profile = { undertone: 'kuehl', skin: 'hell', contrast: 'hoch', hair: 'dunkelbraun', eyes: 'blau', colorType: 'winter', analysis: 'Kühl und klar.', source: 'photo', updatedAt: 1 } as const
    expect(ctx({ profile }).profil).toEqual({ farbtyp: 'Winter', unterton: 'Kühl (rosig)', haut: 'Hell', kontrast: 'Stark', haar: 'Dunkelbraun', augen: 'Blau', analyse: 'Kühl und klar.' })
  })

  test('body and style go in only when passed, in words, only the filled fields', () => {
    expect(ctx().figur).toBeUndefined()
    expect(ctx().stil).toBeUndefined()
    const born = new Date(NOW).getFullYear() - 28
    const c = ctx({ body: { heightCm: 168, birthYear: born, shape: 'birne', updatedAt: 1 }, style: { likes: ['casual'], avoid: ['rollkragen'], updatedAt: 1 } })
    expect(c.figur).toEqual({ groesseCm: 168, alter: 28, figur: 'Birne (Hüfte breiter als die Schultern)' })
    expect(c.stil).toEqual({ mag: ['Casual'], nie: ['Rollkragen'] })
    expect(ctx({ body: { bust: 'mittel', updatedAt: 1 } }).figur).toEqual({ oberweite: 'Mittel' })
  })

  test('notes and changed knobs go in, so Claudia does not propose them twice', () => {
    expect(ctx()).toMatchObject({ merkzettel: [], regler: {} })
    const c = ctx({ notes: [{ id: 'a', text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 1 }], tuning: { hoodie: 1.5, color: 0.5, junk: 9 } })
    expect(c.merkzettel).toEqual([{ z: 'chat', t: 'Lieber schlicht, ohne große Muster' }])
    expect(c.regler).toEqual({ color: 'weniger', hoodie: 'mehr' })
  })

  test('a photographed piece goes in as neuesTeil with what the engine found', () => {
    expect(ctx().neuesTeil).toBeUndefined()
    const piece = item('neu-1', 'jeans', { beltLoops: true })
    const c = ctx({ newPiece: { item: piece, outfitCount: 4, examples: [['a', 'neu-1']], similar: ['b'], duplicates: ['a'] } })
    expect(c.neuesTeil).toMatchObject({ id: 'neu-1', k: 'jeans', g: true, guteOutfits: 4, beispiele: [['a', 'neu-1']], aehnlich: ['b'], fastGleich: ['a'] })
    expect(c.teile.map((t: { id: string }) => t.id)).not.toContain('neu-1')
  })

  test('the cut description goes in as sn, only when there is one', () => {
    const c = ctx({ items: [item('a', 'bluse', { cut: 'tailliert, hüftlang' }), item('b', 'jeans')] })
    expect(c.teile[0].sn).toBe('tailliert, hüftlang')
    expect(c.teile[1]).not.toHaveProperty('sn')
  })

  test('pieces reserved for a trip are marked', () => {
    expect(ctx().fuerReise).toEqual([])
    expect(ctx({ reserved: new Set(['b', 'x']) }).fuerReise).toEqual(['b'])
  })

  test('the next trip and the planned days of the coming 14 days go in', () => {
    expect(ctx()).toMatchObject({ reise: null, geplant: [] })
    const day = (n: number) => localDay(NOW + n * DAY)
    const trips = [
      { id: 'far', name: 'Rom', place: { name: 'Rom' }, start: day(30), end: day(33) },
      { id: 'near', name: 'Lissabon mit Lena', place: { name: 'Lissabon' }, start: day(5), end: day(6) },
    ] as Trip[]
    const plans = [
      { date: day(5), occasion: 'alltag', items: { top: 'a', bottom: 'b' }, tripId: 'near' },
      { date: day(2), occasion: 'date', items: { top: 'a' } },
      { date: day(20), items: { top: 'b' } },
      { date: day(-1), items: { top: 'b' } },
    ] as Plan[]
    const c = ctx({ trips, plans })
    expect(c.reise).toEqual({ name: 'Lissabon mit Lena', ort: 'Lissabon', von: day(5), bis: day(6), outfits: [{ d: day(5), a: 'alltag', ids: ['a', 'b'] }] })
    expect(c.geplant).toEqual([
      { d: day(2), a: 'date', ids: ['a'] },
      { d: day(5), a: 'alltag', ids: ['a', 'b'] },
    ])
  })

  test('no weather and no occasion are null', () => {
    const c = ctx()
    expect(c.wetter).toBeNull()
    expect(c.anlass).toBeNull()
  })

  test('weather rounded and occasion as label', () => {
    const c = ctx({ weather: { feelsLike: 7.6, rain: true }, occasion: 'uni-arbeit' })
    expect(c.wetter).toEqual({ gefuehlt: 8, regen: true })
    expect(c.anlass).toBe('Uni/Arbeit')
  })

  test('history of the last 14 days only, sorted, without archived items', () => {
    const wearLogs = [
      { id: '1', date: localDay(NOW - 2 * DAY), itemIds: ['a', 'x'] },
      { id: '2', date: localDay(NOW - 15 * DAY), itemIds: ['b'] },
      { id: '3', date: localDay(NOW - 14 * DAY), itemIds: ['b'] },
    ]
    expect(ctx({ wearLogs }).getragen).toEqual([
      { d: localDay(NOW - 14 * DAY), ids: ['b'] },
      { d: localDay(NOW - 2 * DAY), ids: ['a'] },
    ])
  })

  test('preferences as liked and disliked item ids', () => {
    const c = ctx({ prefs: { items: { a: 0.5, b: -0.4, x: 0.9 }, pairs: { 'a|b': 1 } } })
    expect(c.mag).toEqual(['a'])
    expect(c.magNicht).toEqual(['b'])
  })
})
