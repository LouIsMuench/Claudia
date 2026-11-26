import { expect, test } from 'vitest'
import type { Trip } from '../../types/domain'
import { tripNotifications } from './notifications'

const trip = { id: 't', start: '2026-12-10', place: { name: 'Lissabon' }, doneReminders: [] } as unknown as Trip
const at = (day: string) => new Date(`${day}T18:00`).getTime()

test('wash reminder 7 days before and pack reminder the day before, both at 18:00, with the trip to open', () => {
  const list = tripNotifications([trip], at('2026-12-01'))
  expect(list.map((n) => [n.at.getTime(), n.extra])).toEqual([
    [at('2026-12-03'), { tripId: 't', kind: 'wash' }],
    [at('2026-12-09'), { tripId: 't', kind: 'pack' }],
  ])
  expect(list[0]!.title).toContain('Lissabon')
  expect(new Set(list.map((n) => n.id)).size).toBe(2)
})

test('nothing in the past and nothing she already finished', () => {
  expect(tripNotifications([trip], at('2026-12-05')).map((n) => n.extra.kind)).toEqual(['pack'])
  expect(tripNotifications([{ ...trip, doneReminders: ['pack'] }], at('2026-12-05'))).toEqual([])
})
