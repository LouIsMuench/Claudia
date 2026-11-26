// Shop-check verdict (SPEC 7.2): similar pieces and Claudia's short conclusion, rule-based (no second API call).
import { colorFamily } from '../../lib/colors'
import type { Item } from '../../types/domain'

const MAX_SIMILAR = 4
/** from this many good outfits the piece "fits really well" */
const MANY_OUTFITS = 5
const COMBINED = ['top', 'bottom', 'onepiece', 'shoes']

const family = (i: Pick<Item, 'colors'>) => (i.colors[0] ? colorFamily(i.colors[0].hex) : undefined)

/** Active pieces in the same slot and colour family that also share category or pattern; same category first. */
export function similarItems(items: Item[], candidate: Item): Item[] {
  return items
    .filter(
      (i) =>
        i.status === 'active' &&
        i.id !== candidate.id &&
        i.slot === candidate.slot &&
        family(i) === family(candidate) &&
        (i.category === candidate.category || i.pattern === candidate.pattern),
    )
    .sort((a, b) => Number(b.category === candidate.category) - Number(a.category === candidate.category))
    .slice(0, MAX_SIMILAR)
}

export function verdict(candidate: Item, outfitCount: number, similarCount: number, duplicate = false): string {
  if (duplicate)
    return outfitCount > 0
      ? `Du hast schon fast das Gleiche im Schrank. Die ${outfitCount === 1 ? 'Kombi' : `${outfitCount} Kombis`} damit bekommst du also auch so schon – überleg dir gut, ob du es wirklich noch einmal brauchst.`
      : 'Du hast schon fast das Gleiche im Schrank – das brauchst du eher nicht noch einmal.'
  const similar =
    similarCount === 1 ? ' Du hast aber schon ein ähnliches Teil – brauchst du noch eins?' : similarCount > 1 ? ` Du hast aber schon ${similarCount} ähnliche Teile – brauchst du noch eins?` : ''
  // a belt counts in the outfits with belt-loop trousers it fits (engine outfitsWith)
  if (!COMBINED.includes(candidate.slot) && candidate.category !== 'guertel')
    return `Jacken, Lagen und Accessoires rechne ich noch nicht in Outfits durch.${similar || ' So etwas hast du noch nicht im Schrank.'}`
  if (outfitCount === 0) return `Ehrlich gesagt: Mit deinem Schrank ergibt das kaum ein stimmiges Outfit. Lass es lieber hängen.${similar}`
  const count = outfitCount === 1 ? 'ein gutes Outfit' : `${outfitCount} gute Outfits`
  if (outfitCount < MANY_OUTFITS) return `Geht, aber nur mit wenigen deiner Sachen: ${count}.${similar}`
  return `Das passt richtig gut zu deinem Schrank: ${count}!${similar || ' Und so etwas hast du noch nicht.'}`
}
