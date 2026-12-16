import type { FoodEntry, Meal } from './api/foods'
import type { ToLog } from './food'
import { nutritionFor, type Food } from './nutrition'
import { read, type Change } from './storage'
import { change } from './sync'

// What the entry sheets call. Each one updates the phone at once and lets sync.ts do the sending.

export function addWater(date: string, amountMl: number) {
  // The phone makes up the id, so the server can tell a resend from a second drink.
  const entry = { id: crypto.randomUUID(), date, amountMl, loggedAt: new Date().toISOString() }
  const { id, ...body } = entry
  change({ water: [...read().water, entry], lastWaterMl: amountMl }, { method: 'PUT', path: `/api/water/${id}`, body })
}

export function removeWater(id: string) {
  change({ water: read().water.filter((entry) => entry.id !== id) }, { method: 'DELETE', path: `/api/water/${id}` })
}

export function setWeight(date: string, weightKg: number) {
  const others = read().weights.filter((entry) => entry.date !== date)
  // Dates written year-first sort correctly as plain text.
  const weights = [...others, { date, weightKg }].sort((a, b) => a.date.localeCompare(b.date))
  change({ weights }, { method: 'PUT', path: `/api/weight/${date}`, body: { weightKg } })
}

export function removeWeight(date: string) {
  const weights = read().weights.filter((entry) => entry.date !== date)
  change({ weights }, { method: 'DELETE', path: `/api/weight/${date}` })
}

// Adds a food to this person's list, or replaces it. Marking a favorite and correcting a food
// both come through here. Entries already logged keep their numbers.
export function saveFood(food: Food) {
  change({ foods: withFood(food) }, sendFood(food))
}

// Logs one food, or a whole meal at once. Returns the new entries' ids, so they can be undone.
export function logFoods(date: string, items: ToLog[]): string[] {
  const now = Date.now()
  const entries: FoodEntry[] = items.map(({ meal, food, quantity, unit, numbers }, index) => ({
    id: crypto.randomUUID(),
    date,
    meal,
    foodId: food.id,
    quantity,
    unit,
    ...numbers,
    // A thousandth of a second apart, so a repeated meal keeps its order.
    loggedAt: new Date(now + index).toISOString(),
  }))

  // A food from the search joins the list the first time it's used.
  const { foods, foodEntries } = read()
  const newFoods = items.map((item) => item.food).filter((food) => !foods.some((known) => known.id === food.id))
  change(
    { foods: [...foods, ...newFoods], foodEntries: [...foodEntries, ...entries] },
    ...newFoods.map(sendFood),
    ...entries.map(sendEntry),
  )
  return entries.map((entry) => entry.id)
}

export function changeFoodEntry(id: string, changes: { meal?: Meal; quantity?: number; unit?: string }) {
  const { foods, foodEntries } = read()
  const old = foodEntries.find((entry) => entry.id === id)
  if (!old) return

  let entry = { ...old, ...changes }
  // A new amount needs new numbers. Only moving it to another meal keeps them as logged.
  if (entry.quantity !== old.quantity || entry.unit !== old.unit) {
    const food = foods.find((known) => known.id === entry.foodId)
    if (!food) return
    entry = { ...entry, ...numbersFor(food, entry.quantity, entry.unit) }
  }
  change({ foodEntries: foodEntries.map((other) => (other.id === id ? entry : other)) }, sendEntry(entry))
}

export function removeFoodEntries(ids: string[]) {
  const foodEntries = read().foodEntries.filter((entry) => !ids.includes(entry.id))
  change({ foodEntries }, ...ids.map((id) => ({ method: 'DELETE' as const, path: `/api/food-entries/${id}` })))
}

function withFood(food: Food): Food[] {
  return [...read().foods.filter((other) => other.id !== food.id), food]
}

function sendFood({ id, ...body }: Food): Omit<Change, 'id'> {
  return { method: 'PUT', path: `/api/foods/${id}`, body }
}

function sendEntry({ id, ...body }: FoodEntry): Omit<Change, 'id'> {
  return { method: 'PUT', path: `/api/food-entries/${id}`, body }
}

// The sheet only offers units the food has, so a missing one is a mistake in our code.
function numbersFor(food: Food, quantity: number, unit: string) {
  const numbers = nutritionFor(food, quantity, unit)
  if (!numbers) throw new Error(`${food.name} can't be measured in "${unit}"`)
  return numbers
}
