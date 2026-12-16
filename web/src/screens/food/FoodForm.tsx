import { useState, type FormEvent } from 'react'
import { Field } from '../../components/Field'
import { readFood, type FoodErrors, type FoodField } from '../../food'
import type { Food } from '../../nutrition'

type Props = { food: Food; isNew: boolean; onSave: (food: Food) => void }

// For typing in a food of your own, and for correcting any other food.
export function FoodForm({ food, isNew, onSave }: Props) {
  const [errors, setErrors] = useState<FoodErrors>({})

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const typed = (field: FoodField) => String(data.get(field) ?? '')
    const result = readFood(
      {
        name: typed('name'),
        kcal: typed('kcal'),
        proteinG: typed('proteinG'),
        fatG: typed('fatG'),
        carbsG: typed('carbsG'),
        servingGrams: typed('servingGrams'),
      },
      food,
    )
    if ('errors' in result) setErrors(result.errors)
    else onSave(result.food)
  }

  const numberInput = (field: Exclude<FoodField, 'name'>, value: number | null, placeholder?: string) => (
    <input
      name={field}
      inputMode="decimal"
      autoComplete="off"
      defaultValue={isNew ? '' : (value ?? '')}
      placeholder={placeholder}
    />
  )

  return (
    <form className="first" onSubmit={handleSave} noValidate>
      <Field label="Name" error={errors.name}>
        <input name="name" autoComplete="off" maxLength={300} defaultValue={food.name} data-focus={isNew || undefined} />
      </Field>
      <p className="intro">
        {food.servingGrams === null ? 'Numbers for one serving:' : `Numbers for ${food.servingGrams} g:`}
      </p>
      <Field label="Calories" hint="Leave blank to estimate from the numbers below." error={errors.kcal}>
        {/* An estimate shows in gray, so it's worked out again unless you type over it. */}
        {food.kcalEstimated ? numberInput('kcal', null, String(food.kcal)) : numberInput('kcal', food.kcal)}
      </Field>
      <div className="side-by-side">
        <Field label="Protein (g)" error={errors.proteinG}>{numberInput('proteinG', food.proteinG)}</Field>
        <Field label="Fat (g)" error={errors.fatG}>{numberInput('fatG', food.fatG)}</Field>
        <Field label="Carbs (g)" error={errors.carbsG}>{numberInput('carbsG', food.carbsG)}</Field>
        <Field label="Weight (g)" error={errors.servingGrams}>
          {numberInput('servingGrams', food.servingGrams, 'Optional')}
        </Field>
      </div>
      <p className="field-hint">
        Blank protein, fat or carbs count as 0. With a weight, you can also log this food in grams or ounces.
        {!isNew && ' Anything already logged keeps its numbers.'}
      </p>
      <button type="submit" className="primary">Save and continue</button>
    </form>
  )
}
