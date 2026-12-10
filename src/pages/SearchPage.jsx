import { useState } from 'react'
import { geocode, formatHour } from '../helpers'
import DayChips from '../components/DayChips.jsx'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] // 8 am to 8 pm

export default function SearchPage({ hour, setHour, day, setDay, onFound, user, savedPlaces }) {
  const [text, setText] = useState('') // what the user types

  // Looks up a place, then tells App it was found
  async function search(placeText) {
    const place = await geocode(placeText)
    if (!place) {
      alert('No results found')
      return
    }
    onFound(place)
  }

  // Runs when the user clicks "Find parking" or presses Enter
  function handleSubmit(e) {
    e.preventDefault() // stops the page from reloading
    search(text)
  }

  return (
    <main className="search-page">
      <h1>Look up street parking rates anywhere in Seattle: </h1>
      
      {/* Saved places (only for signed-in users) */}
      {user && (
        <div className="recent">
          <span className="muted">Saved places</span>
          {savedPlaces.length === 0 ? (
            <span className="muted small">Places you save will show up here.</span>
          ) : (
            savedPlaces.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                onClick={() => search(p.name)}
              >
                {p.name}
              </button>
            ))
          )}
        </div>
      )}

      <form className="search-form" onSubmit={handleSubmit}>
        <div className="search-row">
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a place, like Fremont"
          />
        
          <select
            className="input"
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                Arriving: {formatHour(h)}
              </option>
            ))}
          </select>

          <DayChips day={day} setDay={setDay} />

          <button type="submit" className="button primary">Find parking</button>
           
        </div>
      </form>

    </main>
  )
}