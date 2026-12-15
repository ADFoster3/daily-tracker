import { signOut } from '../api/auth'
import type { Profile } from '../api/profile'
import { mlToFlOz } from '../units'

type Props = { profile: Profile; onSignedOut: () => Promise<void> }

// A stand-in until step 5 adds the five rows. It shows the goals the server sent back.
export function Home({ profile, onSignedOut }: Props) {
  async function handleSignOut() {
    // If this fails, carry on: the app checks with the server next and shows whatever is true.
    await signOut().catch(() => {})
    await onSignedOut()
  }

  return (
    <main className="screen">
      <h1>You're set up</h1>
      <p className="intro">
        Daily goals: {mlToFlOz(profile.waterGoalMl)} fl oz of water and {profile.proteinGoalG} g of protein.
      </p>
      <button type="button" className="link" onClick={handleSignOut}>Sign out</button>
    </main>
  )
}
