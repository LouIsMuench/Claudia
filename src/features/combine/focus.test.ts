import { expect, test } from 'vitest'
import { item } from '../../engine/testItems'
import { focusRow } from './focus'

test('every piece an outfit can hold knows its row', () => {
  expect(focusRow(item('a', 'tshirt'))).toBe('top')
  expect(focusRow(item('b', 'jeans'))).toBe('bottom')
  expect(focusRow(item('c', 'kleid'))).toBe('onepiece')
  expect(focusRow(item('d', 'sneaker'))).toBe('shoes')
  expect(focusRow(item('e', 'blazer'))).toBe('layer')
})

test('a zip hoodie is a top and a layer; it goes in the layer row', () => {
  expect(focusRow(item('f', 'sweatjacke'))).toBe('layer')
})

test('jackets and accessories have no row, so the item detail offers no button', () => {
  expect(focusRow(item('g', 'mantel'))).toBeUndefined()
  expect(focusRow(item('h', 'guertel'))).toBeUndefined()
  expect(focusRow(item('i', 'tasche'))).toBeUndefined()
})
