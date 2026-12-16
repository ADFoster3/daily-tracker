import type { FoodEntry } from '../../api/foods'
import { describeAmount, matchesSearch, startingAmount } from '../../food'
import { nutritionFor, type Food } from '../../nutrition'
import type { Search } from '../../useFoodSearch'

type Props = {
  text: string
  foods: Food[]
  entries: FoodEntry[]
  search: Search
  onPick: (food: Food) => void
}

// Your own list first, which is on the phone and works offline. Then USDA's, plain foods before brands.
export function SearchResults({ text, foods, entries, search: { state, retry }, onPick }: Props) {
  const yours = foods.filter((food) => matchesSearch(food, text)).slice(0, 8)
  const found = typeof state === 'object' ? state : { basic: [], branded: [] }
  const notInYours = (food: Food) => !yours.some((own) => own.id === food.id)
  const groups = [
    { title: 'Your foods', list: yours },
    { title: 'Basic foods', list: found.basic.filter(notInYours) },
    { title: 'Brands', list: found.branded.filter(notInYours) },
  ].filter((group) => group.list.length > 0)

  return (
    <>
      {groups.map(({ title, list }) => (
        <section key={title}>
          <h3 className="list-title">{title}</h3>
          <ul className="food-list">
            {list.map((food) => <li key={food.id}><Result food={food} entries={entries} onPick={onPick} /></li>)}
          </ul>
        </section>
      ))}

      {state === 'searching' && (
        <div className="search-note" role="status">
          <p className="intro">Searching…</p>
          <p className="slow">The server may be waking up, which can take a minute.</p>
        </div>
      )}
      {typeof state === 'object' && groups.length === 0 && (
        <p className="intro search-note">No matches. Try fewer words, or type the food in yourself.</p>
      )}
      {(state === 'offline' || state === 'unavailable') && (
        <div className="search-note" role="alert">
          <p className="intro">
            {state === 'offline'
              ? 'Can’t reach the server, so only foods you’ve used before show up.'
              : 'The food database isn’t answering right now.'}
          </p>
          <button type="button" className="link" onClick={retry}>Try again</button>
        </div>
      )}
    </>
  )
}

function Result({ food, entries, onPick }: { food: Food; entries: FoodEntry[]; onPick: (food: Food) => void }) {
  const amount = startingAmount(food, entries)
  const kcal = nutritionFor(food, amount.quantity, amount.unit)?.kcal ?? 0
  return (
    <button type="button" className="food-item" onClick={() => onPick(food)}>
      <span>{food.name}</span>
      <span className="food-kcal">{Math.round(kcal)} kcal{food.kcalEstimated && ' est.'}</span>
      <span className="food-detail">{[food.brand, describeAmount(amount)].filter(Boolean).join(' · ')}</span>
    </button>
  )
}
