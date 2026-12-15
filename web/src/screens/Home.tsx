import { signOutSafely } from '../account'
import type { Profile } from '../api/profile'
import { Row } from '../components/Row'
import { mlToFlOz } from '../units'
import { useToday } from '../useToday'

type Props = { profile: Profile }

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

// The whole app is this one screen: a summary line, then a row for each thing you track.
// Nothing can be logged yet, so the rows show an empty day. Only the goals are real.
export function Home({ profile }: Props) {
  const today = useToday()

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
        <Row name="Water" value={`0 / ${mlToFlOz(profile.waterGoalMl)} fl oz`} progress={0} />
        <Row name="Steps" value="None yet" />
        <Row name="Workouts" value="None yet" />
        <Row name="Weight" value="Not logged" />
      </ul>

      <button type="button" className="link" onClick={signOutSafely}>Sign out</button>
    </main>
  )
}
