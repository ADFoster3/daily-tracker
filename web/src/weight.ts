import type { WeightEntry } from './api/entries'
import { daysBetween } from './dates'
import { kgToLb, lbToKg } from './units'

// Reads a typed weight and returns kilograms, or null if it can't be right.
// The limits sit just inside the server's 20 to 400 kg. They also catch a missed decimal point,
// like 1805 for 180.5.
export function parseLb(text: string): number | null {
  const lb = Number(text.trim().replace(',', '.')) // some keyboards offer a comma
  return lb >= 45 && lb <= 880 ? lbToKg(lb) : null
}

// Compares the latest weight with the one from a week before it. People skip days, so it uses
// the nearest weight that is 7 to 14 days older, and says how many days that really was.
// Returns null if there isn't one. Expects the oldest weight first.
export function weeklyChange(weights: WeightEntry[]): { lb: number; days: number } | null {
  const latest = weights.at(-1)
  if (!latest) return null

  const earlier = weights.findLast((entry) => daysBetween(entry.date, latest.date) >= 7)
  if (!earlier) return null

  const days = daysBetween(earlier.date, latest.date)
  if (days > 14) return null

  // Subtracts the numbers as shown, so it matches what you'd work out yourself.
  const lb = kgToLb(latest.weightKg) - kgToLb(earlier.weightKg)
  return { lb: Math.round(lb * 10) / 10, days }
}

export function describeChange({ lb, days }: { lb: number; days: number }): string {
  if (lb === 0) return `No change in ${days} days`
  return `${lb < 0 ? 'Down' : 'Up'} ${Math.abs(lb)} lb in ${days} days`
}
