import { useState } from 'react'
import { getUsdaFood } from '../../api/foods'
import { Field } from '../../components/Field'
import { Sheet } from '../../components/Sheet'
import { logFoods, removeFoodEntries, saveFood } from '../../entries'
import { mealName, startingAmount, type ToLog } from '../../food'
import type { Food } from '../../nutrition'
import { useSaved } from '../../storage'
import { useFoodSearch } from '../../useFoodSearch'
import { AddFood } from './AddFood'
import { ChangeEntry } from './ChangeEntry'
import { FoodForm } from './FoodForm'
import { QuickLists } from './QuickLists'
import { SearchResults } from './SearchResults'
import { TodayList } from './TodayList'

type Props = { date: string; onClose: () => void }

// The sheet shows one step at a time.
type Step =
  | { name: 'list' } // the search box, with the quick lists and today, or the results, under it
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
  // What was just logged, for the note that offers to change or undo it.
  const [added, setAdded] = useState<{ ids: string[]; note: string } | null>(null)

  function goTo(next: Step) {
    setAdded(null)
    setStep(next)
  }
  const showList = () => goTo({ name: 'list' })
  // Correcting a food starts from its amount step, so Back returns there. Everything else starts from the list.
  const goBack = () => (step.name === 'form' && !step.isNew ? goTo({ name: 'add', food: step.food }) : showList())

  async function pick(picked: Food) {
    // Your own copy wins over the search's, because you may have corrected it.
    const known = foods.find((food) => food.id === picked.id)
    if (known || picked.portions.length > 0) {
      goTo({ name: 'add', food: known ?? picked })
      return
    }
    const loading: Step = { name: 'loading', food: picked }
    goTo(loading)
    // Without an answer, grams and ounces still work.
    const food = await getUsdaFood(picked.id).catch(() => picked)
    // Only move on if you're still waiting, and didn't go back meanwhile.
    setStep((current) => (current === loading ? { name: 'add', food } : current))
  }

  function log(items: ToLog[], meal: ToLog['meal']) {
    const ids = logFoods(date, items)
    const what = items.length === 1 ? items[0].food.name : `${items.length} foods`
    setText('')
    setStep({ name: 'list' })
    setAdded({ ids, note: `Added ${what} to ${mealName(meal).toLowerCase()}.` })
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
                onChange={(event) => {
                  setText(event.target.value)
                  setAdded(null)
                }}
              />
            </Field>
          </form>
          <button
            type="button"
            className="link"
            onClick={() => goTo({ name: 'form', food: blankFood(text.trim()), isNew: true })}
          >
            Type in your own food
          </button>
          {text.trim() === '' ? (
            <>
              <QuickLists date={date} foods={foods} entries={foodEntries} onLog={log} onPick={pick} />
              <TodayList entries={today} foods={foods} onPick={(entryId) => goTo({ name: 'change', entryId })} />
            </>
          ) : (
            <SearchResults text={text} foods={foods} entries={foodEntries} search={search} onPick={pick} />
          )}
          {/* Always on the page, because screen readers only announce changes inside something already there. */}
          <div className="added" role="status">
            {added && (
              <div className="added-note">
                <span>{added.note}</span>
                {added.ids.length === 1 && (
                  <button type="button" onClick={() => goTo({ name: 'change', entryId: added.ids[0] })}>Change</button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    removeFoodEntries(added.ids)
                    setAdded(null)
                  }}
                >
                  Undo
                </button>
              </div>
            )}
          </div>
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
          onAdd={(item) => log([item], item.meal)}
          onFavorite={(food) => goTo({ name: 'add', food })}
          onCorrect={() => goTo({ name: 'form', food: step.food, isNew: false })}
        />
      )}

      {step.name === 'form' && (
        <FoodForm
          food={step.food}
          isNew={step.isNew}
          onSave={(food) => {
            saveFood(food)
            goTo({ name: 'add', food })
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
