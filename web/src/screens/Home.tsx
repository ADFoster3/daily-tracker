import { useState } from 'react'
import { signOutSafely } from '../account'
import type { Profile } from '../api/profile'
import { Row } from '../components/Row'
import { shortDate, todayIso } from '../dates'
import { addWater } from '../entries'
import { describeMacros } from '../food'
import { totalNutrition } from '../nutrition'
import { useSaved } from '../storage'
import { kgToLb, mlToFlOz } from '../units'
import { useToday } from '../useToday'
import { drinkFlOz, totalFlOz } from '../water'
import { describeChange, weeklyChange } from '../weight'
import { FoodSheet } from './food/FoodSheet'
import { WaterSheet } from './WaterSheet'
import { WeightSheet } from './WeightSheet'

type Props = { profile: Profile }

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

// The whole app is this one screen: a summary line, then a row for each thing you track.
// Food, Water and Weight can be logged so far. The other rows show an empty day.
export function Home({ profile }: Props) {
  const today = useToday()
  const { foodEntries, water, lastWaterMl, weights, waiting } = useSaved()
  const [openSheet, setOpenSheet] = useState<'food' | 'water' | 'weight' | null>(null)

  const date = todayIso(today)
  const eaten = totalNutrition(foodEntries.filter((entry) => entry.date === date))

  // Yesterday's drinks can still be on the phone just after midnight.
  const drinks = water.filter((entry) => entry.date === date)
  const drunkMl = drinks.reduce((sum, entry) => sum + entry.amountMl, 0)

  const latest = weights.at(-1)
  const change = weeklyChange(weights)
  // Says when the weight is from, unless that's today.
  const weightDetail = [latest && latest.date !== date && shortDate(latest.date), change && describeChange(change)]
    .filter(Boolean)
    .join(' · ')

  return (
    <main className="screen">
      <h1>{dateFormat.format(today)}</h1>

      {/* A dash, not a number: the calorie budget comes in milestone 4. */}
      <p className="summary">
        <span><strong>–</strong> kcal left</span>
        <span><strong>{Math.round(eaten.proteinG)}</strong> / {profile.proteinGoalG} g protein</span>
      </p>

      <ul className="rows">
        <Row
          name="Food"
          value={`${Math.round(eaten.kcal).toLocaleString('en-US')} kcal`}
          detail={describeMacros(eaten)}
          onOpen={() => setOpenSheet('food')}
        />
        <Row
          name="Water"
          value={`${totalFlOz(drinks)} / ${mlToFlOz(profile.waterGoalMl)} fl oz`}
          progress={drunkMl / profile.waterGoalMl}
          onOpen={() => setOpenSheet('water')}
          action={
            <button
              type="button"
              className="row-action"
              aria-label={`Add ${drinkFlOz(lastWaterMl)} fl oz of water`}
              onClick={() => addWater(date, lastWaterMl)}
            >
              + {drinkFlOz(lastWaterMl)}
            </button>
          }
        />
        <Row name="Steps" value="None yet" />
        <Row name="Workouts" value="None yet" />
        <Row
          name="Weight"
          value={latest ? `${kgToLb(latest.weightKg)} lb` : 'Not logged'}
          detail={weightDetail}
          onOpen={() => setOpenSheet('weight')}
        />
      </ul>

      {/* CSS holds this back for a few seconds, so it only shows when sending is really delayed. */}
      {waiting.length > 0 && (
        <p className="waiting" role="status">Saved on this phone. It will sync when the server answers.</p>
      )}

      <button type="button" className="link" onClick={signOutSafely}>Sign out</button>

      {openSheet === 'food' && <FoodSheet date={date} onClose={() => setOpenSheet(null)} />}
      {openSheet === 'water' && <WaterSheet date={date} entries={drinks} onClose={() => setOpenSheet(null)} />}
      {openSheet === 'weight' && <WeightSheet date={date} weights={weights} onClose={() => setOpenSheet(null)} />}
    </main>
  )
}
