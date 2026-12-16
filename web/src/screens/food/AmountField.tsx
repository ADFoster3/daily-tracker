import { Field } from '../../components/Field'
import { describeMacros, unitsFor, usualQuantity } from '../../food'
import type { Food, Nutrition } from '../../nutrition'

type Props = {
  food: Food
  text: string
  unit: string
  numbers: Nutrition | null // null while the amount isn't usable
  showError: boolean
  onChange: (text: string, unit: string) => void
}

// How much of a food, and what that comes to. Used for adding and for changing.
export function AmountField({ food, text, unit, numbers, showError, onChange }: Props) {
  const units = unitsFor(food)
  // An old entry can use a unit the food has since lost.
  if (!units.includes(unit)) units.unshift(unit)

  const label = (name: string) => {
    const grams = food.portions.find((portion) => portion.name === name)?.grams
    return grams === undefined ? name : `${name} (${Math.round(grams)} g)`
  }

  return (
    <>
      <Field label="Amount" error={showError && !numbers ? 'That amount doesn’t work for this food.' : undefined} group>
        <span className="amount">
          <input
            aria-label="How many"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onFocus={(event) => event.target.select()} // so typing replaces the number
            onChange={(event) => onChange(event.target.value, unit)}
          />
          <select
            aria-label="Unit"
            value={unit}
            onChange={(event) => onChange(String(usualQuantity(event.target.value)), event.target.value)}
          >
            {units.map((name) => <option key={name} value={name}>{label(name)}</option>)}
          </select>
        </span>
      </Field>

      <p className="numbers" aria-live="polite">
        <strong>{numbers ? Math.round(numbers.kcal) : '–'} kcal{food.kcalEstimated && ' (estimate)'}</strong>
        {numbers && describeMacros(numbers)}
      </p>
    </>
  )
}
