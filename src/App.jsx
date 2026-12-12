import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { listenToSavedPlaces } from './savedPlaces'
import { getDefaultArrival, getMyLocation, addRecentSearch } from './helpers'
import { auth } from './firebase'
import Header from './components/Header'
import SearchPage from './pages/SearchPage'
import ResultsPage from './pages/ResultsPage'
import SignInPage from './pages/SignInPage'
import './App.css'
const DEFAULT_ARRIVAL = getDefaultArrival()

export default function App() {
  const [page, setPage] = useState('search')              // which screen to show
  const [place, setPlace] = useState(null)                // the place the user searched
  const [hour, setHour] = useState(DEFAULT_ARRIVAL.hour)  // next full hour
  const [day, setDay] = useState(DEFAULT_ARRIVAL.day)     // today, or tomorrow after 10 pm
  const [leave, setLeave] = useState(Math.min(DEFAULT_ARRIVAL.hour + 2, 22)) // when the user leaves
  const stay = leave - hour                               // hours parked, worked out from the two times

  // Changing the arrival time keeps the same stay length if it still fits before 10 pm,
  // otherwise the leave time moves to 10 pm
  function changeArrival(newHour) {
    setHour(newHour)
    setLeave(Math.min(newHour + stay, 22))
  }

  // Leaving can't be at or before arriving
  function changeLeave(newLeave) {
    setLeave(Math.max(newLeave, hour + 1))
  }
  const [user, setUser] = useState(null)
  const [lastPage, setLastPage] = useState('search')      // where to go back to after signing in
  const [savedPlaces, setSavedPlaces] = useState([])
  const [locating, setLocating] = useState(false)         // finding the user's location
  const [notice, setNotice] = useState('')                // message to show on the search page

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
    if (!newPlace.isMyLocation) addRecentSearch(newPlace.name) // for the search box's "Recent searches"
    setPlace(newPlace)
    setPage('results')
  }

  // Parking Map tab: show the last search, or find the user's location
  async function openMap() {
    if (place) {
      setPage('results')
      return
    }
    setLocating(true)
    try {
      handleFound(await getMyLocation())
    } catch (message) {
      setNotice(`${message} You can also search a place below.`)
      setPage('search')
    } finally {
      setLocating(false)
    }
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
        locating={locating}
        onMapClick={openMap}
        onSearchClick={() => setPage('search')}
        onSignInClick={openSignIn}
      />

      {page === 'signin' && (
        <SignInPage onDone={() => setPage(lastPage)} onCancel={() => setPage(lastPage)} />
      )}

      {page === 'search' && (
        <SearchPage
          hour={hour}
          setHour={changeArrival}
          day={day}
          setDay={setDay}
          leave={leave}
          setLeave={changeLeave}
          onFound={handleFound}
          user={user}
          savedPlaces={savedPlaces}
          onSignInClick={openSignIn}
          notice={notice}
        />
      )}

      {page === 'results' && place && (
        <ResultsPage
          place={place}
          hour={hour}
          setHour={changeArrival}
          day={day}
          setDay={setDay}
          leave={leave}
          setLeave={changeLeave}
          onFound={handleFound}
          user={user}
          savedPlaces={savedPlaces}
          onSignInClick={openSignIn}
        />
      )}
    </div>
  )
}