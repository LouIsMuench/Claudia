// Example wardrobe for development and the sample-stack run (tests/sample-stacks.test.ts). Never shipped:
// only loaded through a dynamic import behind import.meta.env.DEV.
import { CATEGORY_SLOT, type Category, type Item, type Level, type Pattern, type Season, type Style } from '../types/domain'

const DAY = 86_400_000
const ALL: Season[] = ['fruehling', 'sommer', 'herbst', 'winter']
const WARM: Season[] = ['fruehling', 'sommer']
const COLD: Season[] = ['herbst', 'winter']

type Seed = [
  key: string,
  category: Category,
  hex: string,
  colorName: string,
  styles: Style[],
  occasions: string[],
  seasons: Season[],
  warmth: Level,
  formality: Level,
  extra?: { pattern?: Pattern; weatherSensitive?: boolean; beltLoops?: boolean; lastWornDaysAgo?: number; addedDaysAgo?: number },
]

const EVERYDAY = ['alltag', 'uni-arbeit', 'familie']

export const SEEDS: Seed[] = [
  ['T-Shirt weiß', 'tshirt', '#f5f5f2', 'weiß', ['casual', 'minimalistisch'], [...EVERYDAY, 'zuhause'], [...WARM, 'herbst'], 1, 2],
  ['T-Shirt schwarz', 'tshirt', '#1a1a1a', 'schwarz', ['casual', 'minimalistisch'], [...EVERYDAY, 'zuhause'], [...WARM, 'herbst'], 1, 2, { lastWornDaysAgo: 1 }],
  ['Top rosa', 'top', '#e9a3b8', 'rosa', ['casual', 'boho'], ['alltag', 'date'], WARM, 1, 2],
  ['Bluse weiß', 'bluse', '#fafafa', 'weiß', ['elegant', 'klassisch'], ['uni-arbeit', 'date', 'familie', 'festlich', 'ausgehen'], ALL, 2, 4],
  ['Bluse geblümt', 'bluse', '#2f4f7a', 'dunkelblau', ['boho'], ['alltag', 'date', 'familie'], WARM, 2, 3, { pattern: 'gebluemt' }],
  ['Hemd gestreift', 'hemd', '#6f8fbf', 'hellblau', ['klassisch'], ['uni-arbeit', 'alltag'], ALL, 2, 3, { pattern: 'gestreift' }],
  ['Pullover beige', 'pullover', '#d8c3a5', 'beige', ['cozy', 'minimalistisch'], [...EVERYDAY, 'zuhause'], COLD, 4, 2, { lastWornDaysAgo: 100 }],
  ['Pullover olive', 'pullover', '#5b6b2f', 'olivgrün', ['cozy', 'casual'], ['alltag', 'uni-arbeit'], COLD, 4, 2],
  ['Hoodie grau', 'hoodie', '#9b9b9b', 'grau', ['casual', 'sportlich', 'cozy'], ['alltag', 'zuhause', 'uni-arbeit', 'sport'], ['fruehling', ...COLD], 3, 1, { pattern: 'logo', lastWornDaysAgo: 1 }],
  ['Hoodie bordeaux', 'hoodie', '#7b2335', 'bordeaux', ['casual', 'cozy'], ['alltag', 'zuhause'], ['fruehling', ...COLD], 3, 1],
  ['Sweatshirt navy', 'sweatshirt', '#22304d', 'navy', ['casual'], ['alltag', 'uni-arbeit'], ALL, 3, 2],
  ['Strickjacke grau', 'strickjacke', '#8c8c8c', 'grau', ['cozy', 'minimalistisch', 'casual'], [...EVERYDAY, 'zuhause'], ['fruehling', 'herbst'], 3, 2],
  ['Sweatjacke schwarz', 'sweatjacke', '#1e1e1e', 'schwarz', ['casual', 'sportlich', 'cozy'], ['alltag', 'zuhause', 'uni-arbeit'], ['fruehling', ...COLD], 3, 1],
  ['Satintop schwarz', 'top', '#111111', 'schwarz', ['elegant'], ['ausgehen', 'date', 'festlich'], [...WARM, 'herbst'], 1, 4],
  ['Jeans blau', 'jeans', '#4a6a8f', 'jeansblau', ['casual'], [...EVERYDAY, 'date', 'ausgehen'], ALL, 3, 2, { lastWornDaysAgo: 2, beltLoops: true }],
  ['Jeans schwarz', 'jeans', '#222222', 'schwarz', ['casual', 'streetwear'], ['alltag', 'uni-arbeit', 'ausgehen', 'date'], ALL, 3, 2, { beltLoops: true }],
  ['Stoffhose beige', 'hose', '#cbb89a', 'beige', ['klassisch', 'minimalistisch'], ['uni-arbeit', 'familie', 'date'], ALL, 3, 3, { beltLoops: true }],
  ['Midirock schwarz', 'rock', '#151515', 'schwarz', ['elegant', 'klassisch'], ['date', 'ausgehen', 'festlich', 'uni-arbeit', 'familie'], ['fruehling', ...COLD], 2, 4, { addedDaysAgo: 90 }],
  ['Jeansshorts', 'shorts', '#6a8bb3', 'hellblau', ['casual'], ['alltag'], ['sommer'], 1, 1],
  ['Leggings schwarz', 'leggings', '#161616', 'schwarz', ['sportlich', 'cozy'], ['sport', 'zuhause'], ALL, 2, 1],
  ['Rock geblümt', 'rock', '#b5394a', 'rot', ['boho'], ['alltag', 'date'], WARM, 1, 3, { pattern: 'gebluemt' }],
  ['Kleid schwarz', 'kleid', '#121212', 'schwarz', ['elegant'], ['festlich', 'ausgehen', 'date'], [...WARM, 'herbst'], 2, 5],
  ['Sommerkleid gelb', 'kleid', '#e8c547', 'gelb', ['boho', 'casual'], ['alltag', 'date', 'familie'], ['sommer'], 1, 3],
  ['Sneaker weiß', 'sneaker', '#f2f2f2', 'weiß', ['casual', 'sportlich'], [...EVERYDAY, 'zuhause', 'sport', 'date'], ALL, 2, 1, { pattern: 'logo' }],
  ['Ankleboots Wildleder', 'ankleboots', '#6b4a32', 'braun', ['klassisch', 'boho'], ['alltag', 'uni-arbeit', 'date', 'familie'], COLD, 4, 3, { weatherSensitive: true }],
  ['Stiefel schwarz', 'stiefel', '#1b1b1b', 'schwarz', ['klassisch', 'elegant'], [...EVERYDAY, 'ausgehen', 'date', 'festlich'], COLD, 5, 3],
  ['Ballerinas beige', 'ballerinas', '#d9c4a3', 'beige', ['klassisch', 'elegant'], ['uni-arbeit', 'date', 'familie', 'festlich'], WARM, 1, 3],
  ['Pumps schwarz', 'pumps', '#141414', 'schwarz', ['elegant'], ['festlich', 'ausgehen', 'date'], ALL, 1, 5],
  ['Sandalen braun', 'sandalen', '#8a5a3b', 'braun', ['casual', 'boho'], ['alltag', 'date'], ['sommer'], 1, 2],
  ['Gürtel schwarz', 'guertel', '#1a1a1a', 'schwarz', ['klassisch', 'casual'], [], ALL, 1, 3],
  ['Gürtel braun', 'guertel', '#7a4e2d', 'braun', ['casual', 'boho'], [], ALL, 1, 2],
  ['Mantel camel', 'mantel', '#b88a5a', 'camel', ['klassisch'], [...EVERYDAY, 'date', 'ausgehen', 'festlich'], COLD, 5, 3],
  ['Regenjacke oliv', 'jacke', '#2d4b3a', 'oliv', ['casual', 'sportlich'], ['alltag', 'uni-arbeit', 'sport'], ['fruehling', 'herbst'], 2, 1],
]

/** Seeds as items at time `now`; image ids are filled in by the caller (dev loader) or left empty (tests). */
export function seedItems(now: number, imageId: (key: string) => string = () => ''): Item[] {
  return SEEDS.map(([key, category, hex, colorName, styles, occasions, seasons, warmth, formality, extra = {}]) => ({
    id: `seed-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    createdAt: now - (extra.addedDaysAgo ?? 30) * DAY,
    updatedAt: now,
    photoOriginalId: imageId(key),
    photoCutoutId: imageId(key),
    thumbnailId: imageId(key),
    slot: CATEGORY_SLOT[category],
    category,
    colors: [{ hex, name: colorName, share: 1 }],
    pattern: extra.pattern ?? 'uni',
    styles,
    occasions,
    seasons,
    warmth,
    formality,
    weatherSensitive: extra.weatherSensitive,
    beltLoops: extra.beltLoops,
    brand: 'Beispiel',
    notes: key,
    favorite: false,
    status: 'active' as const,
    wearCount: extra.lastWornDaysAgo ? 1 : 0,
    lastWornAt: extra.lastWornDaysAgo ? now - extra.lastWornDaysAgo * DAY : undefined,
    userEdited: false,
  }))
}
