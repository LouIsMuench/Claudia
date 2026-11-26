import { expect, test } from 'vitest'
import { chatNotesBlock, MAX_NOTE_LENGTH, MAX_NOTES, sanitizeNotes, tryOnNotesBlock, type Note } from './notes'

const note = (i: number, target: Note['target'] = 'chat'): Note => ({ id: `n${i}`, text: `Notiz ${i}`, target, createdAt: i })

test('sanitize drops junk, trims and cuts, keeps the newest ten', () => {
  expect(sanitizeNotes('x')).toEqual([])
  expect(sanitizeNotes([{ id: 'a', text: '  ', target: 'chat', createdAt: 1 }, { id: 'b', text: 'x', target: 'mail', createdAt: 1 }, null])).toEqual([])
  expect(sanitizeNotes([{ ...note(1), text: 'x'.repeat(500), extra: 1 }])).toEqual([{ ...note(1), text: 'x'.repeat(MAX_NOTE_LENGTH) }])
  const many = Array.from({ length: 12 }, (_, i) => note(i))
  expect(sanitizeNotes(many).map((n) => n.id)).toEqual(many.slice(-MAX_NOTES).map((n) => n.id))
})

test('blocks: only their target, rules first, empty without notes', () => {
  const notes = [note(1), note(2, 'anprobe')]
  expect(chatNotesBlock([])).toBe('')
  expect(chatNotesBlock(notes)).toContain('- Notiz 1')
  expect(chatNotesBlock(notes)).not.toContain('Notiz 2')
  expect(chatNotesBlock(notes)).toMatch(/Regeln oben haben immer Vorrang/)
  expect(tryOnNotesBlock(notes)).toContain('- Notiz 2')
  expect(tryOnNotesBlock(notes)).not.toContain('Notiz 1')
  expect(tryOnNotesBlock(notes)).toMatch(/rules above always take priority/)
})
