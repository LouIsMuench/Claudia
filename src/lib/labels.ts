import type { Category, ItemStatus, Pattern, PROFILE_FIELDS, Season, Slot, Style } from '../types/domain'

// German display labels for the ASCII enum values. Records force a label for every value.

export const SLOT_LABELS: Record<Slot, string> = {
  top: 'Oberteil',
  bottom: 'Unterteil',
  onepiece: 'Kleid & Jumpsuit',
  shoes: 'Schuhe',
  outerwear: 'Jacke & Mantel',
  layer: 'Darüber',
  accessory: 'Accessoire',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  tshirt: 'T-Shirt',
  top: 'Top',
  bluse: 'Bluse',
  hemd: 'Hemd',
  pullover: 'Pullover',
  hoodie: 'Hoodie',
  sweatshirt: 'Sweatshirt',
  strickjacke: 'Strickjacke',
  blazer: 'Blazer',
  sweatjacke: 'Sweatjacke',
  weste: 'Weste',
  jeans: 'Jeans',
  hose: 'Hose',
  leggings: 'Leggings',
  shorts: 'Shorts',
  rock: 'Rock',
  kleid: 'Kleid',
  jumpsuit: 'Jumpsuit',
  sneaker: 'Sneaker',
  stiefel: 'Stiefel',
  ankleboots: 'Ankle Boots',
  sandalen: 'Sandalen',
  ballerinas: 'Ballerinas',
  pumps: 'Pumps',
  halbschuhe: 'Halbschuhe',
  jacke: 'Jacke',
  mantel: 'Mantel',
  tasche: 'Tasche',
  guertel: 'Gürtel',
  schal: 'Schal',
  muetze: 'Mütze',
  schmuck: 'Schmuck',
  sonstiges: 'Sonstiges',
}

export const PATTERN_LABELS: Record<Pattern, string> = {
  uni: 'Uni',
  gestreift: 'Gestreift',
  kariert: 'Kariert',
  gebluemt: 'Geblümt',
  print: 'Print',
  logo: 'Logo',
  gepunktet: 'Gepunktet',
  sonstiges: 'Sonstiges',
}

export const SEASON_LABELS: Record<Season, string> = {
  fruehling: 'Frühling',
  sommer: 'Sommer',
  herbst: 'Herbst',
  winter: 'Winter',
}

export const STYLE_LABELS: Record<Style, string> = {
  casual: 'Casual',
  sportlich: 'Sportlich',
  elegant: 'Elegant',
  streetwear: 'Streetwear',
  klassisch: 'Klassisch',
  cozy: 'Cozy',
  boho: 'Boho',
  minimalistisch: 'Minimalistisch',
}

export const STATUS_LABELS: Record<ItemStatus, string> = {
  active: 'Im Schrank',
  archived: 'Archiviert',
  sortOut: 'Aussortieren',
}

export const WARMTH_LABELS = ['sehr luftig', 'leicht', 'mittel', 'warm', 'sehr warm'] as const
export const FORMALITY_LABELS = ['sehr locker', 'locker', 'normal', 'schick', 'festlich'] as const

/** Colour type profile: field name and a label per value. */
export const PROFILE_LABELS: { [K in keyof typeof PROFILE_FIELDS]: { title: string; values: Record<(typeof PROFILE_FIELDS)[K][number], string> } } = {
  undertone: { title: 'Unterton der Haut', values: { warm: 'Warm (golden)', kuehl: 'Kühl (rosig)', neutral: 'Neutral' } },
  skin: { title: 'Hautton', values: { hell: 'Hell', mittel: 'Mittel', dunkel: 'Dunkel' } },
  contrast: { title: 'Kontrast Haar – Haut', values: { niedrig: 'Sanft', mittel: 'Mittel', hoch: 'Stark' } },
  hair: {
    title: 'Haarfarbe',
    values: { blond: 'Blond', rotblond: 'Rotblond', rot: 'Rot', hellbraun: 'Hellbraun', dunkelbraun: 'Dunkelbraun', schwarz: 'Schwarz', grau: 'Grau' },
  },
  eyes: { title: 'Augenfarbe', values: { blau: 'Blau', gruen: 'Grün', grau: 'Grau', hellbraun: 'Hellbraun', dunkelbraun: 'Dunkelbraun' } },
  colorType: { title: 'Farbtyp', values: { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' } },
}

export const COLOR_TYPE_HINTS = {
  fruehling: 'warm, hell und klar – z. B. Koralle, Pfirsich, warmes Grün',
  sommer: 'kühl und sanft – z. B. Rosé, Taubenblau, Flieder',
  herbst: 'warm und gedämpft – z. B. Rost, Senf, Oliv',
  winter: 'kühl und kräftig – z. B. Königsblau, Smaragd, Beerentöne',
} as const
