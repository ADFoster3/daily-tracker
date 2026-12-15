import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { saveProfile, type Profile } from '../api/profile'
import { Field } from '../components/Field'
import { toIsoDate } from '../dates'
import { feetInchesToCm, flOzToMl } from '../units'

type Props = { onSaved: (profile: Profile) => void }

// The server decides what is allowed and names the fields that need fixing.
// Its own messages are in cm and ml, so these say the same thing in US units.
const messages: Record<string, string> = {
  heightCm: 'Choose a height between 3 ft 4 in and 8 ft 2 in.',
  birthDate: 'Enter a real date, with all four digits of the year. You need to be 13 or older.',
  sex: 'Choose one.',
  waterGoalMl: 'Enter a goal between 17 and 270 fl oz.',
  proteinGoalG: 'Enter a goal between 20 and 400 g.',
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function Setup({ onSaved }: Props) {
  const [busy, setBusy] = useState(false)
  const [badFields, setBadFields] = useState<string[]>([])
  const [failed, setFailed] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const feet = readNumber(form, 'feet')
    const inches = readNumber(form, 'inches')
    const month = readNumber(form, 'month')
    const day = readNumber(form, 'day')
    const year = readNumber(form, 'year')
    const water = readNumber(form, 'water')

    setBusy(true)
    setBadFields([])
    setFailed(false)
    try {
      const profile = await saveProfile({
        heightCm: feet === null || inches === null ? null : feetInchesToCm(feet, inches),
        birthDate: year === null || month === null || day === null ? null : toIsoDate(year, month, day),
        sex: readText(form, 'sex') as Profile['sex'] | null,
        waterGoalMl: water === null ? null : flOzToMl(water),
        proteinGoalG: readNumber(form, 'protein'),
        units: 'us',
      })
      onSaved(profile)
    } catch (error) {
      const fields = error instanceof ApiError ? Object.keys(error.errors) : []
      setBadFields(fields)
      setFailed(fields.length === 0)
      setBusy(false)
    }
  }

  const errorFor = (field: string) => (badFields.includes(field) ? messages[field] : undefined)

  return (
    <main className="screen">
      <h1>Set up your day</h1>
      <p className="intro">You only do this once. These numbers set your daily goals and calorie estimates.</p>

      {/* noValidate: we show our own messages instead of the browser's pop-ups. */}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Height" group error={errorFor('heightCm')}>
          <div className="side-by-side">
            <select name="feet" aria-label="Feet" defaultValue="">
              <option value="" disabled>Feet</option>
              {[3, 4, 5, 6, 7, 8].map((feet) => <option key={feet} value={feet}>{feet} ft</option>)}
            </select>
            <select name="inches" aria-label="Inches" defaultValue="">
              <option value="" disabled>Inches</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((inches) => (
                <option key={inches} value={inches}>{inches} in</option>
              ))}
            </select>
          </div>
        </Field>

        {/* Three fields, not a calendar: nobody wants to page back through decades of months. */}
        <Field label="Birth date" group error={errorFor('birthDate')}>
          <div className="date-parts">
            <select name="month" aria-label="Month" autoComplete="bday-month" defaultValue="">
              <option value="" disabled>Month</option>
              {months.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
            </select>
            <input name="day" aria-label="Day" placeholder="Day" autoComplete="bday-day" inputMode="numeric" maxLength={2} />
            <input name="year" aria-label="Year" placeholder="Year" autoComplete="bday-year" inputMode="numeric" maxLength={4} />
          </div>
        </Field>

        <Field label="Sex" group hint="The calorie formula has one version for each." error={errorFor('sex')}>
          <div className="side-by-side">
            <label className="choice"><input type="radio" name="sex" value="female" />Female</label>
            <label className="choice"><input type="radio" name="sex" value="male" />Male</label>
          </div>
        </Field>

        {/* inputMode opens the iPhone's number pad. */}
        <Field label="Daily water goal (fl oz)" error={errorFor('waterGoalMl')}>
          <input name="water" type="number" inputMode="numeric" />
        </Field>

        <Field label="Daily protein goal (g)" error={errorFor('proteinGoalG')}>
          <input name="protein" type="number" inputMode="numeric" />
        </Field>

        {failed && <p className="form-error" role="alert">Couldn't save. Try again.</p>}

        <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </main>
  )
}

// An empty input gives "", and a choice nobody made gives null. Both mean "not filled in".
function readText(form: FormData, name: string): string | null {
  return String(form.get(name) ?? '') || null
}

// Whole numbers only: the goals are stored without decimals.
function readNumber(form: FormData, name: string): number | null {
  const text = readText(form, name)
  return text === null ? null : Math.round(Number(text))
}
