import { useState } from 'react'
import type { FoodEntry } from '../../api/foods'
import { daysBetween, shortDate } from '../../dates'
import { describeAmount, lastMeal, latestPerFood, logAgain, mealName, MEALS, startingAmount, type ToLog } from '../../food'
import { nutritionFor, totalNutrition, type Food } from '../../nutrition'

type Props = {
  date: string
  foods: Food[]
  entries: FoodEntry[]
  onLog: (items: ToLog[], meal: FoodEntry['meal']) => void
  onPick: (food: Food) => void
}

const MOST_RECENTS = 6

// The one-tap ways to log: a whole meal again, a favorite, or something you had recently.
export function QuickLists({ date, foods, entries, onLog, onPick }: Props) {
  const latest = latestPerFood(entries)
  // The order is fixed while the sheet is open. Otherwise each tap would move that food to the
  // top, and the next tap could land on the wrong one.
  const [order] = useState(() => latest.map((entry) => entry.foodId))

  const findFood = (id: string) => foods.find((food) => food.id === id)
  const favorites = foods.filter((food) => food.favorite).sort((a, b) => a.name.localeCompare(b.name))
  const recents = order
    .map(findFood)
    .filter((food) => food !== undefined)
    .filter((food) => !food.favorite && latest.some((entry) => entry.foodId === food.id))
    .slice(0, MOST_RECENTS)

  const meals = MEALS.map(({ id, name }) => {
    const past = lastMeal(entries, id, date)
    const items = past.flatMap((entry) => {
      const food = findFood(entry.foodId)
      return food ? [logAgain(entry, food)] : []
    })
    return { id, name, items, date: past[0]?.date }
  }).filter((meal) => meal.items.length > 0)

  const groups = [
    { title: 'Favorites', list: favorites },
    { title: 'Recent', list: recents },
  ].filter((group) => group.list.length > 0)

  return (
    <>
      {meals.length > 0 && (
        <section>
          <h3 className="list-title">Repeat a meal</h3>
          <div className="side-by-side">
            {meals.map((meal) => (
              <button key={meal.id} type="button" className="repeat" onClick={() => onLog(meal.items, meal.id)}>
                <strong>{meal.name}</strong>
                <span>
                  {daysBetween(meal.date, date) === 1 ? 'Yesterday' : shortDate(meal.date)}
                  {` · ${Math.round(totalNutrition(meal.items.map((item) => item.numbers)).kcal)} kcal`}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {groups.map(({ title, list }) => (
        <section key={title}>
          <h3 className="list-title">{title}</h3>
          <ul className="food-list">
            {list.map((food) => {
              const last = latest.find((entry) => entry.foodId === food.id)
              return (
                <li key={food.id}>
                  {last
                    ? <QuickItem item={logAgain(last, food)} onLog={(item) => onLog([item], item.meal)} />
                    : <NeverLogged food={food} onPick={onPick} />}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}

// Logs the same amount to the same meal as last time.
function QuickItem({ item, onLog }: { item: ToLog; onLog: (item: ToLog) => void }) {
  return (
    <button type="button" className="food-item" onClick={() => onLog(item)}>
      <span>{item.food.name}</span>
      <span className="food-kcal">{Math.round(item.numbers.kcal)} kcal{item.food.kcalEstimated && ' est.'}</span>
      <span className="food-detail">{describeAmount(item)} · {mealName(item.meal)}</span>
    </button>
  )
}

// A favorite with no meal to go by, because it hasn't been logged in the last 30 days. Asks for one.
function NeverLogged({ food, onPick }: { food: Food; onPick: (food: Food) => void }) {
  const amount = startingAmount(food, [])
  const kcal = nutritionFor(food, amount.quantity, amount.unit)?.kcal ?? 0
  return (
    <button type="button" className="food-item" onClick={() => onPick(food)}>
      <span>{food.name}</span>
      <span className="food-kcal">{Math.round(kcal)} kcal{food.kcalEstimated && ' est.'}</span>
      <span className="food-detail">{describeAmount(amount)} · Pick a meal</span>
    </button>
  )
}
