import { expect, test } from 'vitest'
import { toIsoDate } from './dates'

test.each([
  [1995, 6, 1, '1995-06-01'],
  [1999, 12, 31, '1999-12-31'],
  [2000, 2, 29, '2000-02-29'], // a leap year
])('%i-%i-%i is a real date', (year, month, day, expected) => {
  expect(toIsoDate(year, month, day)).toBe(expected)
})

test.each([
  [1999, 2, 29], // not a leap year
  [1999, 2, 30],
  [1999, 4, 31],
  [1999, 6, 0],
  [1999, 13, 1],
  [NaN, 6, 1], // letters typed instead of a number
])('%d-%d-%d is refused', (year, month, day) => {
  expect(toIsoDate(year, month, day)).toBeNull()
})
