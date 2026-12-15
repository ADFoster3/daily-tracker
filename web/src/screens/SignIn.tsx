import { useState, type FormEvent } from 'react'
import { register, signInAs } from '../account'
import { ApiError } from '../api/http'
import { Field } from '../components/Field'

type Props = { onSignedIn: () => Promise<void> }

export function SignIn({ onSignedIn }: Props) {
  // One form does both jobs. This says which one it is doing.
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))

    setBusy(true)
    setErrors([])
    try {
      if (creating) {
        await register(email, password)
        setCreating(false) // the account exists now, so a retry should only sign in
      }
      await signInAs(email, password)
      await onSignedIn()
    } catch (error) {
      setErrors(explain(error))
      setBusy(false)
    }
  }

  return (
    <main className="screen">
      <h1>{creating ? 'Create your account' : 'Daily Tracker'}</h1>

      <form onSubmit={handleSubmit}>
        <Field label="Email">
          <input name="email" type="email" autoComplete="username" required />
        </Field>

        <Field
          label="Password"
          hint={creating ? 'At least 6 characters, with a capital, a small letter, a number and a symbol.' : undefined}
        >
          {/* These autoComplete values let the iPhone offer a saved or a new strong password. */}
          <input
            name="password"
            type="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            required
          />
        </Field>

        {errors.length > 0 && (
          <div className="form-errors" role="alert">
            {errors.map((message) => <p key={message} className="form-error">{message}</p>)}
          </div>
        )}

        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'One moment…' : creating ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        className="link"
        onClick={() => {
          setCreating(!creating)
          setErrors([])
        }}
      >
        {creating ? 'I already have an account' : 'Create an account'}
      </button>
    </main>
  )
}

// Turns a failed request into something worth reading.
function explain(error: unknown): string[] {
  if (error instanceof ApiError) {
    // Creating an account: the server lists everything wrong with the email or password.
    const messages = Object.values(error.errors).flat()
    if (messages.length > 0) return messages

    if (error.detail === 'RegistrationClosed') return ['New accounts are closed right now.']
    if (error.detail === 'LockedOut') return ['Too many tries. Wait 5 minutes, then try again.']
    if (error.status === 401) return ["That email and password don't match."]
  }
  return ["Couldn't reach the server. Try again."]
}
