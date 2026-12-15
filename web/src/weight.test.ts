import { expect, test } from 'vitest'
import { kgToLb, lbToKg } from './units'
import { describeChange, parseLb, weeklyChange } from './weight'

const log = (...entries: [string, number][]) => entries.map(([date, lb]) => ({ date, weightKg: lbToKg(lb) }))

test('180 lb is 81.65 kg', () => {
  expect(lbToKg(180)).toBe(81.65)
})

test('every weight from 45 to 880 lb, by tenths, comes back unchanged', () => {
  for (let tenths = 450; tenths <= 8800; tenths++) {
    expect(kgToLb(lbToKg(tenths / 10))).toBe(tenths / 10)
  }
})

test.each([
  ['180.5', 81.87],
  [' 180,5 ', 81.87],
  ['45', 20.41],
  ['880', 399.16],
  ['44.9', null],
  ['1805', null],
  ['', null],
  ['heavy', null],
])('typing "%s" gives %s kg', (text, kg) => {
  expect(parseLb(text)).toBe(kg)
})

test('the change compares with a week earlier, not the day before', () => {
  expect(weeklyChange(log(['2026-12-08', 181.7], ['2026-12-14', 179], ['2026-12-15', 180.5]))).toEqual({ lb: -1.2, days: 7 })
})

test('with days skipped, it uses the nearest older weight and the real number of days', () => {
  expect(weeklyChange(log(['2026-12-01', 170], ['2026-12-05', 180], ['2026-12-10', 190], ['2026-12-15', 181]))).toEqual({ lb: 1, days: 10 })
})

test('no change is shown without a weight from 7 to 14 days before', () => {
  expect(weeklyChange([])).toBeNull()
  expect(weeklyChange(log(['2026-12-15', 180]))).toBeNull()
  expect(weeklyChange(log(['2026-12-09', 181], ['2026-12-15', 180]))).toBeNull()
  expect(weeklyChange(log(['2026-11-30', 190], ['2026-12-15', 180]))).toBeNull()
})

test('changes in words', () => {
  expect(describeChange({ lb: -1.2, days: 7 })).toBe('Down 1.2 lb in 7 days')
  expect(describeChange({ lb: 0.5, days: 9 })).toBe('Up 0.5 lb in 9 days')
  expect(describeChange({ lb: 0, days: 7 })).toBe('No change in 7 days')
})
