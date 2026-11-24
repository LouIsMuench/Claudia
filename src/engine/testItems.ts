// Test helper (not a test file): compact item factory for engine tests.
import { CATEGORY_SLOT, type Category, type Item } from '../types/domain'

export const DAY = 86_400_000
export const NOW = 1000 * DAY

export function item(id: string, category: Category, over: Partial<Item> = {}): Item {
  return {
    id,
    createdAt: NOW - 30 * DAY,
    updatedAt: 0,
    photoOriginalId: '',
    photoCutoutId: '',
    thumbnailId: '',
    slot: CATEGORY_SLOT[category],
    category,
    colors: [{ hex: '#1c1c1c', name: 'schwarz', share: 1 }],
    pattern: 'uni',
    styles: ['casual'],
    occasions: ['alltag'],
    seasons: [],
    warmth: 3,
    formality: 2,
    favorite: false,
    status: 'active',
    wearCount: 0,
    userEdited: false,
    ...over,
  }
}

export const hex = (h: string) => [{ hex: h, name: h, share: 1 }]
