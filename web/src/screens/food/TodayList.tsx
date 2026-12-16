import type { FoodEntry } from '../../api/foods'
import { describeAmount, describeMacros, MEALS } from '../../food'
import { totalNutrition, type Food } from '../../nutrition'

type Props = { entries: FoodEntry[]; foods: Food[]; onPick: (entryId: string) => void }

// What you ate today, by meal. Meals with nothing in them are left out.
export function TodayList({ entries, foods, onPick }: Props) {
  if (entries.length === 0) return <p className="intro">Nothing logged today.</p>

  return MEALS.map((meal) => {
    const inMeal = entries.filter((entry) => entry.meal === meal.id)
    if (inMeal.length === 0) return null
    return (
      <section key={meal.id}>
        <h3 className="meal-title">
          {meal.name} <span>{Math.round(totalNutrition(inMeal).kcal)} kcal</span>
        </h3>
        <ul className="food-list">
          {inMeal.map((entry) => {
            const food = foods.find((known) => known.id === entry.foodId)
            return (
              <li key={entry.id}>
                <button type="button" className="food-item" onClick={() => onPick(entry.id)}>
                  <span>{food?.name ?? 'Food'}</span>
                  <span className="food-kcal">{Math.round(entry.kcal)} kcal{food?.kcalEstimated && ' est.'}</span>
                  <span className="food-detail">{describeAmount(entry)} · {describeMacros(entry)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    )
  })
}
