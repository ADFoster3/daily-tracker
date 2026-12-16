import { expect, test } from 'vitest'
import type { FoodEntry } from './api/foods'
import { describeAmount, lastMeal, latestPerFood, logAgain, matchesSearch, readAmount, readFood, startingAmount, unitsFor } from './food'
import type { Food } from './nutrition'

const egg: Food = {
  id: 'usda-1', name: 'Egg, whole, raw', brand: null, servingGrams: 100, kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7,
  kcalEstimated: false, portions: [{ name: 'egg', grams: 50 }], favorite: false,
}
const soup: Food = { ...egg, id: 'own-1', name: "Gran's soup", servingGrams: null, kcal: 210, portions: [] }
const ate = (quantity: number, unit: string) => ({ foodId: 'usda-1', quantity, unit }) as FoodEntry
const blank = { name: 'Chili', kcal: '', proteinG: '', fatG: '', carbsG: '', servingGrams: '' }

test('units: portions first, and servings only for your own foods', () => {
  expect(unitsFor(egg)).toEqual(['egg', 'g', 'oz'])
  expect(unitsFor(soup)).toEqual(['serving'])
  expect(unitsFor({ ...soup, servingGrams: 300 })).toEqual(['serving', 'g', 'oz'])
})

test("offers last time's amount, or one of the first unit", () => {
  expect(startingAmount(egg, [])).toEqual({ quantity: 1, unit: 'egg' })
  expect(startingAmount({ ...egg, portions: [] }, [])).toEqual({ quantity: 100, unit: 'g' })
  expect(startingAmount(egg, [ate(3, 'egg'), ate(2, 'egg')])).toEqual({ quantity: 2, unit: 'egg' })
  // The food no longer has that unit.
  expect(startingAmount(egg, [ate(2, 'cup')])).toEqual({ quantity: 1, unit: 'egg' })
})

const entry = (date: string, meal: string, foodId: string) => ({ date, meal, foodId }) as FoodEntry

test('recents: each food once, at its latest entry, newest first', () => {
  const entries = [
    entry('2026-12-13', 'breakfast', 'egg'),
    entry('2026-12-14', 'lunch', 'soup'),
    entry('2026-12-15', 'dinner', 'egg'),
  ]
  expect(latestPerFood(entries)).toEqual([entries[2], entries[1]])
  expect(latestPerFood([])).toEqual([])
})

test('repeating a meal uses the last day that had it, but never today', () => {
  const entries = [
    entry('2026-12-11', 'breakfast', 'toast'),
    entry('2026-12-12', 'breakfast', 'egg'),
    entry('2026-12-12', 'breakfast', 'coffee'),
    entry('2026-12-14', 'lunch', 'soup'),
    entry('2026-12-15', 'breakfast', 'banana'),
  ]
  expect(lastMeal(entries, 'breakfast', '2026-12-15').map((e) => e.foodId)).toEqual(['egg', 'coffee'])
  expect(lastMeal(entries, 'dinner', '2026-12-15')).toEqual([])
})

test('logging again uses corrected numbers, or the old ones if the unit is gone', () => {
  const old = { ...ate(2, 'egg'), meal: 'breakfast', kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7 } as FoodEntry
  const numbers = { kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7 }
  expect(logAgain(old, { ...egg, kcal: 150 })).toMatchObject({ meal: 'breakfast', quantity: 2, numbers: { kcal: 150 } })
  expect(logAgain(old, { ...egg, kcal: 150, portions: [] }).numbers).toEqual(numbers)
})

test('describes amounts', () => {
  expect(describeAmount({ quantity: 150, unit: 'g' })).toBe('150 g')
  expect(describeAmount({ quantity: 1, unit: 'serving' })).toBe('1 serving')
  expect(describeAmount({ quantity: 1.5, unit: 'serving' })).toBe('1.5 servings')
  expect(describeAmount({ quantity: 2, unit: 'egg' })).toBe('2 × egg')
})

test.each([
  ['egg', true], ['who EGG', true], ['raw, egg', true],
  ['gg', false], ['egg toast', false], [' ', false], ['"(', false],
])('searching your foods for "%s"', (text, found) => {
  expect(matchesSearch(egg, text)).toBe(found)
})

test('apostrophes are optional, straight or curly', () => {
  expect(['grans', "gran's", 'gran’s'].map((text) => matchesSearch(soup, text))).toEqual([true, true, true])
})

test('reads a typed amount', () => {
  expect(readAmount(egg, '2', 'egg')).toMatchObject({ quantity: 2, numbers: { kcal: 143 } })
  expect(readAmount(egg, '1,5', 'egg')?.quantity).toBe(1.5)
  // The database keeps two decimals, so the phone does too.
  expect(readAmount(egg, '0.333', 'egg')?.quantity).toBe(0.33)
})

test.each(['', '0', '-1', 'two', '0.001', '9999'])('refuses "%s" eggs', (text) => {
  expect(readAmount(egg, text, 'egg')).toBeNull()
})

test('typed calories are used as they are', () => {
  expect(readFood({ ...blank, kcal: '400', proteinG: '30' }, soup)).toEqual({
    food: { ...soup, name: 'Chili', kcal: 400, proteinG: 30, fatG: 0, carbsG: 0, kcalEstimated: false },
  })
  expect(readFood({ ...blank, kcal: '0' }, soup)).toMatchObject({ food: { kcal: 0, kcalEstimated: false } })
})

test('blank calories are worked out and marked as an estimate', () => {
  expect(readFood({ ...blank, proteinG: '30', fatG: '10', carbsG: '20' }, soup))
    .toMatchObject({ food: { kcal: 290, kcalEstimated: true } }) // 30×4 + 10×9 + 20×4
})

test('says what is wrong with a typed-in food', () => {
  const problems = (typed: object) => {
    const result = readFood({ ...blank, ...typed }, soup)
    return 'errors' in result ? Object.keys(result.errors) : []
  }
  expect(problems({})).toEqual(['kcal'])
  expect(problems({ name: ' ', kcal: '100' })).toEqual(['name'])
  expect(problems({ kcal: '100', fatG: 'x' })).toEqual(['fatG'])
  expect(problems({ fatG: 'x' })).toEqual(['fatG'])
  expect(problems({ kcal: '100', servingGrams: '0' })).toEqual(['servingGrams'])
  expect(problems({ fatG: '2000' })).toEqual(['kcal']) // 18,000 calories
})
