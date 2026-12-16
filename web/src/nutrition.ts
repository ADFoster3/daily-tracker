export type Nutrition = { kcal: number; proteinG: number; fatG: number; carbsG: number }

// A food's numbers are for servingGrams grams, or for "one serving" if that is null.
export type Food = Nutrition & {
  id: string
  name: string
  brand: string | null
  servingGrams: number | null
  kcalEstimated: boolean
  portions: { name: string; grams: number }[]
  favorite: boolean
}

const GRAMS_PER_OZ = 28.349523125

// Computers hold decimals slightly off: 10.7 * 1.5 comes out as 16.049999999999997, which would
// round down. Tidying to 6 decimals first gives 16.05, which rounds up as it should.
const oneDecimal = (value: number) => Math.round(Number((value * 10).toFixed(6))) / 10

// How much one unit weighs, or null if this food can't be measured that way.
function gramsPer(food: Food, unit: string): number | null {
  if (unit === 'g') return 1
  if (unit === 'oz') return GRAMS_PER_OZ
  return food.portions.find((portion) => portion.name === unit)?.grams ?? null
}

// The calories and macros in an amount of a food, such as 2 "egg" or 150 "g".
// Returns null for a unit this food doesn't have.
export function nutritionFor(food: Food, quantity: number, unit: string): Nutrition | null {
  let servings = quantity
  if (unit !== 'serving') {
    const grams = gramsPer(food, unit)
    if (grams === null || food.servingGrams === null) return null
    servings = (quantity * grams) / food.servingGrams
  }
  return {
    kcal: oneDecimal(food.kcal * servings),
    proteinG: oneDecimal(food.proteinG * servings),
    fatG: oneDecimal(food.fatG * servings),
    carbsG: oneDecimal(food.carbsG * servings),
  }
}

export function totalNutrition(entries: Nutrition[]): Nutrition {
  const sum = (key: keyof Nutrition) => oneDecimal(entries.reduce((total, entry) => total + entry[key], 0))
  return { kcal: sum('kcal'), proteinG: sum('proteinG'), fatG: sum('fatG'), carbsG: sum('carbsG') }
}

// The usual rule of thumb: 4 calories per gram of protein or carbs, and 9 per gram of fat.
export function estimateKcal(proteinG: number, fatG: number, carbsG: number): number {
  return oneDecimal(proteinG * 4 + fatG * 9 + carbsG * 4)
}
