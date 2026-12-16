import { expect, test } from 'vitest'
import { daysBefore, daysBetween, shortDate, todayIso, toIsoDate } from './dates'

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

test('today follows the local clock, up to the last minute of the day', () => {
  expect(todayIso(new Date(2026, 11, 15, 23, 59))).toBe('2026-12-15')
  expect(todayIso(new Date(2026, 11, 16, 0, 0))).toBe('2026-12-16')
})

test('counts days across months, years and clock changes', () => {
  expect(daysBetween('2026-12-08', '2026-12-15')).toBe(7)
  expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2)
})

test('goes back across months, years and clock changes', () => {
  expect(daysBefore('2026-12-30', 29)).toBe('2026-12-01')
  expect(daysBefore('2027-01-01', 1)).toBe('2026-12-31')
  expect(daysBefore('2027-03-15', 2)).toBe('2027-03-13')
})

test('short dates keep the same day in every time zone', () => {
  expect(shortDate('2026-12-01')).toBe('Dec 1')
})
