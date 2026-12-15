import { useState, type FormEvent } from 'react'
import type { WeightEntry } from '../api/entries'
import { Field } from '../components/Field'
import { Sheet } from '../components/Sheet'
import { WeightGraph } from '../components/WeightGraph'
import { removeWeight, setWeight } from '../entries'
import { kgToLb } from '../units'
import { parseLb } from '../weight'

type Props = { date: string; weights: WeightEntry[]; onClose: () => void }

export function WeightSheet({ date, weights, onClose }: Props) {
  const [error, setError] = useState<string>()
  const latest = weights.at(-1)
  const today = weights.find((entry) => entry.date === date)

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const weightKg = parseLb(String(new FormData(event.currentTarget).get('weight')))
    if (weightKg === null) {
      setError('Enter a weight between 45 and 880 lb.')
      return
    }
    setWeight(date, weightKg)
    onClose()
  }

  return (
    <Sheet title="Weight" onClose={onClose}>
      <form className="first" onSubmit={handleSave} noValidate>
        <Field label={today ? "Change today's weight (lb)" : "Today's weight (lb)"} error={error}>
          <span className="input-and-button">
            {/* The last weight shows in gray as a guide. data-focus: see Sheet. */}
            <input
              name="weight"
              inputMode="decimal"
              autoComplete="off"
              placeholder={latest && String(kgToLb(latest.weightKg))}
              data-focus
            />
            <button type="submit" className="primary">Save</button>
          </span>
        </Field>
      </form>

      {today && (
        <ul className="entries">
          <li>
            <span>{kgToLb(today.weightKg)} lb</span>
            <span className="entry-time">Today</span>
            <button type="button" aria-label="Delete today's weight" onClick={() => removeWeight(date)}>Delete</button>
          </li>
        </ul>
      )}

      {weights.length > 0 && <WeightGraph weights={weights} today={date} />}
    </Sheet>
  )
}
