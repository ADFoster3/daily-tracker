import { useEffect, useState } from 'react'
import { ApiError } from './api/http'
import { getProfile, type Profile } from './api/profile'
import { Home } from './screens/Home'
import { Setup } from './screens/Setup'
import { SignIn } from './screens/SignIn'

// The app is always on exactly one of these. Only "home" has a profile to show.
type Screen =
  | { name: 'loading' }
  | { name: 'offline' }
  | { name: 'signIn' }
  | { name: 'setup' }
  | { name: 'home'; profile: Profile }

// Asking for the profile tells us everything: whether you're signed in, and whether you're set up.
async function findScreen(): Promise<Screen> {
  try {
    return { name: 'home', profile: await getProfile() }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { name: 'signIn' }
    if (error instanceof ApiError && error.status === 404) return { name: 'setup' }
    return { name: 'offline' }
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' })

  const refresh = async () => setScreen(await findScreen())

  // The empty list means: run once, when the app opens.
  useEffect(() => {
    findScreen().then(setScreen)
  }, [])

  switch (screen.name) {
    case 'loading':
      return <main className="screen"><p className="intro">Loading…</p></main>
    case 'offline':
      return (
        <main className="screen">
          <h1>Can't reach the server</h1>
          <button type="button" className="primary" onClick={refresh}>Try again</button>
        </main>
      )
    case 'signIn':
      return <SignIn onSignedIn={refresh} />
    case 'setup':
      return <Setup onSaved={(profile) => setScreen({ name: 'home', profile })} />
    case 'home':
      return <Home profile={screen.profile} onSignedOut={refresh} />
  }
}
