import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { listenToSavedPlaces } from './savedPlaces'
import { auth } from './firebase'
import Header from './components/Header'
import SearchPage from './pages/SearchPage'
import ResultsPage from './pages/ResultsPage'
import SignInPage from './pages/SignInPage'
import './App.css'

export default function App() {
  const [page, setPage] = useState('search')          // which screen to show
  const [place, setPlace] = useState(null)            // the place the user searched
  const [hour, setHour] = useState(18)                // arrival time (18 = 6 pm)
  const [day, setDay] = useState(new Date().getDay()) // 0 = Sunday ... 6 = Saturday, starts on today
  const [user, setUser] = useState(null)
  const [lastPage, setLastPage] = useState('search')  // where to go back to after signing in
  const [savedPlaces, setSavedPlaces] = useState([])

  useEffect(() => {
    const stopListening = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
    })
    return stopListening // stop listening if App ever closes
  }, [])

  // Keep the user's saved places up to date (empty when signed out)
  useEffect(() => {
    if (!user) {
      setSavedPlaces([])
      return
    }
    return listenToSavedPlaces(user.uid, setSavedPlaces)
  }, [user])

  // Runs after a search finds a place
  function handleFound(newPlace) {
    setPlace(newPlace)
    setPage('results')
  }

   // Open the sign-in page, remembering where we came from
  function openSignIn() {
    setLastPage(page)
    setPage('signin')
  }

  return (
    <div>
      <Header
        user={user}
        page={page}
        canOpenMap={place !== null}
        onSearchClick={() => setPage('search')}
        onMapClick={() => setPage('results')}
        onSignInClick={openSignIn}
      />

      {page === 'signin' && (
        <SignInPage onDone={() => setPage(lastPage)} onCancel={() => setPage(lastPage)} />
      )}

      {page === 'search' && (
        <SearchPage
          hour={hour}
          setHour={setHour}
          day={day}
          setDay={setDay}
          onFound={handleFound}
          user={user}
          savedPlaces={savedPlaces}
          onSignInClick={openSignIn}
        />
      )}

      {page === 'results' && place && (
        <ResultsPage
          place={place}
          hour={hour}
          setHour={setHour}
          day={day}
          setDay={setDay}
          onFound={handleFound}
          user={user}
          savedPlaces={savedPlaces}
          onSignInClick={openSignIn}
        />
      )}
    </div>
  )
}