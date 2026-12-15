import { Home } from './screens/Home'
import { Setup } from './screens/Setup'
import { SignIn } from './screens/SignIn'
import { useSaved, write } from './storage'
import { useSync } from './useSync'

// Picks the one screen to show. What is saved on the phone comes first, so the app opens
// straight to your day without waiting for the server.
export default function App() {
  const saved = useSaved()
  const { result, syncNow } = useSync()

  if (saved.signedOut) return <SignIn onSignedIn={syncNow} />
  if (saved.profile) return <Home profile={saved.profile} />

  // Nothing saved yet (a new phone, or just signed in), so the server has to tell us.
  if (result === 'needsSetup') return <Setup onSaved={(profile) => write({ profile })} />
  if (result === 'offline') {
    return (
      <main className="screen">
        <h1>Can't reach the server</h1>
        <button type="button" className="primary" onClick={syncNow}>Try again</button>
      </main>
    )
  }
  return <main className="screen"><p className="intro">Loading…</p></main>
}
