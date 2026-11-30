import { useState } from 'react'
import Header from './components/Header'
import SearchPage from './pages/SearchPage'
import ResultsPage from './pages/ResultsPage'
import './App.css'

export default function App() {
  const [page, setPage] = useState('search') // which screen to show
  const [place, setPlace] = useState(null)   // the place the user searched
  const [hour, setHour] = useState(18)       // arrival time (18 = 6 pm)

  // Runs after a search finds a place
  function handleFound(newPlace) {
    setPlace(newPlace)
    setPage('results')
  }

  return (
    <div>
      <Header onLogoClick={() => setPage('search')} />

      {page === 'search' ? (
        <SearchPage hour={hour} setHour={setHour} onFound={handleFound} />
      ) : (
        <ResultsPage place={place} hour={hour} setHour={setHour} onFound={handleFound} />
      )}
    </div>
  )
}