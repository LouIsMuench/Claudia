// Backup reminder on "Heute": the ZIP is her only safety net – uninstalling the app deletes everything.
// Pure decision, so the wording and the dates are testable without a database.

/** days without a backup before the card appears */
export const REMIND_AFTER_DAYS = 30
/** days the card stays away after she swipes it away */
export const SNOOZE_DAYS = 7
/** below this many pieces there is not enough to lose yet (she is still filling the wardrobe) */
export const MIN_ITEMS = 5

const DAY = 86_400_000

export interface BackupHintInput {
  itemCount: number
  /** setting `lastBackupAt`; missing → never backed up */
  lastBackupAt?: number
  /** setting `backupHintSnoozedAt`; missing → never swiped away */
  snoozedAt?: number
  now: number
}

/** The card's text, or undefined when there is nothing to remind her of. */
export function backupHint({ itemCount, lastBackupAt, snoozedAt, now }: BackupHintInput): string | undefined {
  if (itemCount < MIN_ITEMS) return undefined
  if (snoozedAt !== undefined && now - snoozedAt < SNOOZE_DAYS * DAY) return undefined
  if (lastBackupAt === undefined)
    return `Du hast ${itemCount} Teile erfasst und noch nie gesichert. Geht dein Handy verloren, ist alles weg.`
  const days = Math.floor((now - lastBackupAt) / DAY)
  if (days < REMIND_AFTER_DAYS) return undefined
  return `Deine letzte Sicherung ist ${days} Tage her. Seitdem hat sich einiges geändert.`
}
