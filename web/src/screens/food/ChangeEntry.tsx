import { useState, type FormEvent } from 'react'
import type { FoodEntry } from '../../api/foods'
import { Field } from '../../components/Field'
import { changeFoodEntry, removeFoodEntries } from '../../entries'
import { MEALS, readAmount } from '../../food'
import type { Food } from '../../nutrition'
import { AmountField } from './AmountField'
import { FoodTitle } from './FoodTitle'

type Props = { entry: FoodEntry; food: Food | undefined; onDone: () => void }

export function ChangeEntry({ entry, food, onDone }: Props) {
  const [meal, setMeal] = useState(entry.meal)
  const [text, setText] = useState(String(entry.quantity))
  const [unit, setUnit] = useState(entry.unit)
  const [tried, setTried] = useState(false)

  // Until the amount changes, the entry keeps the numbers it was logged with.
  const isSameAmount = text === String(entry.quantity) && unit === entry.unit
  const changed = food && !isSameAmount ? readAmount(food, text, unit) : null
  const amount = isSameAmount ? { quantity: entry.quantity, numbers: entry } : changed

  function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!amount) {
      setTried(true)
      return
    }
    changeFoodEntry(entry.id, { meal, quantity: amount.quantity, unit })
    onDone()
  }

  return (
    <>
      {food && <FoodTitle food={food} />}
      <form className="first" onSubmit={handleSave} noValidate>
        {food && (
          <AmountField
            food={food}
            text={text}
            unit={unit}
            numbers={amount?.numbers ?? null}
            showError={tried}
            onChange={(newText, newUnit) => {
              setText(newText)
              setUnit(newUnit)
            }}
          />
        )}
        <Field label="Meal" group>
          <span className="side-by-side">
            {MEALS.map(({ id, name }) => (
              <label key={id} className="choice">
                <input type="radio" name="meal" checked={meal === id} onChange={() => setMeal(id)} />
                {name}
              </label>
            ))}
          </span>
        </Field>
        <button type="submit" className="primary">Save</button>
      </form>
      <button
        type="button"
        className="delete"
        onClick={() => {
          removeFoodEntries([entry.id])
          onDone()
        }}
      >
        Delete
      </button>
    </>
  )
}
