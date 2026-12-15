import { expect, test } from 'vitest'
import { buildGraph, nearestPoint, ticksFor } from './graph'
import { lbToKg } from './units'

const TODAY = '2026-12-15'
const entry = (date: string, lb: number) => ({ date, weightKg: lbToKg(lb) })
// One weight a day, ending today, all the same.
const daily = (count: number, lb = 180) =>
  Array.from({ length: count }, (_, i) =>
    entry(new Date(Date.parse(TODAY) - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10), lb))

test('a week: every weight in its place, older ones left out', () => {
  const graph = buildGraph([entry('2026-12-07', 190), entry('2026-12-08', 181), entry('2026-12-11', 180), entry(TODAY, 179.8)], 7, TODAY)!
  expect([graph.start, graph.end, graph.days]).toEqual(['2026-12-08', TODAY, 7])
  expect(graph.points.map((p) => [p.day, p.lb])).toEqual([[0, 181], [3, 180], [7, 179.8]])
  expect(graph.points[2].label).toBe('Dec 15, 2026')
})

test('nothing in the range gives no graph', () => {
  expect(buildGraph([], Infinity, TODAY)).toBeNull()
  expect(buildGraph([entry('2026-01-01', 180)], 30, TODAY)).toBeNull()
})

test('lifetime starts at the first weight, but is never narrower than a week', () => {
  expect(buildGraph([entry('2019-03-02', 200), entry(TODAY, 180)], Infinity, TODAY)!.start).toBe('2019-03-02')
  expect(buildGraph([entry(TODAY, 180)], Infinity, TODAY)!.start).toBe('2026-12-08')
})

test('a weight dated tomorrow still fits', () => {
  const graph = buildGraph([entry('2026-12-16', 180)], 7, TODAY)!
  expect(graph.points[0].day).toBe(graph.days)
})

test('long ranges are averaged only when there are too many weights to draw', () => {
  expect(buildGraph(daily(184), 183, TODAY)!.average).toBeNull()
  const year = buildGraph(daily(366), 365, TODAY)!
  expect([year.average, year.points.length]).toEqual(['week', 53])
  const five = buildGraph(daily(1827), 1826, TODAY)!
  expect([five.average, five.points.length]).toEqual(['month', 61])
  expect(five.points[60].label).toBe('December 2026 average')
  expect(buildGraph([entry('2022-01-01', 200), entry(TODAY, 180)], 1826, TODAY)!.average).toBeNull()
})

test('averages are correct', () => {
  const weights = daily(366).map((e, i) => ({ ...e, weightKg: lbToKg(i % 2 ? 181 : 179) }))
  const points = buildGraph(weights, 365, TODAY)!.points
  expect(points[0].lb).toBe(179.9) // four days at 179 and three at 181
})

test.each([
  [[180], [178, 179, 180, 181, 182]],
  [[179.8, 181], [178, 180, 182, 184]],
  [[170, 200], [170, 180, 190, 200]],
  [[176.4, 189.9], [175, 180, 185, 190]],
])('marks for %j', (values, ticks) => {
  expect(ticksFor(values)).toEqual(ticks)
})

test('marks always cover the data, at any size', () => {
  for (let low = 45; low < 880; low += 7.3) {
    for (const spread of [0, 0.5, 3, 12, 47, 180, 800]) {
      const ticks = ticksFor([low, low + spread])
      expect(ticks[0]).toBeLessThanOrEqual(low)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(low + spread)
      expect(ticks.length).toBeLessThanOrEqual(5)
    }
  }
})

test('finds the nearest point', () => {
  const points = [0, 3, 7].map((day) => ({ day, lb: 180, label: '' }))
  expect([-5, 1.4, 1.6, 100].map((day) => nearestPoint(points, day))).toEqual([0, 0, 1, 2])
})
