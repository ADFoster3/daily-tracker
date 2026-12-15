import { useState } from 'react'
import { signOutSafely } from '../account'
import type { Profile } from '../api/profile'
import { Row } from '../components/Row'
import { todayIso } from '../dates'
import { addWater } from '../entries'
import { useSaved } from '../storage'
import { mlToFlOz } from '../units'
import { useToday } from '../useToday'
import { drinkFlOz, totalFlOz } from '../water'
import { WaterSheet } from './WaterSheet'

type Props = { profile: Profile }

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

// The whole app is this one screen: a summary line, then a row for each thing you track.
// Only Water can be logged so far. The other rows show an empty day.
export function Home({ profile }: Props) {
  const today = useToday()
  const { water, lastWaterMl, waiting } = useSaved()
  const [openSheet, setOpenSheet] = useState<'water' | null>(null)

  const date = todayIso(today)
  // Yesterday's drinks can still be on the phone just after midnight.
  const drinks = water.filter((entry) => entry.date === date)
  const drunkMl = drinks.reduce((sum, entry) => sum + entry.amountMl, 0)

  return (
    <main className="screen">
      <h1>{dateFormat.format(today)}</h1>

      {/* A dash, not a number: the calorie budget needs your weight, which comes later. */}
      <p className="summary">
        <span><strong>–</strong> kcal left</span>
        <span><strong>0</strong> / {profile.proteinGoalG} g protein</span>
      </p>

      <ul className="rows">
        <Row name="Food" value="0 kcal" detail="Protein 0 g · Fat 0 g · Carbs 0 g" />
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
        <Row name="Weight" value="Not logged" />
      </ul>

      {/* CSS holds this back for a few seconds, so it only shows when sending is really delayed. */}
      {waiting.length > 0 && (
        <p className="waiting" role="status">Saved on this phone. It will sync when the server answers.</p>
      )}

      <button type="button" className="link" onClick={signOutSafely}>Sign out</button>

      {openSheet === 'water' && <WaterSheet date={date} entries={drinks} onClose={() => setOpenSheet(null)} />}
    </main>
  )
}
