import type { WaterEntry } from './api/entries'
import { flOzToMl, mlToFlOzOneDecimal } from './units'

export const WATER_SIZES = [8, 12, 16, 24, 32] // fl oz

// A drink keeps one decimal, because a common bottle is 16.9 fl oz.
export function drinkFlOz(ml: number): number {
  return mlToFlOzOneDecimal(ml)
}

// Adds up the amounts as shown, so the total always matches the list. Adding millilitres would
// turn eight 8 fl oz glasses into 64.1, because each glass is rounded to a whole millilitre.
export function totalFlOz(entries: WaterEntry[]): number {
  const total = entries.reduce((sum, entry) => sum + drinkFlOz(entry.amountMl), 0)
  return Math.round(total * 10) / 10 // computers add decimals slightly off: 50.699999999999996
}

// Reads a typed amount and returns millilitres, or null if it isn't something the server accepts.
export function parseFlOz(text: string): number | null {
  const flOz = Number(text.trim().replace(',', '.')) // some keyboards offer a comma
  return flOz >= 1 && flOz <= 135 ? flOzToMl(flOz) : null
}
