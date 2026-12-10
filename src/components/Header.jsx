import { signOut } from 'firebase/auth'
import { auth } from '../firebase'

export default function Header({ user, onLogoClick, onSignInClick }) {
  return (
    <header className="header">
      <button className="logo" onClick={onLogoClick}>CURBSIDE</button>

      {user ? (
        <div className="header-user">
          <span className="small">{user.displayName || user.email}</span>
          <button className="link-button" onClick={() => signOut(auth)}>Sign out</button>
        </div>
      ) : (
        <button className="link-button" onClick={onSignInClick}>Sign in</button>
      )}
    </header>
  )
}