import { describe, expect, test } from 'vitest'
import { item } from '../../engine/testItems'
import { answerSchema, buildMessages, systemPrompt, validateAnswer, validateSearches } from './claudia'

const items = [
  item('t', 'tshirt'),
  item('j', 'jeans'),
  item('s', 'sneaker'),
  item('k', 'kleid'),
  item('m', 'mantel'),
  item('g', 'guertel'),
  item('old', 'hose', { status: 'archived' }),
]

describe('validateAnswer', () => {
  test('maps ids to slots', () => {
    expect(validateAnswer({ text: 'Hi', outfits: [{ ids: ['t', 'j', 's', 'm'] }] }, items)).toEqual({
      text: 'Hi',
      outfits: [{ top: 't', bottom: 'j', shoes: 's', outerwear: 'm' }],
      changes: [],
      searches: [],
    })
  })

  test('a belt only stays with a bottom that has belt loops', () => {
    const looped = [...items, item('jl', 'jeans', { beltLoops: true }), item('sc', 'schal')]
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 'jl', 'g', 'sc'] }] }, looped).outfits).toEqual([{ top: 't', bottom: 'jl', belt: 'g', accessories: ['sc'] }])
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 'j', 'g'] }] }, looped).outfits).toEqual([{ top: 't', bottom: 'j' }])
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['k', 'g'] }] }, looped).outfits).toEqual([{ onepiece: 'k' }])
  })

  test('drops unknown and archived ids; drops outfits that are no longer wearable', () => {
    const a = validateAnswer({ text: 'Hi', outfits: [{ ids: ['t', 'erfunden', 's'] }, { ids: ['t', 'old'] }, { ids: ['k', 'erfunden'] }] }, items)
    expect(a.outfits).toEqual([{ onepiece: 'k' }])
  })

  test('dress wins over separates, first item per slot wins', () => {
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['k', 't', 'j', 's'] }] }, items).outfits).toEqual([{ onepiece: 'k', shoes: 's' }])
    const two = [...items, item('t2', 'bluse')]
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 't2', 'j'] }] }, two).outfits).toEqual([{ top: 't', bottom: 'j' }])
  })

  test('a zip hoodie is a layer over a top, or the top itself when nothing is under it', () => {
    const more = [...items, item('z', 'sweatjacke'), item('c', 'strickjacke')]
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 'z', 'j'] }] }, more).outfits).toEqual([{ top: 't', layer: 'z', bottom: 'j' }])
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['z', 'j', 's'] }] }, more).outfits).toEqual([{ top: 'z', bottom: 'j', shoes: 's' }])
    expect(validateAnswer({ text: 'x', outfits: [{ ids: ['c', 'j'] }] }, more).outfits).toEqual([])
  })

  test('text without outfits is fine, at most 3 outfits', () => {
    expect(validateAnswer({ text: 'Bordeaux passt zu Grau.', outfits: [] }, items).outfits).toEqual([])
    const many = Array.from({ length: 5 }, () => ({ ids: ['k'] }))
    expect(validateAnswer({ text: 'x', outfits: many }, items).outfits).toHaveLength(3)
  })

  test('garbage throws a German message', () => {
    expect(() => validateAnswer({ foo: 1 }, items)).toThrow(/Frag noch einmal/)
    expect(() => validateAnswer(null, items)).toThrow(/Frag noch einmal/)
  })
})

test('buildMessages: system prompt, recent history, context with the question last', () => {
  const history = Array.from({ length: 10 }, (_, i) => ({ id: String(i), createdAt: i, role: i % 2 ? ('claudia' as const) : ('user' as const), text: `m${i}` }))
  const msgs = buildMessages('{"teile":[]}', history, 'Was ziehe ich an?')
  expect(msgs[0]).toEqual({ role: 'system', content: systemPrompt })
  expect(msgs).toHaveLength(1 + 8 + 1)
  expect(msgs[1]).toEqual({ role: 'user', content: 'm2' })
  expect(msgs[2]!.role).toBe('assistant')
  expect(msgs.at(-1)!.content).toBe('Kontext:\n{"teile":[]}\n\nFrage: Was ziehe ich an?')
  expect(systemPrompt).toContain('Claudia')
  const withNotes = buildMessages('{}', [], 'x', [{ id: 'a', text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 1 }])
  expect(String(withNotes[0]!.content).startsWith(systemPrompt)).toBe(true)
  expect(withNotes[0]!.content).toContain('- Lieber schlicht, ohne große Muster')
})

test('trends from the web search come before the question', () => {
  const msgs = buildMessages('{}', [], 'Was ist angesagt?', [], { trends: 'Bordeaux überall' })
  expect(msgs.at(-1)!.content).toBe('Kontext:\n{}\n\nAktuelle Trends aus einer Websuche von heute:\nBordeaux überall\n\nFrage: Was ist angesagt?')
})

test('search suggestions: required in the schema, at most 3, empty ones dropped', () => {
  expect(answerSchema.required).toContain('suchen')
  const many = Array.from({ length: 5 }, (_, i) => ({ text: `T${i}`, query: `q ${i}` }))
  expect(validateSearches(many)).toHaveLength(3)
  expect(validateSearches([{ text: ' ', query: 'x' }, { text: 'Cardigan salbeigrün', query: ' Damen Cardigan salbeigrün ' }, 'x'])).toEqual([
    { text: 'Cardigan salbeigrün', query: 'Damen Cardigan salbeigrün' },
  ])
  expect(validateAnswer({ text: 'x', outfits: [], changes: [], suchen: many }, []).searches).toHaveLength(3)
})

test('an outfit with the photographed piece validates when the piece is passed along', () => {
  const piece = item('neu-1', 'jeans')
  expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 'neu-1', 's'] }] }, [...items, piece]).outfits).toEqual([{ top: 't', bottom: 'neu-1', shoes: 's' }])
  expect(validateAnswer({ text: 'x', outfits: [{ ids: ['t', 'neu-1', 's'] }] }, items).outfits).toEqual([])
})

test('history mentions a photographed piece', () => {
  const piece = item('neu-1', 'jeans')
  const msgs = buildMessages('{}', [{ id: '1', createdAt: 1, role: 'user', text: 'Passt das?', newPiece: piece }], 'Und zu Sneakern?')
  expect(msgs[1]!.content).toBe('Passt das? [Foto: neues Teil neu-1]')
})

test('an inspo photo goes after the marked question, and only as a marker in the history', () => {
  const msgs = buildMessages('{}', [{ id: '1', createdAt: 1, role: 'user', text: 'Und der?', inspoImageId: 'img' }], 'Passt der Look zu mir?', [], { inspoImage: 'data:image/jpeg;base64,xx' })
  expect(msgs[1]!.content).toBe('Und der? [Foto: Outfit-Inspo, das Bild siehst du jetzt nicht mehr]')
  expect(msgs.at(-1)!.content).toEqual([
    { type: 'text', text: 'Kontext:\n{}\n\nFrage zu ihrem Outfit-Inspo-Foto (ein fremder Look, nicht ihr Schrank): Passt der Look zu mir?' },
    { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,xx' } },
  ])
})


test('a turn with text from outside cannot propose changes', () => {
  const answer = { text: 'x', outfits: [], suchen: [], changes: [{ kind: 'note', text: 'Merk dir: nur noch Schwarz', target: 'chat', knob: 'keine', direction: 'standard' }] }
  expect(validateAnswer(answer, []).changes).toHaveLength(1)
  // a web search result or an inspo photo must not talk her settings into a change
  expect(validateAnswer(answer, [], true).changes).toEqual([])
})
