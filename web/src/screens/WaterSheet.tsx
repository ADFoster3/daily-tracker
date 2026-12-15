import { useState, type FormEvent } from 'react'
import type { WaterEntry } from '../api/entries'
import { Field } from '../components/Field'
import { Sheet } from '../components/Sheet'
import { addWater, removeWater } from '../entries'
import { flOzToMl } from '../units'
import { drinkFlOz, parseFlOz, WATER_SIZES } from '../water'

type Props = { date: string; entries: WaterEntry[]; onClose: () => void }

const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

export function WaterSheet({ date, entries, onClose }: Props) {
  const [error, setError] = useState<string>()

  // Adding closes the sheet, so any listed size takes two taps from the home screen.
  function add(amountMl: number) {
    addWater(date, amountMl)
    onClose()
  }

  function handleCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountMl = parseFlOz(String(new FormData(event.currentTarget).get('amount')))
    if (amountMl === null) setError('Enter an amount between 1 and 135 fl oz.')
    else add(amountMl)
  }

  return (
    <Sheet title="Water" onClose={onClose}>
      <div className="sizes">
        {WATER_SIZES.map((size) => (
          <button key={size} type="button" className="size" onClick={() => add(flOzToMl(size))}>
            <strong>{size}</strong> fl oz
          </button>
        ))}
      </div>

      <form onSubmit={handleCustom} noValidate>
        <Field label="Another amount (fl oz)" error={error}>
          <span className="input-and-button">
            <input name="amount" inputMode="decimal" autoComplete="off" />
            <button type="submit" className="primary">Add</button>
          </span>
        </Field>
      </form>

      <h3 className="list-title">Today</h3>
      {entries.length === 0 ? (
        <p className="intro">Nothing yet.</p>
      ) : (
        <ul className="entries">
          {entries.map((entry) => {
            const amount = `${drinkFlOz(entry.amountMl)} fl oz`
            const time = timeFormat.format(new Date(entry.loggedAt))
            return (
              <li key={entry.id}>
                <span>{amount}</span>
                <span className="entry-time">{time}</span>
                <button type="button" aria-label={`Delete ${amount} from ${time}`} onClick={() => removeWater(entry.id)}>
                  Delete
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}
