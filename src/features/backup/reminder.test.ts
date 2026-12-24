import { expect, test } from 'vitest'
import { backupHint, MIN_ITEMS, REMIND_AFTER_DAYS, SNOOZE_DAYS } from './reminder'

const DAY = 86_400_000
const NOW = 1000 * DAY
const hint = (over: Partial<Parameters<typeof backupHint>[0]>) => backupHint({ itemCount: 20, now: NOW, ...over })

test('a small wardrobe is not worth a reminder yet', () => {
  expect(hint({ itemCount: MIN_ITEMS - 1 })).toBeUndefined()
  expect(hint({ itemCount: MIN_ITEMS })).toContain('nie gesichert')
})

test('never backed up: the card names how much she would lose', () => {
  expect(hint({ itemCount: 37 })).toContain('37 Teile')
})

test('a fresh backup is quiet, an old one reminds with its age', () => {
  expect(hint({ lastBackupAt: NOW - (REMIND_AFTER_DAYS - 1) * DAY })).toBeUndefined()
  expect(hint({ lastBackupAt: NOW - 45 * DAY })).toContain('45 Tage')
})

test('swiping it away keeps it away for a while, then it comes back', () => {
  expect(hint({ snoozedAt: NOW - (SNOOZE_DAYS - 1) * DAY })).toBeUndefined()
  expect(hint({ snoozedAt: NOW - (SNOOZE_DAYS + 1) * DAY })).toContain('nie gesichert')
})
