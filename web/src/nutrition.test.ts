import { expect, test } from 'vitest'
import { nutritionFor, totalNutrition, type Food } from './nutrition'

// USDA's numbers for 100 g of egg white, where one egg's white weighs 34 g.
const eggWhite: Food = {
  id: 'usda-747997', name: 'Egg white', brand: null, servingGrams: 100, kcal: 55, proteinG: 10.7, fatG: 0, carbsG: 2.36,
  kcalEstimated: false, portions: [{ name: 'egg', grams: 34 }], favorite: false,
}
const ownSoup: Food = { ...eggWhite, id: 'own-1', name: 'Soup', servingGrams: null, kcal: 210, proteinG: 12, fatG: 7, carbsG: 25, portions: [] }

test('amounts by portion, gram and ounce', () => {
  expect(nutritionFor(eggWhite, 2, 'egg')).toEqual({ kcal: 37.4, proteinG: 7.3, fatG: 0, carbsG: 1.6 })
  expect(nutritionFor(eggWhite, 150, 'g')).toEqual({ kcal: 82.5, proteinG: 16.1, fatG: 0, carbsG: 3.5 })
  expect(nutritionFor(eggWhite, 4, 'oz')!.kcal).toBe(62.4)
})

test('a food without a weight can only be measured in servings', () => {
  expect(nutritionFor(ownSoup, 1.5, 'serving')).toEqual({ kcal: 315, proteinG: 18, fatG: 10.5, carbsG: 37.5 })
  expect(nutritionFor(ownSoup, 100, 'g')).toBeNull()
})

test('a unit the food does not have gives nothing, not a wrong number', () => {
  expect(nutritionFor(eggWhite, 1, 'cup')).toBeNull()
})

test('totals', () => {
  expect(totalNutrition([])).toEqual({ kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 })
  const bite = { kcal: 0.1, proteinG: 0.2, fatG: 1.1, carbsG: 10 }
  expect(totalNutrition([bite, bite, bite])).toEqual({ kcal: 0.3, proteinG: 0.6, fatG: 3.3, carbsG: 30 })
})
