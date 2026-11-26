import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { TUNING } from '../../engine/weights'
import { answerSchema, validateAnswer } from '../chat/claudia'
import { changeText, decideChange, validateChanges } from './changes'

let db: ClaudiaDB
beforeEach(() => void (db = openDb(`changes-${crypto.randomUUID()}`)))
afterEach(() => db.delete())

const note = { kind: 'note', text: ' Lieber schlicht, ohne große Muster ', target: 'chat', knob: 'keine', direction: 'standard' }
const hoodie = { kind: 'weight', text: '', target: 'keine', knob: 'hoodie', direction: 'mehr' }

test('the answer schema requires changes (strict, plain fields only)', () => {
  expect(answerSchema.required).toContain('changes')
  expect(answerSchema.properties.changes.items.required).toEqual(['kind', 'text', 'target', 'knob', 'direction'])
})

test('only whitelisted, complete changes survive; at most 3, no duplicates', () => {
  expect(validateChanges([note, hoodie])).toEqual([
    { kind: 'note', text: 'Lieber schlicht, ohne große Muster', target: 'chat', state: 'open' },
    { kind: 'weight', knob: 'hoodie', direction: 'mehr', state: 'open' },
  ])
  expect(validateChanges([{ ...hoodie, knob: 'LAYER' }, { ...note, text: '' }, { ...note, target: 'keine' }, { kind: 'delete' }, 'x'])).toEqual([])
  expect(validateChanges([hoodie, hoodie, note, { ...note, text: 'b' }, { ...note, text: 'c' }])).toHaveLength(3)
  expect(validateChanges(undefined)).toEqual([])
  expect(validateAnswer({ text: 'Mach ich', outfits: [], changes: [hoodie] }, []).changes).toHaveLength(1)
})

test('card texts are plain German without numbers', () => {
  expect(changeText({ kind: 'note', text: 'Lieber schlicht, ohne große Muster', target: 'chat', state: 'open' })).toBe('Claudia möchte sich im Chat merken: „Lieber schlicht, ohne große Muster“')
  expect(changeText({ kind: 'weight', knob: 'hoodie', direction: 'mehr', state: 'open' })).toBe('Claudia möchte umstellen – Hoodies: kommen öfter')
  expect(changeText({ kind: 'weight', knob: 'color', direction: 'weniger', state: 'open' })).toBe('Claudia möchte umstellen – Farben, die zusammenpassen: weniger wichtig')
  expect(changeText({ kind: 'weight', knob: 'color', direction: 'standard', state: 'open' })).not.toMatch(/\d/)
})

test('nothing changes until she accepts; each card is decided once', async () => {
  const changes = validateChanges([note, hoodie, { kind: 'reset' }])
  await db.chat.add({ id: 'm', createdAt: 1, role: 'claudia', text: 'x', changes })
  const repo = settingsRepo(db)
  expect(await repo.get('claudiaNotes')).toBeUndefined()

  await decideChange(db, 'm', 0, true, 5)
  await decideChange(db, 'm', 1, false, 6)
  await decideChange(db, 'm', 1, true, 7) // already declined
  expect(await repo.get('claudiaNotes')).toMatchObject([{ text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 5 }])
  expect(await repo.get('tuning')).toBeUndefined()
  expect((await db.chat.get('m'))!.changes!.map((c) => c.state)).toEqual(['accepted', 'declined', 'open'])

  await db.chat.add({ id: 'm2', createdAt: 2, role: 'claudia', text: 'y', changes: validateChanges([hoodie]) })
  await decideChange(db, 'm2', 0, true, 8)
  expect(await repo.get('tuning')).toEqual({ hoodie: TUNING.step })

  await decideChange(db, 'm', 2, true, 9)
  expect(await repo.get('claudiaNotes')).toBeUndefined()
  expect(await repo.get('tuning')).toBeUndefined()
})
