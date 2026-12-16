import type { Food, Nutrition } from '../nutrition'
import { request } from './http'

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'

// The calories and macros are the ones worked out when it was logged. Correcting the food
// later doesn't change them.
export type FoodEntry = Nutrition & {
  id: string
  date: string
  meal: Meal
  foodId: string
  quantity: number
  unit: string // "g", "oz", "serving" or the name of one of the food's portions
  loggedAt: string
}

export function getFoods() {
  return request<Food[]>('GET', '/api/foods')
}

// Everything logged on or after a date, oldest first.
export function getFoodEntries(from: string) {
  return request<FoodEntry[]>('GET', `/api/food-entries?from=${from}`)
}

export type FoodSearch = { basic: Food[]; branded: Food[] }

// Asks our server, which asks USDA.
export function searchFoods(text: string) {
  return request<FoodSearch>('GET', `/api/foods/search?q=${encodeURIComponent(text)}`)
}

// Search results for basic foods come without portion sizes like "1 egg", and this fetches them.
// You're waiting for the answer, so it gives up after 8 seconds and the app offers grams instead.
export function getUsdaFood(id: string) {
  return request<Food>('GET', `/api/foods/usda/${id.replace('usda-', '')}`, undefined, 8_000)
}
