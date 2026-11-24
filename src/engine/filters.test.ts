import { expect, test } from 'vitest'
import { buildCandidates } from './filters'
import type { EngineContext } from './types'
import { NOW, item } from './testItems'

const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({ now: NOW, longUnwornDays: 60, ...over })
const ids = (r: ReturnType<typeof buildCandidates>) =>
  r.outfits.map((o) => [o.top, o.bottom, o.onepiece, o.shoes].map((x) => x?.id ?? '-').join('+')).sort()

const tee = item('tee', 'tshirt', { warmth: 1 })
const jeans = item('jeans', 'jeans')
const sneaker = item('sneaker', 'sneaker')

test('top + bottom or one-piece, always with shoes once the wardrobe has shoes', () => {
  const dress = item('dress', 'kleid')
  expect(ids(buildCandidates([tee, jeans, dress], ctx()))).toEqual(['-+-+dress+-', 'tee+jeans+-+-'])
  expect(ids(buildCandidates([tee, jeans, dress, sneaker], ctx()))).toEqual(['-+-+dress+sneaker', 'tee+jeans+-+sneaker'])
})

test('only active items; jackets are never part of an outfit', () => {
  const old = item('old', 'tshirt', { status: 'archived' })
  const coat = item('coat', 'mantel')
  expect(ids(buildCandidates([tee, old, jeans, coat], ctx()))).toEqual(['tee+jeans+-+-'])
})

test('occasion must match when one is chosen; untagged items pass', () => {
  const blouse = item('blouse', 'bluse', { occasions: ['date'] })
  const plain = item('plain', 'top', { occasions: [] })
  expect(ids(buildCandidates([tee, blouse, plain, jeans], ctx({ occasion: 'date' })))).toEqual([])
  const skirt = item('skirt', 'rock', { occasions: ['date', 'alltag'] })
  expect(ids(buildCandidates([tee, blouse, plain, jeans, skirt], ctx({ occasion: 'date' })))).toEqual(['blouse+skirt+-+-', 'plain+skirt+-+-'])
})

test('no shorts at 5 °C, no wool at 30 °C, but a t-shirt may go under a coat in winter', () => {
  const shorts = item('shorts', 'shorts', { warmth: 1 })
  const wool = item('wool', 'pullover', { warmth: 5 })
  const cold = ctx({ weather: { feelsLike: 5, rain: false } })
  expect(ids(buildCandidates([tee, shorts, jeans], cold))).toEqual(['tee+jeans+-+-'])
  const hot = ctx({ weather: { feelsLike: 30, rain: false } })
  expect(ids(buildCandidates([tee, wool, shorts], hot))).toEqual(['tee+shorts+-+-'])
})

test('a normal winter wardrobe still gives outfits at -2 °C', () => {
  const frost = ctx({ weather: { feelsLike: -2, rain: false } })
  const wardrobe = [
    item('sweater', 'pullover', { warmth: 4, seasons: ['herbst', 'winter'] }),
    item('hoodie', 'hoodie', { warmth: 3 }),
    jeans,
    item('boots', 'stiefel', { warmth: 4, seasons: ['winter'] }),
  ]
  expect(buildCandidates(wardrobe, frost).outfits).toHaveLength(2)
})

test('season must fit the felt temperature; items without seasons pass', () => {
  const summerTop = item('summer', 'top', { seasons: ['sommer'], warmth: 2 })
  expect(ids(buildCandidates([summerTop, tee, jeans], ctx({ weather: { feelsLike: 3, rain: false } })))).toEqual(['tee+jeans+-+-'])
  expect(ids(buildCandidates([summerTop, jeans], ctx({ weather: { feelsLike: 24, rain: false } })))).toEqual(['summer+jeans+-+-'])
})

test('rain removes weather-sensitive shoes', () => {
  const suede = item('suede', 'ankleboots', { weatherSensitive: true })
  const rain = ctx({ weather: { feelsLike: 12, rain: true } })
  expect(ids(buildCandidates([tee, jeans, suede, sneaker], rain))).toEqual(['tee+jeans+-+sneaker'])
})

