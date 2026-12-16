import { useState } from 'react'
import { getUsdaFood, type Meal } from '../../api/foods'
import { Field } from '../../components/Field'
import { Sheet } from '../../components/Sheet'
import { logFood, saveFood } from '../../entries'
import { startingAmount } from '../../food'
import type { Food } from '../../nutrition'
import { useSaved } from '../../storage'
import { useFoodSearch } from '../../useFoodSearch'
import { AddFood } from './AddFood'
import { ChangeEntry } from './ChangeEntry'
import { FoodForm } from './FoodForm'
import { SearchResults } from './SearchResults'
import { TodayList } from './TodayList'

type Props = { date: string; onClose: () => void }

// The sheet shows one step at a time.
type Step =
  | { name: 'list' } // the search box, with today's list or the results under it
  | { name: 'loading'; food: Food } // fetching the portion sizes of the food you picked
  | { name: 'add'; food: Food }
  | { name: 'form'; food: Food; isNew: boolean } // typing in a food, or correcting one
  | { name: 'change'; entryId: string }

const TITLES = { list: 'Food', loading: 'Add food', add: 'Add food', form: 'Food details', change: 'Change entry' }

const blankFood = (name: string): Food => ({
  id: `own-${crypto.randomUUID()}`,
  name,
  brand: null,
  servingGrams: null,
  kcal: 0,
  proteinG: 0,
  fatG: 0,
  carbsG: 0,
  kcalEstimated: false,
  portions: [],
  favorite: false,
})

export function FoodSheet({ date, onClose }: Props) {
  const { foods, foodEntries } = useSaved()
  const [step, setStep] = useState<Step>({ name: 'list' })
  const [text, setText] = useState('')
  const search = useFoodSearch(text)

  const showList = () => setStep({ name: 'list' })
  // Correcting a food starts from its amount step, so Back returns there. Everything else starts from the list.
  const goBack = () => (step.name === 'form' && !step.isNew ? setStep({ name: 'add', food: step.food }) : showList())

  async function pick(picked: Food) {
    // Your own copy wins over the search's, because you may have corrected it.
    const known = foods.find((food) => food.id === picked.id)
    if (known || picked.portions.length > 0) {
      setStep({ name: 'add', food: known ?? picked })
      return
    }
    const loading: Step = { name: 'loading', food: picked }
    setStep(loading)
    // Without an answer, grams and ounces still work.
    const food = await getUsdaFood(picked.id).catch(() => picked)
    // Only move on if you're still waiting, and didn't go back meanwhile.
    setStep((current) => (current === loading ? { name: 'add', food } : current))
  }

  function add(food: Food, meal: Meal, quantity: number, unit: string) {
    logFood(date, meal, food, quantity, unit)
    setText('')
    showList()
  }

  const today = foodEntries.filter((entry) => entry.date === date)
  const changing = step.name === 'change' ? today.find((entry) => entry.id === step.entryId) : undefined
  // The entry being changed can disappear, if it was deleted on another device.
  const shown = step.name === 'change' && !changing ? 'list' : step.name

  return (
    <Sheet title={TITLES[shown]} onClose={onClose} onBack={shown === 'list' ? undefined : goBack} tall>
      {shown === 'list' && (
        <>
          {/* A form, so the keyboard's Search key has something to do: it puts the keyboard away. */}
          <form
            className="food-search"
            onSubmit={(event) => {
              event.preventDefault()
              if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
            }}
          >
            <Field label="Find a food">
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Field>
          </form>
          <button
            type="button"
            className="link"
            onClick={() => setStep({ name: 'form', food: blankFood(text.trim()), isNew: true })}
          >
            Type in your own food
          </button>
          {text.trim() === ''
            ? <TodayList entries={today} foods={foods} onPick={(entryId) => setStep({ name: 'change', entryId })} />
            : <SearchResults text={text} foods={foods} entries={foodEntries} search={search} onPick={pick} />}
        </>
      )}

      {step.name === 'loading' && (
        <>
          <h3 className="food-name">{step.food.name}</h3>
          <p className="intro" role="status">Getting portion sizes…</p>
        </>
      )}

      {step.name === 'add' && (
        <AddFood
          food={step.food}
          start={startingAmount(step.food, foodEntries)}
          onAdd={(meal, quantity, unit) => add(step.food, meal, quantity, unit)}
          onCorrect={() => setStep({ name: 'form', food: step.food, isNew: false })}
        />
      )}

      {step.name === 'form' && (
        <FoodForm
          food={step.food}
          isNew={step.isNew}
          onSave={(food) => {
            saveFood(food)
            setStep({ name: 'add', food })
          }}
        />
      )}

      {changing && (
        <ChangeEntry
          entry={changing}
          food={foods.find((food) => food.id === changing.foodId)}
          onDone={showList}
        />
      )}
    </Sheet>
  )
}
