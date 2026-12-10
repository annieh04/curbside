import { useState } from 'react'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../firebase'

// Friendlier messages for Firebase's error codes
const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
}

export default function SignInPage({ onDone, onCancel }) {
  const [mode, setMode] = useState('signin') // 'signin' or 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignUp = mode === 'signup'

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setBusy(true)
    try {
      if (isSignUp) {
        const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
        if (name.trim()) await updateProfile(result.user, { displayName: name.trim() })
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
      onDone()
    } catch (err) {
      setError(MESSAGES[err.code] || 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  // Switch between "Sign in" and "Create account"
  function switchMode() {
    setMode(isSignUp ? 'signin' : 'signup')
    setError('')
  }

  return (
    <main className="signin-page">
      <div className="signin-card">
        <h1 className="signin-title">{isSignUp ? 'Create an account' : 'Sign in'}</h1>
        <p className="muted">Save the places you park near most.</p>

        <form className="signin-form" onSubmit={handleSubmit} noValidate>
          {isSignUp && (
            <label className="signin-label">
              Name
              <input
                className="signin-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
          )}

          <label className="signin-label">
            Email
            <input
              className="signin-input"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError('') }}
              autoComplete="email"
            />
          </label>

          <label className="signin-label">
            Password
            <input
              className="signin-input"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError('') }}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
            />
          </label>

          {error && <p className="signin-error" role="alert">{error}</p>}

          <button type="submit" className="button primary full" disabled={busy}>
            {busy ? 'One moment…' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="signin-switch">
          {isSignUp ? 'Already have an account?' : 'New to Curbside?'}{' '}
          <button type="button" className="text-button" onClick={switchMode}>
            {isSignUp ? 'Sign in' : 'Create an account'}
          </button>
        </p>

        <button type="button" className="text-button muted" onClick={onCancel}>
          Back
        </button>
      </div>
    </main>
  )
}