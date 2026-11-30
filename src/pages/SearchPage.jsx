import { useState } from 'react'
import { geocode, formatHour } from '../helpers'

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] // 8 am to 8 pm
const RECENT = ['Miro Tea', 'Trailside'] // fake for now; later from Firebase

export default function SearchPage({ hour, setHour, onFound }) {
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
      <h1>Look up street parking rates anywhere: </h1>
      
      <div className="recent">
        <span className="muted">Recent locations</span>
        {RECENT.map((name) => (
          <button key={name} className="chip" onClick={() => search(name)}>
            {name}
          </button>
        ))}
      </div>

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
                Arriving: Today, {formatHour(h)}
              </option>
            ))}
          </select>

          <button type="submit" className="button primary">Find parking</button>
        </div>
      </form>

    </main>
  )
}