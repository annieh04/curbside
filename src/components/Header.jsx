import { signOut } from 'firebase/auth'
import { MapPin } from 'lucide-react'
import { auth } from '../firebase'

export default function Header({ user, page, canOpenMap, onSearchClick, onMapClick, onSignInClick }) {
  // First letter of the name or email, for users without a photo
  const initial = (user?.displayName || user?.email || '?')[0].toUpperCase()

  return (
    <header className="header">
      <button className="logo" onClick={onSearchClick}>
        <MapPin size={26} className="logo-icon" fill="currentColor" stroke="#111a2e" />
        Curbside
      </button>

      <nav className="nav">
        <button
          className={page === 'search' ? 'nav-link active' : 'nav-link'}
          onClick={onSearchClick}
        >
          Search Rates
        </button>
        <button
          className={page === 'results' ? 'nav-link active' : 'nav-link'}
          onClick={onMapClick}
          disabled={!canOpenMap}
          title={canOpenMap ? undefined : 'Search a place first'}
        >
          Parking Map
        </button>
      </nav>

      {user ? (
        <div className="header-user">
          {user.photoURL ? (
            <img className="avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="avatar avatar-initial" aria-hidden="true">{initial}</span>
          )}
          <span className="header-email">{user.displayName || user.email}</span>
          <button className="header-button" onClick={() => signOut(auth)}>Sign out</button>
        </div>
      ) : (
        <button className="header-button" onClick={onSignInClick}>Sign in</button>
      )}
    </header>
  )
}