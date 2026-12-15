import type { WeightEntry } from './api/entries'
import { daysBetween } from './dates'
import { kgToLb } from './units'

export const RANGES = [
  { label: '7D', name: '7 days', days: 7 },
  { label: '30D', name: '30 days', days: 30 },
  { label: '6M', name: '6 months', days: 183 },
  { label: '1Y', name: '1 year', days: 365 },
  { label: '5Y', name: '5 years', days: 1826 },
  { label: 'All', name: 'Lifetime', days: Infinity },
]

// One point on the line: how many days after the graph's left edge, and the weight.
export type Point = { day: number; lb: number; label: string }

export type Graph = {
  start: string
  end: string
  days: number // the graph's width, in days
  points: Point[]
  ticks: number[] // the weights marked up the side, lowest first
  average: 'week' | 'month' | null
}

const DAY_MS = 86_400_000
const MAX_POINTS = 200 // about as many as fit across a phone
const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

// Works out everything the drawing needs. Returns null if the range has no weights.
// Expects the oldest weight first.
export function buildGraph(weights: WeightEntry[], rangeDays: number, today: string): Graph | null {
  const inRange = weights.filter((entry) => daysBetween(entry.date, today) <= rangeDays)
  if (inRange.length === 0) return null

  // Lifetime starts at the first weight, but always shows at least a week.
  const first = inRange[0].date
  const start = Number.isFinite(rangeDays) ? addDays(today, -rangeDays) : daysBetween(first, today) < 7 ? addDays(today, -7) : first
  // After flying west, the last weight can be dated "tomorrow".
  const last = inRange[inRange.length - 1].date
  const end = last > today ? last : today
  const days = daysBetween(start, end)

  // Years of daily weights would be a solid smear, so those are averaged.
  const average = inRange.length <= MAX_POINTS ? null : days <= 800 ? 'week' : 'month'
  const points = average ? averaged(inRange, start, average) : inRange.map((entry) => ({
    day: daysBetween(start, entry.date),
    lb: kgToLb(entry.weightKg),
    label: dayFormat.format(Date.parse(entry.date)),
  }))

  return { start, end, days, points, ticks: ticksFor(points.map((point) => point.lb)), average }
}

function averaged(entries: WeightEntry[], start: string, by: 'week' | 'month'): Point[] {
  const groups = new Map<string, WeightEntry[]>()
  for (const entry of entries) {
    const key = by === 'month'
      ? entry.date.slice(0, 7) // "2026-12"
      : addDays(start, Math.floor(daysBetween(start, entry.date) / 7) * 7) // the week's first day
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }

  const mean = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length
  return [...groups].map(([key, group]) => ({
    day: mean(group.map((entry) => daysBetween(start, entry.date))),
    lb: Math.round(mean(group.map((entry) => kgToLb(entry.weightKg))) * 10) / 10,
    label: by === 'month' ? `${monthFormat.format(Date.parse(key))} average` : `Week of ${dayFormat.format(Date.parse(key))}, average`,
  }))
}

// Round numbers that cover every weight. They span at least 4 lb, so a normal day-to-day wobble
// doesn't look like a cliff.
export function ticksFor(values: number[]): number[] {
  let low = Math.min(...values)
  let high = Math.max(...values)
  const missing = 4 - (high - low)
  if (missing > 0) {
    low -= missing / 2
    high += missing / 2
  }
  // The smallest step that needs at most 4 gaps.
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((size) => Math.ceil(high / size) - Math.floor(low / size) <= 4)!
  const ticks = []
  for (let tick = Math.floor(low / step) * step; tick < high + step; tick += step) ticks.push(tick)
  return ticks
}

// The point closest to a place along the bottom, so a finger only has to be near it.
export function nearestPoint(points: Point[], day: number): number {
  let best = 0
  points.forEach((point, index) => {
    if (Math.abs(point.day - day) < Math.abs(points[best].day - day)) best = index
  })
  return best
}
