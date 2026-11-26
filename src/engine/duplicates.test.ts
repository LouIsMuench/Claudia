import { describe, expect, test } from 'vitest'
import { nearDuplicates } from './duplicates'
import { hex, item } from './testItems'

// Phase 7.1: "Du hast schon fast das Gleiche" – same category, same pattern, main colour almost the same.

const navyTee = item('navy', 'tshirt', { colors: hex('#1b2a4a') })
const items = [
  navyTee,
  item('sky', 'tshirt', { colors: hex('#5fa8d3') }),
  item('navyJeans', 'jeans', { colors: hex('#1b2a4a') }),
  item('navyStripes', 'tshirt', { colors: hex('#1b2a4a'), pattern: 'gestreift' }),
  item('navyOld', 'tshirt', { colors: hex('#1b2a4a'), status: 'archived' }),
]

describe('nearDuplicates', () => {
  test('finds a piece of the same category, pattern and almost the same colour', () => {
    expect(nearDuplicates(item('new', 'tshirt', { colors: hex('#1e2d4f') }), items).map((i) => i.id)).toEqual(['navy'])
  })

  test('another shade of the same colour, another category, another pattern or an archived piece does not count', () => {
    const mediumBlue = item('new', 'tshirt', { colors: hex('#3b5b9a') })
    expect(nearDuplicates(mediumBlue, items)).toEqual([])
    expect(nearDuplicates(item('new', 'bluse', { colors: hex('#1b2a4a') }), items)).toEqual([])
    expect(nearDuplicates(item('new', 'tshirt', { colors: hex('#1b2a4a'), pattern: 'kariert' }), items)).toEqual([])
  })

  test('the piece itself is not its own duplicate', () => {
    expect(nearDuplicates(navyTee, items)).toEqual([])
  })
})
