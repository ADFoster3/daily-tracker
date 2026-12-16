import { useState } from 'react'
import type { Meal } from '../../api/foods'
import { Field } from '../../components/Field'
import { MEALS, readAmount, type Amount } from '../../food'
import type { Food } from '../../nutrition'
import { AmountField } from './AmountField'

type Props = {
  food: Food
  start: Amount
  onAdd: (meal: Meal, quantity: number, unit: string) => void
  onCorrect: () => void
}

// Check the amount, then tap a meal. That tap also saves, so there is no separate Add button.
export function AddFood({ food, start, onAdd, onCorrect }: Props) {
  const [text, setText] = useState(String(start.quantity))
  const [unit, setUnit] = useState(start.unit)
  const [tried, setTried] = useState(false)
  const amount = readAmount(food, text, unit)

  function add(meal: Meal) {
    if (amount) onAdd(meal, amount.quantity, unit)
    else setTried(true)
  }

  return (
    <>
      <h3 className="food-name">{food.name}</h3>
      {food.brand && <p className="intro">{food.brand}</p>}
      {/* Nothing to submit, because the meal buttons do the saving. */}
      <form className="first" onSubmit={(event) => event.preventDefault()}>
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
        <Field label="Add to" group>
          <span className="side-by-side">
            {MEALS.map((meal) => (
              <button key={meal.id} type="button" className="primary" onClick={() => add(meal.id)}>{meal.name}</button>
            ))}
          </span>
        </Field>
      </form>
      <button type="button" className="link" onClick={onCorrect}>Correct this food</button>
    </>
  )
}