test('without weather, temperature and rain rules are skipped', () => {
  const shorts = item('shorts', 'shorts', { warmth: 1, seasons: ['sommer'] })
  const suede = item('suede', 'ankleboots', { weatherSensitive: true })
  expect(ids(buildCandidates([tee, shorts, suede], ctx()))).toEqual(['tee+shorts+-+suede'])
})

test('at most one loud pattern among the clothes; logos and shoes do not count', () => {
  const striped = item('striped', 'top', { pattern: 'gestreift' })
  const floral = item('floral', 'rock', { pattern: 'gebluemt' })
  const logoHoodie = item('hoodie', 'hoodie', { pattern: 'logo' })
  const logoShoe = item('logoShoe', 'sneaker', { pattern: 'logo' })
  expect(ids(buildCandidates([striped, floral, logoShoe], ctx()))).toEqual([])
  expect(ids(buildCandidates([logoHoodie, floral, logoShoe], ctx()))).toEqual(['hoodie+floral+-+logoShoe'])
})

test('an empty result says which slot ran dry and why', () => {
  const suede = item('suede', 'ankleboots', { weatherSensitive: true })
  expect(buildCandidates([tee, jeans, suede], ctx({ weather: { feelsLike: 12, rain: true } })).empty).toEqual({ slot: 'shoes', filter: 'rain' })
  expect(buildCandidates([tee], ctx()).empty).toEqual({ slot: 'bottom', filter: 'none' })
  expect(buildCandidates([tee, jeans], ctx({ occasion: 'festlich' })).empty).toEqual({ slot: 'top', filter: 'occasion' })
  const striped = item('striped', 'top', { pattern: 'gestreift' })
  const floral = item('floral', 'rock', { pattern: 'gebluemt' })
  expect(buildCandidates([striped, floral], ctx()).empty).toEqual({ slot: 'outfit', filter: 'pattern' })
  expect(buildCandidates([tee, jeans], ctx()).empty).toBeUndefined()
})

test('shoes are graded, not removed, for cold and occasion: sneakers still go at -3 °C or to a party', () => {
  const sweater = item('sweater', 'pullover', { warmth: 4, occasions: ['ausgehen'] })
  const trousers = item('trousers', 'hose', { warmth: 3, occasions: ['ausgehen'] })
  const sneakers = item('sneakers', 'sneaker', { warmth: 2, occasions: ['alltag'] })
  expect(ids(buildCandidates([sweater, trousers, sneakers], ctx({ weather: { feelsLike: -3, rain: false } })))).toEqual(['sweater+trousers+-+sneakers'])
  expect(ids(buildCandidates([sweater, trousers, sneakers], ctx({ occasion: 'ausgehen' })))).toEqual(['sweater+trousers+-+sneakers'])
  // still out: boots at 30 °C and summer sandals in frost
  const boots = item('boots', 'stiefel', { warmth: 5 })
  const sandals = item('sandals', 'sandalen', { warmth: 1, seasons: ['sommer'] })
  expect(buildCandidates([tee, jeans, boots], ctx({ weather: { feelsLike: 30, rain: false } })).empty).toEqual({ slot: 'shoes', filter: 'weather' })
  expect(buildCandidates([sweater, trousers, sandals], ctx({ weather: { feelsLike: -3, rain: false } })).empty).toEqual({ slot: 'shoes', filter: 'weather' })
})

test('shoe rules for occasion and cold apply as long as at least one pair is left', () => {
  const sweater = item('sweater', 'pullover', { warmth: 4, occasions: ['zuhause'] })
  const leggings = item('leggings', 'leggings', { warmth: 3, occasions: ['zuhause'] })
  const sneakers = item('sneakers', 'sneaker', { warmth: 2, occasions: ['zuhause'] })
  const pumps = item('pumps', 'pumps', { warmth: 1, occasions: ['festlich'] })
  expect(ids(buildCandidates([sweater, leggings, sneakers, pumps], ctx({ occasion: 'zuhause' })))).toEqual(['sweater+leggings+-+sneakers'])
  const boots = item('boots', 'stiefel', { warmth: 5 })
  expect(ids(buildCandidates([sweater, leggings, boots, pumps], ctx({ weather: { feelsLike: -3, rain: false } })))).toEqual(['sweater+leggings+-+boots'])
})
