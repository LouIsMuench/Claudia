import type { EmptyReason } from '../../engine/types'

const PLURAL = { top: 'Oberteile', bottom: 'Unterteile', onepiece: 'Kleider', shoes: 'Schuhe', outfit: 'Teile' } as const

/** Why the stack is empty, in words, with the next step. */
export function emptyText(r: EmptyReason, occasionLabel: string | undefined, feelsLike: number | undefined): { title: string; text: string } {
  const what = PLURAL[r.slot]
  switch (r.filter) {
    case 'none':
      return { title: `Mir fehlen noch ${what}`, text: `Fotografiere ein paar ${what}, dann stelle ich dir Outfits zusammen.` }
    case 'occasion':
      return {
        title: `Keine ${what} für „${occasionLabel}“`,
        text: `Wähl einen anderen Anlass oder gib passenden ${what}n im Schrank diesen Anlass.`,
      }
    case 'weather':
      return { title: `Bei ${feelsLike} °C passen deine ${what} nicht`, text: 'Wähl einen anderen Anlass oder schau, ob Saison und Wärme deiner Teile stimmen.' }
    case 'rain':
      return { title: 'Heute regnet es', text: 'Deine Schuhe vertragen keinen Regen. Hast du wetterfeste Schuhe? Fotografiere sie, dann kann ich sie einplanen.' }
    case 'pattern':
      return { title: 'Zu viele Muster', text: 'Deine Teile sind alle gemustert, und zwei Muster beißen sich. Ein schlichtes Teil hilft schon.' }
  }
}
