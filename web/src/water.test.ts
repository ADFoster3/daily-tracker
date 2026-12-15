import { expect, test } from 'vitest'
import { flOzToMl } from './units'
import { drinkFlOz, parseFlOz, totalFlOz, WATER_SIZES } from './water'

const drinks = (...flOz: number[]) =>
  flOz.map((size, i) => ({ id: String(i), date: '2026-12-15', amountMl: flOzToMl(size), loggedAt: '' }))

test.each([...WATER_SIZES, 16.9])('a %d fl oz drink reads back the same', (size) => {
  expect(drinkFlOz(flOzToMl(size))).toBe(size)
})

test('totals match the amounts listed', () => {
  expect(totalFlOz([])).toBe(0)
  expect(totalFlOz(drinks(8, 8, 8, 8, 8, 8, 8, 8))).toBe(64)
  expect(totalFlOz(drinks(16.9, 16.9, 16.9))).toBe(50.7)
})

test.each([
  ['20', 591],
  [' 16.9 ', 500],
  ['16,9', 500],
  ['135', 3992],
  ['', null],
  ['0', null],
  ['-8', null],
  ['136', null],
  ['a lot', null],
])('typing "%s" gives %s ml', (text, ml) => {
  expect(parseFlOz(text)).toBe(ml)
})
