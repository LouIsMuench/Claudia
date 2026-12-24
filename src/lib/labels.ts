import type { Avoid, BODY_FIELDS, Category, ItemStatus, Measure, Pattern, PROFILE_FIELDS, Season, Slot, Style } from '../types/domain'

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

/** Body profile: neutral words only, never judging (SPEC 0, Phase 8). `hint` explains a value in one line. */
/** Name and measuring guide per tape measure; the guide is what she reads while holding the tape. */
export const MEASURE_LABELS: Record<Measure, { label: string; guide: string; example: number }> = {
  heightCm: { label: 'Größe', guide: 'Ohne Schuhe an die Wand stellen, Fersen und Rücken an der Wand, Blick geradeaus.', example: 168 },
  bustCm: { label: 'Brustumfang', guide: 'Einmal um die stärkste Stelle der Brust, Bandmaß waagerecht, normaler BH, locker anliegend.', example: 92 },
  waistCm: { label: 'Taillenumfang', guide: 'Um die schmalste Stelle zwischen Rippen und Hüfte – such sie, indem du dich zur Seite neigst. Nicht einziehen, normal ausatmen.', example: 74 },
  hipCm: { label: 'Hüftumfang', guide: 'Einmal um die stärkste Stelle von Po und Hüfte, Füße geschlossen, Bandmaß waagerecht.', example: 100 },
  insideLegCm: { label: 'Innenbeinlänge', guide: 'Vom Schritt bis zum Boden, innen am Bein entlang, ohne Schuhe. Geht am besten mit einer gut sitzenden Hose, die du flach hinlegst.', example: 78 },
}

export const BODY_LABELS: { [K in keyof typeof BODY_FIELDS]: { title: string; values: Record<(typeof BODY_FIELDS)[K][number], { label: string; hint: string }> } } = {
  shape: {
    title: 'Figur',
    values: {
      sanduhr: { label: 'Sanduhr', hint: 'Schultern und Hüfte etwa gleich breit, schmale Taille' },
      birne: { label: 'Birne', hint: 'Hüfte breiter als die Schultern' },
      apfel: { label: 'Apfel', hint: 'Betonte Mitte, schlanke Beine' },
      rechteck: { label: 'Gerade', hint: 'Schultern, Taille und Hüfte in einer Linie' },
      dreieck: { label: 'V-Form', hint: 'Schultern breiter als die Hüfte' },
    },
  },
  legs: {
    title: 'Beine im Verhältnis zum Oberkörper',
    values: {
      kurz: { label: 'Eher kurz', hint: 'Oberkörper wirkt länger als die Beine' },
      mittel: { label: 'Ausgewogen', hint: 'Oberkörper und Beine wirken gleich lang' },
      lang: { label: 'Eher lang', hint: 'Beine wirken länger als der Oberkörper' },
    },
  },
  bust: {
    title: 'Oberweite',
    values: {
      klein: { label: 'Eher klein', hint: '' },
      mittel: { label: 'Mittel', hint: '' },
      gross: { label: 'Eher groß', hint: '' },
    },
  },
}

export const AVOID_LABELS: Record<Avoid, string> = {
  bauchfrei: 'Bauchfrei',
  'kurze-roecke': 'Kurze Röcke',
  'tiefe-ausschnitte': 'Tiefe Ausschnitte',
  eng: 'Enge Schnitte',
  oversize: 'Oversize',
  'grosse-muster': 'Große Muster',
  'knallige-farben': 'Knallige Farben',
  rollkragen: 'Rollkragen',
  'hohe-absaetze': 'Hohe Absätze',
  'kleider-roecke': 'Kleider & Röcke',
}
