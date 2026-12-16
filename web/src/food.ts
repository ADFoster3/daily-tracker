import type { FoodEntry, Meal } from './api/foods'
import { estimateKcal, nutritionFor, type Food, type Nutrition } from './nutrition'

export const MEALS: { id: Meal; name: string }[] = [
  { id: 'breakfast', name: 'Breakfast' },
  { id: 'lunch', name: 'Lunch' },
  { id: 'dinner', name: 'Dinner' },
  { id: 'snack', name: 'Snack' },
]

export function mealName(meal: Meal): string {
  return MEALS.find(({ id }) => id === meal)!.name
}

export type Amount = { quantity: number; unit: string }

// The ways this food can be measured, most natural first.
export function unitsFor(food: Food): string[] {
  if (food.servingGrams === null) return ['serving'] // no weight, so nothing to convert from
  const portions = food.portions.map((portion) => portion.name)
  // USDA's "serving" is always 100 g, which nobody eats on purpose, so only your own foods offer it.
  return [...(food.id.startsWith('own-') ? ['serving'] : []), ...portions, 'g', 'oz']
}

// What the amount changes to when you pick another unit: 100 cups would be a lot.
export function usualQuantity(unit: string): number {
  if (unit === 'g') return 100
  return unit === 'oz' ? 4 : 1
}

// The same amount as last time, or one of the food's first unit. Expects the oldest entry first.
export function startingAmount(food: Food, entries: FoodEntry[]): Amount {
  const units = unitsFor(food)
  const last = entries.findLast((entry) => entry.foodId === food.id && units.includes(entry.unit))
  if (last) return { quantity: last.quantity, unit: last.unit }
  return { quantity: usualQuantity(units[0]), unit: units[0] }
}

// One thing to log, with its calories and macros worked out.
export type ToLog = Amount & { meal: Meal; food: Food; numbers: Nutrition }

// The same amount at the same meal as an earlier entry. Uses the food's numbers as they are now,
// in case you've corrected it. If the food has lost that unit since, the old numbers still hold.
export function logAgain({ meal, quantity, unit, kcal, proteinG, fatG, carbsG }: FoodEntry, food: Food): ToLog {
  const numbers = nutritionFor(food, quantity, unit) ?? { kcal, proteinG, fatG, carbsG }
  return { meal, food, quantity, unit, numbers }
}

// The latest entry of each food, newest first. Expects the oldest entry first.
export function latestPerFood(entries: FoodEntry[]): FoodEntry[] {
  const seen = new Set<string>()
  return entries.toReversed().filter(({ foodId }) => {
    const isFirst = !seen.has(foodId)
    seen.add(foodId)
    return isFirst
  })
}

// Everything from the last time you had this meal, before today. Skipped days don't matter.
export function lastMeal(entries: FoodEntry[], meal: Meal, today: string): FoodEntry[] {
  const earlier = entries.filter((entry) => entry.meal === meal && entry.date < today)
  const lastDate = earlier.at(-1)?.date
  return earlier.filter((entry) => entry.date === lastDate)
}

// "150 g", "1 serving" or "2 × egg".
export function describeAmount({ quantity, unit }: Amount): string {
  if (unit === 'g' || unit === 'oz') return `${quantity} ${unit}`
  if (unit === 'serving') return `${quantity} ${quantity === 1 ? 'serving' : 'servings'}`
  return `${quantity} × ${unit}`
}

export function describeMacros({ proteinG, fatG, carbsG }: Nutrition): string {
  return `Protein ${Math.round(proteinG)} g · Fat ${Math.round(fatG)} g · Carbs ${Math.round(carbsG)} g`
}

// True if every typed word starts a word in the food's name or brand, like "chick brea".
export function matchesSearch(food: Food, text: string): boolean {
  // Splits at anything that isn't a letter, a digit or %. The apostrophe goes first, so "Gran's" is one word.
  const split = (value: string) => value.toLowerCase().replace(/['’]/g, '').split(/[^\p{L}\p{N}%]+/u).filter(Boolean)
  const inFood = split(`${food.name} ${food.brand ?? ''}`)
  const typed = split(text)
  return typed.length > 0 && typed.every((word) => inFood.some((other) => other.startsWith(word)))
}

// Reads a typed number, or returns null if it isn't one from 0 to the limit.
// Keeps two decimals, the same as the database.
function parseNumber(text: string, most: number): number | null {
  const trimmed = text.trim().replace(',', '.') // some keyboards offer a comma
  const value = Math.round(Number(trimmed) * 100) / 100
  return trimmed !== '' && value >= 0 && value <= most ? value : null
}

// The most the server accepts.
const MOST_KCAL = 10_000
const MOST_MACRO_G = 2_000

// Works out a typed amount. Null if it isn't a usable number, or comes to more than anyone eats.
export function readAmount(food: Food, text: string, unit: string): { quantity: number; numbers: Nutrition } | null {
  const quantity = parseNumber(text, 10_000)
  const numbers = quantity ? nutritionFor(food, quantity, unit) : null
  if (!quantity || !numbers) return null
  const { kcal, proteinG, fatG, carbsG } = numbers
  return kcal <= MOST_KCAL && Math.max(proteinG, fatG, carbsG) <= MOST_MACRO_G ? { quantity, numbers } : null
}

export type FoodField = 'name' | 'kcal' | 'proteinG' | 'fatG' | 'carbsG' | 'servingGrams'
export type FoodErrors = Partial<Record<FoodField, string>>

// Turns the typed-in food form into a food, or says what is wrong with it. "base" supplies what
// the form doesn't ask for, such as the id.
export function readFood(typed: Record<FoodField, string>, base: Food): { food: Food } | { errors: FoodErrors } {
  const errors: FoodErrors = {}
  const read = (field: FoodField, most: number) => {
    if (typed[field].trim() === '') return null
    const value = parseNumber(typed[field], most)
    if (value === null) errors[field] = `Enter a number from 0 to ${most.toLocaleString('en-US')}.`
    return value
  }

  const name = typed.name.trim()
  if (name === '' || name.length > 300) errors.name = 'Give the food a name.'
  const proteinG = read('proteinG', MOST_MACRO_G) ?? 0
  const fatG = read('fatG', MOST_MACRO_G) ?? 0
  const carbsG = read('carbsG', MOST_MACRO_G) ?? 0
  const servingGrams = read('servingGrams', 5_000)
  if (servingGrams === 0) errors.servingGrams = 'Enter a weight above 0, or leave it blank.'

  const typedKcal = read('kcal', MOST_KCAL)
  const kcal = typedKcal ?? estimateKcal(proteinG, fatG, carbsG)
  if (kcal > MOST_KCAL) errors.kcal = 'That comes to more than 10,000 calories.'
  // Blank everywhere is probably a slip. If another number is wrong, its own message is enough.
  if (typed.kcal.trim() === '' && kcal === 0 && Object.keys(errors).length === 0)
    errors.kcal = 'Enter the calories, or the protein, fat and carbs.'

  if (Object.keys(errors).length > 0) return { errors }
  return { food: { ...base, name, proteinG, fatG, carbsG, servingGrams, kcal, kcalEstimated: typedKcal === null } }
}
