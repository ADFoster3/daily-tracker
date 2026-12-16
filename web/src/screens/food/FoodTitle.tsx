import { saveFood } from '../../entries'
import type { Food } from '../../nutrition'

type Props = { food: Food; onChange?: (food: Food) => void }

// The food's name, with a star that keeps it in the Favorites list.
export function FoodTitle({ food, onChange }: Props) {
  function toggle() {
    const changed = { ...food, favorite: !food.favorite }
    saveFood(changed)
    onChange?.(changed)
  }

  return (
    <div className="food-title">
      <div>
        <h3 className="food-name">{food.name}</h3>
        {food.brand && <p className="intro">{food.brand}</p>}
      </div>
      <button type="button" className="star" aria-label="Favorite" aria-pressed={food.favorite} onClick={toggle}>
        {food.favorite ? '★' : '☆'}
      </button>
    </div>
  )
}
