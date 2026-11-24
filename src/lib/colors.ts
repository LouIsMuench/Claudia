// Colour helpers shared by the catalog filter (and later the engine via parameters).

export const COLOR_FAMILIES = ['schwarz', 'weiss', 'grau', 'beige', 'braun', 'rot', 'rosa', 'orange', 'gelb', 'gruen', 'blau', 'lila'] as const
export type ColorFamily = (typeof COLOR_FAMILIES)[number]

export const COLOR_FAMILY_LABELS: Record<ColorFamily, string> = {
  schwarz: 'Schwarz',
  weiss: 'Weiß',
  grau: 'Grau',
  beige: 'Beige',
  braun: 'Braun',
  rot: 'Rot',
  rosa: 'Rosa',
  orange: 'Orange',
  gelb: 'Gelb',
  gruen: 'Grün',
  blau: 'Blau',
  lila: 'Lila',
}

/** Swatch shown for each family in the filter. */
export const COLOR_FAMILY_SWATCH: Record<ColorFamily, string> = {
  schwarz: '#1c1c1c',
  weiss: '#f7f7f5',
  grau: '#9a9a9a',
  beige: '#d9c7a7',
  braun: '#7a5236',
  rot: '#c8312f',
  rosa: '#ec9bb5',
  orange: '#ec8a2f',
  gelb: '#f1d04b',
  gruen: '#4f8a4b',
  blau: '#3767b0',
  lila: '#8053a8',
}

/** '#rrggbb' → HSL with h in degrees, s and l in 0..1. */
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s, l }
}

/** Rough colour family of a hex value, as a person would name it. */
export function colorFamily(hex: string): ColorFamily {
  const { h, s, l } = hexToHsl(hex)
  if (l < 0.13) return 'schwarz'
  if (l > 0.9 && s < 0.5) return 'weiss'
  if (s < 0.12) return l > 0.8 ? 'weiss' : 'grau'
  if (h >= 20 && h < 50 && s < 0.6) return l > 0.6 ? 'beige' : 'braun'
  if (h < 15 || h >= 340) return l > 0.7 ? 'rosa' : 'rot'
  if (h < 45) return l < 0.35 ? 'braun' : 'orange'
  if (h < 70) return 'gelb'
  if (h < 170) return 'gruen'
  if (h < 255) return 'blau'
  if (h < 300) return 'lila'
  return 'rosa'
}
