import { expect, test } from 'vitest'
import type { Trip } from '../../types/domain'
import { dueReminders } from './reminders'

const trip = { id: 't', start: '2026-12-10', end: '2026-12-12', doneReminders: [] } as unknown as Trip
const kinds = (today: string, t = trip) => dueReminders([t], today).map((r) => r.kind)

test('wash card from 7 days before until the pack card takes over the day before', () => {
  expect(kinds('2026-12-02')).toEqual([])
  expect(kinds('2026-12-03')).toEqual(['wash'])
  expect(kinds('2026-12-08')).toEqual(['wash'])
  expect(kinds('2026-12-09')).toEqual(['pack'])
  expect(kinds('2026-12-10')).toEqual([])
})

test('a card she finished or swiped away stays away', () => {
  expect(kinds('2026-12-05', { ...trip, doneReminders: ['wash'] })).toEqual([])
  expect(kinds('2026-12-09', { ...trip, doneReminders: ['wash', 'pack'] })).toEqual([])
})
