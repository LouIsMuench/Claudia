// Changes Claudia proposes in the chat (Phase 6.11): validated against the whitelist, applied only after her tap.
import type { ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { KNOBS, type Knob } from '../../engine/tuning'
import { TUNING } from '../../engine/weights'
import { newId } from '../../lib/id'
import type { Id, ProposedChange } from '../../types/domain'
import { applyStep, KNOB_LABELS, knobText } from './knobs'
import { MAX_NOTE_LENGTH, NOTE_TARGETS, sanitizeNotes } from './notes'

const KINDS = ['note', 'weight', 'reset'] as const
const DIRECTIONS = ['mehr', 'weniger', 'standard'] as const
const MAX_CHANGES = 3

/** Part of the chat answer schema. Only required plain fields (strict mode); unused ones are 'keine' / empty. */
export const changesSchema = {
  type: 'array',
  description: 'Leer, außer sie sagt, wie du anders vorschlagen sollst. Höchstens 3.',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['kind', 'text', 'target', 'knob', 'direction'],
    properties: {
      kind: { type: 'string', enum: KINDS, description: 'note = Notiz merken, weight = Regler verstellen, reset = alles zurücksetzen' },
      text: { type: 'string', description: 'Bei note: die Notiz, kurz, in ihrer Sicht („Lieber schlicht, ohne große Muster“). Sonst leer.' },
      target: { type: 'string', enum: [...NOTE_TARGETS, 'keine'], description: 'Bei note: chat oder anprobe. Sonst keine.' },
      knob: { type: 'string', enum: [...KNOBS, 'keine'], description: 'Bei weight: welcher Regler. Sonst keine.' },
      direction: { type: 'string', enum: DIRECTIONS, description: 'Bei weight: mehr, weniger oder standard. Sonst standard.' },
    },
  },
} as const

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const oneOf = <T extends string>(values: readonly T[], v: unknown): v is T => values.includes(v as T)

/** Keeps only changes the app can carry out; duplicates and extras are dropped. */
export function validateChanges(raw: unknown): ProposedChange[] {
  const out: ProposedChange[] = []
  for (const c of Array.isArray(raw) ? raw : []) {
    if (!isObj(c) || !oneOf(KINDS, c.kind)) continue
    let change: ProposedChange | undefined
    if (c.kind === 'note') {
      const text = typeof c.text === 'string' ? c.text.trim().slice(0, MAX_NOTE_LENGTH) : ''
      if (text && oneOf(NOTE_TARGETS, c.target)) change = { kind: 'note', text, target: c.target, state: 'open' }
    } else if (c.kind === 'weight') {
      if (oneOf(KNOBS, c.knob) && oneOf(DIRECTIONS, c.direction)) change = { kind: 'weight', knob: c.knob, direction: c.direction, state: 'open' }
    } else change = { kind: 'reset', state: 'open' }
    const key = JSON.stringify(change)
    if (change && !out.some((o) => JSON.stringify(o) === key)) out.push(change)
  }
  return out.slice(0, MAX_CHANGES)
}

const TARGET_TEXT = { chat: 'im Chat', anprobe: 'bei der Anprobe' } as const

/** The confirmation card's sentence, plain German without numbers. */
export function changeText(c: ProposedChange): string {
  if (c.kind === 'note') return `Claudia möchte sich ${TARGET_TEXT[c.target ?? 'chat']} merken: „${c.text}“`
  if (c.kind === 'reset') return 'Claudia möchte alles vergessen, was sie sich gemerkt hat, und wieder wie am Anfang vorschlagen.'
  const knob = c.knob as Knob
  if (c.direction === 'standard') return `Claudia möchte umstellen – ${KNOB_LABELS[knob]}: wieder wie am Anfang`
  return `Claudia möchte umstellen – ${knobText(knob, c.direction === 'mehr' ? TUNING.step : 1 / TUNING.step)}`
}

/** Her answer to one card. Accepting carries the change out; either way the card is closed. */
export async function decideChange(db: ClaudiaDB, messageId: Id, index: number, accept: boolean, now: number): Promise<void> {
  const repo = settingsRepo(db)
  await db.transaction('rw', db.settings, db.chat, async () => {
    // read inside the transaction: two quick taps on different cards must not overwrite each other
    const message = await db.chat.get(messageId)
    const change = message?.changes?.[index]
    if (!message || !change || change.state !== 'open') return
    if (accept && change.kind === 'note') {
      const notes = sanitizeNotes(await repo.get('claudiaNotes'))
      await repo.set('claudiaNotes', sanitizeNotes([...notes, { id: newId(), text: change.text, target: change.target, createdAt: now }]))
    }
    if (accept && change.kind === 'weight') await repo.set('tuning', applyStep(await repo.get('tuning'), change.knob as Knob, change.direction ?? 'standard'))
    if (accept && change.kind === 'reset') await db.settings.bulkDelete(['claudiaNotes', 'tuning'])
    const changes = message.changes!.map((c, i): ProposedChange => (i === index ? { ...c, state: accept ? 'accepted' : 'declined' } : c))
    await db.chat.update(messageId, { changes })
  })
}
